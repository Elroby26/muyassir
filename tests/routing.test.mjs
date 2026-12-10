/* The colloquial routing suite.
 *
 * tests/colloquial-set.json is the fixed set of 30 questions the 1.6.0 routing work was measured
 * against, and every one of them must keep landing where it says. tests/colloquial-holdout.json is
 * a second set written afterwards and never used for tuning: it is held to the number measured on
 * the day it was written, so a regression shows up without pretending the number is better than it
 * is. Both are checked through the app's keyword matcher, which needs no model and runs in CI.
 *
 * The model path is measured separately, with the real weights, by tools/eval-routing.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');

function loadApp(lang) {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    .replace(/<script src="app\.js"><\/script>/, '');
  const dom = new JSDOM(html, {
    url: 'https://example.test/' + (lang === 'en' ? '#lang=en' : ''),
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  dom.window.eval(fs.readFileSync(path.join(root, 'app.js'), 'utf8'));
  return dom.window.__muyassir;
}

const apps = { ar: loadApp('ar'), en: loadApp('en') };
const set = JSON.parse(fs.readFileSync(path.join(root, 'tests/colloquial-set.json'), 'utf8'));
const holdout = JSON.parse(fs.readFileSync(path.join(root, 'tests/colloquial-holdout.json'), 'utf8'));

function route(app, q) {
  const r = app.match(q);
  return r.kind === 'answer' ? r.e.id : r.kind;
}

test('the fixed 30-question colloquial set routes as recorded, in Arabic and in English', () => {
  const wrong = [];
  for (const item of set.questions) {
    for (const lang of ['ar', 'en']) {
      const got = route(apps[lang], item[lang]);
      if (got !== item.expect) wrong.push(`${item.id}/${lang} wanted ${item.expect}, got ${got}`);
    }
  }
  assert.deepEqual(wrong, [], 'the colloquial set is the regression floor: none of it may slip');
});

test('the 30-question set still declines everything outside coverage', () => {
  for (const item of set.questions.filter((x) => x.expect === 'decline')) {
    for (const lang of ['ar', 'en']) {
      const r = apps[lang].match(item[lang]);
      assert.notEqual(r.kind, 'answer', `${item.id}/${lang} must not be answered`);
    }
  }
});

test('the holdout set does not fall below the number measured on 10 December 2026', () => {
  /* Measured when the set was written, against 1.6.0: Arabic 6 of the 10 answerable questions on
     the intended entry and 2 of 2 declines; English 9 of 10 and 2 of 2. 1.7.1 then fixed the four
     Arabic misses this set found (three keys and the company-return routing), so the floor became
     the measured 10 of 10 and 9 of 10. 1.7.2 closed the last English miss (the plural stem plus the
     e-invoice phrasings), so the floor is 10 of 10 in both languages. That makes it a regression
     gate, not a generalisation number: the set has now been used to choose keys, so a fresh holdout
     is what would prove the routing generalises. */
  const floor = { ar: 10, en: 10 };
  for (const lang of ['ar', 'en']) {
    const answerable = holdout.questions.filter((x) => x.expect !== 'decline');
    const hit = answerable.filter((x) => route(apps[lang], x[lang]) === x.expect).length;
    assert.ok(hit >= floor[lang], `${lang}: ${hit} of ${answerable.length} on the intended entry, floor is ${floor[lang]}`);
    for (const item of holdout.questions.filter((x) => x.expect === 'decline')) {
      assert.notEqual(route(apps[lang], item[lang]), 'answer', `${item.id}/${lang} is outside coverage`);
    }
  }
});

test('the semantic index was rebuilt after the entries and their keys last changed', () => {
  /* ai-index.json holds a vector per entry, built from the entry's title, keys and answer. Adding a
     key without a rebuild leaves that key invisible to the model, which is exactly the gap that
     made five entries keyword-only before 1.5.0. The build script records a hash of the text it
     embedded; this recomputes it from the shipped entries. */
  const index = JSON.parse(fs.readFileSync(path.join(root, 'ai-index.json'), 'utf8'));
  const passage = (e) => 'passage: ' + e.ar.t + ' · ' + (e.keys || []).join(' · ') + ' · '
    + e.en.t + ' · ' + (e.keysEn || []).join(' · ') + '\n' + e.ar.a;
  const KB = apps.ar.KB;
  const hash = crypto.createHash('sha256').update(KB.map(passage).join('\u0000')).digest('hex').slice(0, 16);
  assert.equal(index.sourceHash, hash, 'run node tools/build-index.mjs after changing an entry or its keys');
  assert.equal(Object.keys(index.entries).length, KB.length);
});

test('every entry carries its everyday phrasings, in both languages', () => {
  const thin = Array.from(apps.ar.KB).filter((e) => {
    const n = (e.keys || []).length + (e.keysEn || []).length;
    return n < 12;
  }).map((e) => e.id);
  assert.deepEqual(thin, [], 'an entry with a thin key list is an entry a taxpayer cannot reach');
});

test('a question in the plural, and the way people put the e-invoice question, reach the e-invoice entry', () => {
  /* 1.7.2: «invoices» never met the key «invoice», and the doctor asking whether issuing invoices
     electronically changes the tax got a "which did you mean" card instead of the entry. */
  const en = [
    'I am a doctor issuing paper invoices, if I issue them electronically will it change the tax I pay?',
    'do I have to issue electronic invoices now?',
    'does the electronic invoice reduce the tax I pay?',
    'I print my invoices on the computer, does that change anything for tax?'
  ];
  const ar = [
    'دكتور بطلع فواتير ورقية، لو طلعتها الكترونية الضريبة هتتغير؟',
    'الفاتورة الإلكترونية بتقلل الضريبة اللي بدفعها؟'
  ];
  for (const q of en) assert.equal(route(apps.en, q), 'einvoice', q);
  for (const q of ar) assert.equal(route(apps.ar, q), 'einvoice', q);
});

test('shares that are not listed on the exchange are still refused, in both languages', () => {
  /* the listed-shares entry covers securities on the Egyptian Exchange only, and its own note says
     an unlisted disposal is not covered. 1.7.2: the English wording used to reach the entry. */
  const en = [
    'I sold shares in a company not listed on the exchange',
    'shares not on the exchange',
    'I sold unlisted shares',
    'my shares are unquoted'
  ];
  const ar = ['بعت اسهم في شركة مش مقيدة في البورصة', 'اسهمي مش متداولة في البورصة'];
  for (const q of en) assert.notEqual(apps.en.match(q).kind, 'answer', q);
  for (const q of ar) assert.notEqual(apps.ar.match(q).kind, 'answer', q);
});

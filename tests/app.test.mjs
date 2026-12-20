/* Automated tests for مُيَسِّر.
   They run the shipped files, not a copy: index.html is loaded into a DOM and app.js is executed in
   it, so the matcher, the amount parser, the privacy guard and the answer cards are the real ones.
   `node --test tests/` (needs the dev dependency jsdom; the app itself has no dependencies). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const root = path.resolve(import.meta.dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script src="app\.js"><\/script>/, '');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const dom = new JSDOM(html, { url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true });
const w = dom.window;
w.eval(appSource);

const api = w.__muyassir;
const KB = api.KB;
const T = api.T;
const match = api.match;
const parseAmount = api.parseAmount;
const idHit = api.idHit;
const esc = api.esc;
const answerCard = api.answerCard;
const ask = api.ask;
const salaryTax = api.salaryTax;
const smeTax = api.smeTax;
const validEntry = api.validEntry;
const lawIdOf = api.lawIdOf;
const cover = api.cover;

test('the knowledge base holds the 33 entries and the laws they rest on', () => {
  /* 1.3.0 added four entries on the objection, the refund, the assessment time limit and the
     no-dues certificate; all four rest on Law 206 of 2020, which the base already cited, so the
     entry count grew and the law count did not. 1.3.1 added the Law 5 of 2025 settlement entry,
     which cites a law the base did not hold before, so both counts moved. 1.5.0 added the two
     Law 149 of 2026 entries (Art. 28 bis and Art. 30/1/3), and that law was already cited by the
     VAT rate entry, so the entry count moved and the law count did not. 1.7.0 added the four
     entries the owner approved on 10 December — ending a tax dispute (Law 79 of 2016 as renewed
     by Law 152 of 2026), the tax on listed shares, the exchange stamp duty (Law 153 of 2026) and
     the 15% listing incentive. Two of them cite laws the base did not hold before (79/2016 and
     153/2026), so both counts moved: 20 -> 24 entries and 10 -> 12 laws. */
  assert.equal(KB.length, 33);
  const laws = new Set(KB.map(lawIdOf));
  assert.equal(laws.size, 19, 'the single law count the interface shows must follow the entries');
});

test('every entry has a vector in the semantic index, and every vector names an entry', () => {
  /* the model can only choose an entry it holds a vector for; an entry added without a rebuild is
     reachable by the keyword scorer only, which is the gap 1.5.0 closed. */
  const ix = JSON.parse(fs.readFileSync(path.join(root, 'ai-index.json'), 'utf8'));
  const ids = new Set(KB.map(e => e.id));
  const missing = [...ids].filter(id => !ix.entries[id]);
  const orphan = Object.keys(ix.entries).filter(id => !ids.has(id));
  assert.deepEqual(missing, [], 'every entry must have a vector');
  assert.deepEqual(orphan, [], 'the index must not carry vectors for entries that no longer exist');
  for (const [id, v] of Object.entries(ix.entries)) {
    assert.equal(v.length, ix.dim, id + ' vector length must match the declared dimension');
  }
  assert.ok(Array.isArray(ix.probes) && ix.probes.length > 0, 'the out-of-coverage probes are kept');
  for (const p of ix.probes) assert.equal(p.v.length, ix.dim);
});

test('every entry routes to itself from its own Arabic and English title', () => {
  const wrong = [];
  for (const e of KB) {
    for (const lang of ['ar', 'en']) {
      const q = e[lang].t;
      const r = match(q);
      if (r.kind !== 'answer' || r.e.id !== e.id) wrong.push(`${lang}: ${q} -> ${r.kind} ${r.e ? r.e.id : ''}`);
    }
  }
  assert.deepEqual(wrong, [], 'each of the 26 titles must answer with its own entry');
});

test('the registration question is answered by the registration entry (audit 01)', () => {
  for (const q of [
    'امتى أكون ملزم بالتسجيل في ضريبة المبيعات؟',
    'متى أكون ملزم بالتسجيل في ضريبة المبيعات',
    'when must I register for VAT?',
    'حد التسجيل في ضريبة المبيعات كام؟'
  ]) {
    const r = match(q);
    assert.equal(r.kind, 'answer', `${q} should be answered`);
    assert.equal(r.e.id, 'vat-registration', `${q} must not fall on the rate card`);
  }
});

test('a question about the rate still reaches the rate card', () => {
  for (const q of ['نسبة ضريبة القيمة المضافة كام؟', 'what is the VAT rate?', 'سعر ضريبة المبيعات']) {
    const r = match(q);
    assert.equal(r.kind, 'answer', q);
    assert.equal(r.e.id, 'vat-rate', q);
  }
});

test('the registration answer speaks to the question it answered', () => {
  const q = 'امتى أكون ملزم بالتسجيل في ضريبة المبيعات؟';
  const r = match(q);
  assert.ok(r.cover >= 0.6, `cover was ${r.cover}`);
});

test('no question can produce a confidence outside 0..1 (audit 19)', () => {
  for (const e of KB) {
    for (const q of [e.ar.t, e.en.t, e.ar.a.slice(0, 40)]) {
      const r = match(q);
      if (r.kind === 'answer') assert.ok(r.conf >= 0 && r.conf <= 1, `${q} gave ${r.conf}`);
    }
  }
});

test('a card only claims a strong match when the entry covers the question', () => {
  const e = KB.find((x) => x.id === 'vat-registration');
  const weak = answerCard(e, 0.99, ['x'], 'سؤال', false, 0.2);
  assert.ok(weak.includes(T.ar.confLow), 'a low-coverage match must not read as strong');
  assert.ok(weak.includes(T.ar.weakCover), 'and it must say so');
  const strong = answerCard(e, 0.9, ['x'], 'سؤال', false, 0.9);
  assert.ok(strong.includes(T.ar.confHigh));
});

test('out-of-coverage questions are refused, including inheritance (audit 24)', () => {
  const questions = [
    'كام ضريبة على شركة في السعودية؟',
    'ضريبة على الميراث',
    'ضريبة الإيجار',
    'غرامة التأخير',
    'الجمارك على الاستيراد',
    'التأمينات الاجتماعية',
    'ضريبة على بيع الأسهم',
    'ما هو سعر الفائدة',
    'ضريبة الشركات الناشئة معفاة؟',
    'how much tax on a company in Saudi Arabia?',
    'inheritance tax',
    'late payment penalty'
  ];
  for (const q of questions) {
    const r = match(q);
    assert.notEqual(r.kind, 'answer', `${q} must not be answered: ${r.kind}`);
  }
  const inh = match('ضريبة على الميراث');
  assert.equal(inh.kind, 'decline');
  assert.ok(/ميراث|التركات/.test(inh.gap || ''), 'and it must say inheritance is not covered');
});

test('the amount parser reads separators, scales and single groups (audit 07)', () => {
  const cases = [
    ['حجم أعمالي 800,000 جنيه', 800000],
    ['حجم أعمالي 20,000,000', 20000000],
    ['حجم أعمالي 800000', 800000],
    ['حجم أعمالي ٨٠٠ ألف', 800000],
    ['حجم أعمالي 800 ألف جنيه', 800000],
    ['حجم أعمالي 2 مليون', 2000000],
    ['حجم أعمالي 1.5 مليون', 1500000],
    ['حجم أعمالي 1,500,000 جنيه', 1500000],
    ['small business with turnover 800,000', 800000],
    ['دخل 240000', 240000],
    ['٨٠٠٠٠٠', 800000]
  ];
  for (const [q, want] of cases) assert.equal(parseAmount(q), want, q);
  assert.equal(parseAmount('مفيش رقم هنا'), null);
});

test('the privacy guard covers IDs, phones, emails and tax numbers, and stops blocking invoices (audit 04, 20)', () => {
  assert.equal(idHit('29901011234567'), 'nid');
  assert.equal(idHit('٢٩٩٠١٠١١٢٣٤٥٦٧'), 'nid');
  assert.equal(idHit('تليفوني 01012345678 وعايز أعرف ضريبة المشروع'), 'phone');
  assert.equal(idHit('كلمني على +201012345678'), 'phone');
  assert.equal(idHit('رقمي 00201012345678'), 'phone');
  assert.equal(idHit('my number is 01012345678'), 'phone');
  assert.equal(idHit('راسلني على ahmed@example.com'), 'email');
  assert.equal(idHit('رقم تسجيلي الضريبي 123456789'), 'tax');
  assert.equal(idHit('الرقم الضريبي: 123456789'), 'tax');
  assert.equal(idHit('فاتورة رقم 123456789'), null, 'an invoice number is not personal data');
  assert.equal(idHit('حجم أعمالي 800,000 جنيه'), null);
  assert.equal(idHit('حجم أعمالي 1000000000'), null, 'a billion is a turnover, not a phone');
  assert.equal(idHit('ضريبة المشروعات الصغيرة'), null);
});

test('the calculators apply the published numbers', () => {
  assert.equal(salaryTax(240000).tax, 34250);
  assert.equal(salaryTax(600000).tax, 119750);
  assert.equal(salaryTax(800000).over600k, true);
  assert.equal(smeTax(800000).tax, 4000);
  assert.equal(smeTax(20000000).tax, 300000);
  assert.equal(smeTax(25000000).overrun, true);
  assert.equal(salaryTax(-1).invalid, true);
});

test('escaping closes both text and attribute contexts (audit 03)', () => {
  assert.equal(esc('a & b < c > d " e \' f'), 'a &amp; b &lt; c &gt; d &quot; e &#39; f');
});

test('a question with quotes never lands in an attribute of the card', () => {
  const payload = 'ضريبة " onmouseover="window.__xss=1" x="ضريبة القيمة المضافة';
  const e = KB.find((x) => x.id === 'vat-rate');
  const card = answerCard(e, 0.9, ['x'], payload, false, 0.9);
  assert.ok(!card.includes('onmouseover'), 'no handler may appear in the markup');
  assert.ok(!card.includes(payload), 'and the raw question may not be in the markup at all');
});

test('the chat refuses a question that contains a national ID and stores nothing', async () => {
  const before = w.localStorage.getItem('muyassir.stats.v2');
  await ask('رقمي القومي 29901011234567');
  const stream = w.document.getElementById('stream');
  assert.ok(/اتحجب|Blocked/.test(stream.textContent));
  assert.equal(w.localStorage.getItem('muyassir.stats.v2'), before, 'nothing is counted or stored');
});

test('a hostile #q= style question renders as text, never as markup', async () => {
  const payload = 'ضريبة " onmouseover="window.__xss=1" x="القيمة المضافة';
  await ask(payload);
  const stream = w.document.getElementById('stream');
  const bubble = stream.querySelector('.msg.user');
  assert.ok(bubble, 'the question is shown');
  assert.equal(bubble.textContent, payload, 'as text, exactly as typed');
  assert.equal(stream.querySelectorAll('[onmouseover]').length, 0);
  assert.equal(stream.querySelectorAll('script, img, iframe').length, 0);
  assert.equal(w.window.__xss, undefined);
});

test('the counter is anonymous: it never stores the question (audit 04)', async () => {
  await ask('ضريبة مشروع صغير حجم أعماله 800,000');
  const raw = w.localStorage.getItem('muyassir.stats.v2') || '';
  assert.ok(raw.length > 0, 'something was counted');
  assert.ok(!raw.includes('800,000'), 'the question text is not in the counter');
  assert.ok(!raw.includes('مشروع'), 'no question words either');
  assert.ok(/"(total|by)"/.test(raw));
});

test('a decision file cannot smuggle a javascript: source link (audit 22)', () => {
  const ok = { id: 'x1', ar: { t: 't', a: 'a' }, en: { t: 't', a: 'a' }, keys: ['k'],
    src: { law: 'l', art: 'a', from: 'f', status: 'live', verified: '2026-12-08', url: 'https://eta.gov.eg/x.pdf' } };
  assert.equal(validEntry({ ...ok, id: 'x2' }), true);
  assert.equal(validEntry({ ...ok, id: 'x3', src: { ...ok.src, url: 'javascript:alert(1)' } }), false);
  assert.equal(validEntry({ ...ok, id: 'x4', src: { ...ok.src, url: 'http://eta.gov.eg/x.pdf' } }), false);
});

test('the service worker asks the network first for content and caches binaries first (audit 06)', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const content = sw.match(/const CONTENT = (\/.*\/);/)[1];
  const binary = sw.match(/const BINARY = (\/.*\/);/)[1];
  const CONTENT = new RegExp(content.slice(1, content.lastIndexOf('/')));
  const BINARY = new RegExp(binary.slice(1, binary.lastIndexOf('/')));
  for (const u of ['https://x.test/muyassir/entries.json', 'https://x.test/muyassir/app.js',
                   'https://x.test/muyassir/index.html', 'https://x.test/muyassir/legal.html']) {
    assert.ok(CONTENT.test(new URL(u).pathname), u + ' must be network-first');
  }
  for (const u of ['https://x.test/muyassir/models/Xenova/multilingual-e5-small/onnx/model_quantized.onnx.gz',
                   'https://x.test/muyassir/ocr/ara.traineddata.gz']) {
    assert.ok(BINARY.test(new URL(u).pathname), u + ' must stay cache-first');
  }
});

test('coverage counts the question words an entry actually answers', () => {
  const e = KB.find((x) => x.id === 'salary-brackets');
  assert.ok(cover(e, api.toks(e.ar.t)) > 0.8);
  assert.ok(cover(e, api.toks('ضريبة على الميراث في السعودية')) < 0.6);
});

test('the semantic engine is the default path, not a wifi-only opt-in', () => {
  const allowed = api.aiAutoStartAllowed;
  assert.equal(allowed(null, { type: 'unknown', metered: false }, true), true,
    'a desktop browser that reports no connection type still gets the engine');
  assert.equal(allowed(null, { type: 'wifi', metered: false }, true), true);
  assert.equal(allowed(null, { type: 'cellular', metered: true }, true), false,
    'never 85 MB on a connection the visitor pays for');
  assert.equal(allowed('0', { type: 'wifi', metered: false }, true), false,
    'turning it off is remembered');
  assert.equal(allowed('1', { type: 'wifi', metered: false }, false), false,
    'nothing downloads while the device is offline');
});

test('the embedding matcher selects and the keyword scorer verifies', () => {
  const decide = api.aiDecide;
  const e0 = KB[0], e1 = KB[1];
  const pick = { id: e1.id, s1: 0.97, s2: 0.5, probe: 0.1 };
  const strong = { kind: 'answer', e: e0, conf: 0.9, cover: 0.9, hits: ['x'], ranked: [] };
  assert.equal(decide(strong, pick).e.id, e0.id, 'a strong keyword answer is not swapped');
  const weak = { kind: 'answer', e: e0, conf: 0.6, cover: 0.2, hits: [], ranked: [] };
  const picked = decide(weak, pick);
  assert.equal(picked.e.id, e1.id, 'a weak keyword answer gives way to a confident model pick');
  assert.equal(picked.ai, true);
  assert.equal(decide({ kind: 'decline', gap: 'الميراث', ranked: [] }, pick).kind, 'decline',
    'the curated out-of-coverage list stays absolute');
  assert.equal(decide(weak, { id: e1.id, s1: 0.55, s2: 0.4, probe: 0.9 }).kind, 'decline',
    'a question nearer the out-of-coverage probes is declined');
  assert.equal(decide(weak, { id: e1.id, s1: 0.5, s2: 0.4, probe: 0.1 }).e.id, e0.id,
    'an unsure model leaves the keyword answer alone');
  assert.equal(decide(weak, { id: e1.id, s1: 0.84, s2: 0.835, probe: 0.1 }).kind, 'answer',
    'a keyword answer is never downgraded to a question');
});

test('a failed model download does not switch the engine off for good', () => {
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const i = src.indexOf('AI.st = "error"');
  assert.ok(i > 0, 'the error branch exists');
  const branch = src.slice(i, src.indexOf('function aiCancel'));
  assert.ok(!branch.includes('setItem(AI_KEY, "0")'),
    'only the visitor may switch the engine off');
});

test('the interface describes the engine as a second opinion, which is what the measurement supports', () => {
  /* 1.6.0: the phrase matcher is the selector and the model is a guarded second opinion. On the
     60-question colloquial set the model's own top-1 is right 60% of the time, so calling it the
     default path in the interface would be a claim the measurement does not support. */
  for (const lang of ['ar', 'en']) {
    const text = T[lang].aiTitle + ' ' + T[lang].aiSub;
    assert.ok(!/اختياري|optional/i.test(text), lang + ' still calls the engine optional');
    assert.ok(!/default path/i.test(T[lang].aiTitle), lang + ' still calls the engine the default path');
    assert.ok(/رأي تاني|second opinion/i.test(T[lang].aiTitle), lang + ' must say what the engine is');
  }
  assert.ok(/رأي تاني/.test(T.ar.aiSubOn));
  assert.ok(/second opinion/i.test(T.en.aiSubOn));
  /* and the phrase layer, which now decides, is named in the interface */
  assert.ok(/الصيغ|كلمات/.test(T.ar.aiSub));
  assert.ok(/phrasings|word matching/i.test(T.en.aiSub));
});

test('the answer badge says summary, never a copy (1.2.1, 1.2.2)', () => {
  for (const lang of ['ar', 'en']) {
    assert.ok(!/منقول|copied|copy of a published/i.test(T[lang].verified), lang + ' badge still claims a copy');
    assert.ok(!/منسوخ حرفي|word for word/i.test(T[lang].verifiedDef), lang + ' tooltip still claims a verbatim copy');
    assert.ok(!/منقول|copied/i.test(T[lang].aiMatchline), lang + ' match line still claims a copy');
    assert.ok(!/منقول|copied/i.test(T[lang].bVerifiedUnit), lang + ' header badge still claims a copy');
    assert.ok(!/منقول|copied/i.test(T[lang].aiSub), lang + ' engine card still claims a copy');
  }
  assert.ok(/ملخص/.test(T.ar.verified), 'the Arabic badge names a summary');
  assert.ok(/summary/i.test(T.en.verified), 'the English badge names a summary');
  const card = answerCard(KB[0], 0.9, ['x'], 'سؤال', false, 0.9);
  assert.ok(card.includes(T.ar.verified), 'the card carries the corrected badge');
});

test('every answer states it is indicative and not a binding opinion (1.2.4)', () => {
  for (const lang of ['ar', 'en']) {
    const s = T[lang].indicative;
    assert.ok(s && s.length > 40, lang + ' has no indicative statement');
  }
  assert.ok(/استرشاد/.test(T.ar.indicative), 'the Arabic sentence says the answer is indicative');
  assert.ok(/مش رأي ملزم/.test(T.ar.indicative), 'and that it is not a binding opinion');
  assert.ok(/indicative/i.test(T.en.indicative), 'the English sentence says indicative');
  assert.ok(/not a binding opinion/i.test(T.en.indicative), 'and not a binding opinion');
  const card = answerCard(KB[0], 0.9, ['x'], 'سؤال', false, 0.9);
  assert.ok(card.includes(T.ar.indicative), 'the answer card carries the sentence');
  assert.ok(card.indexOf(T.ar.indicative) < card.indexOf('class="src"'),
    'it is read with the answer, before the source card');
});

test('the text-file path reads the file on the device and asks its text', async () => {
  const input = w.document.getElementById('txtFile');
  assert.ok(input, 'the text-file input exists');
  assert.match(input.getAttribute('accept') || '', /\.txt|text\/plain/, 'it takes plain text');
  api.txtStart(new w.File(['ضريبة مشروع صغير حجم أعماله 800,000'], 'question.txt', { type: 'text/plain' }));
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(w.document.getElementById('ocrText').value, 'ضريبة مشروع صغير حجم أعماله 800,000',
    'the text is shown back for review before it is asked');
  assert.equal(w.document.getElementById('ocrBox').hidden, false, 'the review box opens');
  const stream = w.document.getElementById('stream');
  const before = stream.querySelectorAll('.msg.bot').length;
  w.document.getElementById('ocrUse').click();
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(stream.querySelectorAll('.msg.bot').length, before + 1, 'the question was asked');
  assert.ok(stream.textContent.includes(T.ar.indicative), 'and the answer carries the statement');
});

test('the text-file path uses no network API and caps the text at one question', async () => {
  const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const i = src.indexOf('function txtStart(');
  const body = src.slice(i, src.indexOf('/* ================= local review workspace'));
  assert.ok(body.includes('FileReader'), 'the file is read by the browser, not uploaded');
  assert.ok(!/fetch\(|XMLHttpRequest|FormData|navigator\.sendBeacon/.test(body), 'nothing leaves the device');
  api.txtStart(new w.File(['ا'.repeat(900)], 'long.txt', { type: 'text/plain' }));
  await new Promise((r) => setTimeout(r, 80));
  assert.ok(w.document.getElementById('ocrText').value.length <= 600, 'the text is capped at one question');
  assert.equal(w.document.getElementById('ocrNote').textContent, T.ar.txtCut, 'and it says it was cut');
});

test('a text file carrying a national ID is refused like a typed question', async () => {
  api.txtStart(new w.File(['رقمي القومي 29901011234567'], 'id.txt', { type: 'text/plain' }));
  await new Promise((r) => setTimeout(r, 80));
  const stream = w.document.getElementById('stream');
  const before = stream.querySelectorAll('.msg.bot').length;
  w.document.getElementById('ocrUse').click();
  await new Promise((r) => setTimeout(r, 80));
  const bots = stream.querySelectorAll('.msg.bot');
  assert.equal(bots.length, before + 1, 'the question produced one card');
  assert.match(bots[bots.length - 1].textContent, /اتحجب|Blocked/, 'and it is the privacy card');
});

/* ---------------- 1.4.1: the 1.4.0 Law 5 of 2025 settlement entry, restored ---------------- */

test('the settlement law answers, says its windows closed, and leaves penalties declined', () => {
  const e = KB.find((x) => x.id === 'settle-unregistered');
  assert.ok(e, 'the entry is in the base');
  assert.equal(lawIdOf(e), '5/2025', 'it counts as its own law, so the interface count moves to 10');
  assert.equal(e.src.status, 'ended', 'the windows it opened are closed, so the card must not read as live');
  assert.equal(e.src.verified, '2026-12-09');
  assert.ok(e.ar.a.includes('12 أغسطس 2025'), 'the Arabic card carries the extended deadline');
  assert.ok(e.en.a.includes('12 August 2025'), 'the English card carries the extended deadline');
  assert.ok(e.ar.a.includes('167 لسنة 2025') && e.en.a.includes('167 of 2025'),
    'the one ministerial extension is named, not left as a live window');
  for (const q of [
    'أنا مش مسجل في الضرايب من سنين، القانون 5 لسنة 2025 بيسامحني؟',
    'أنا مش مسجل في الضرايب، أعمل إيه في الفترات اللي فاتت؟',
    'does Law 5 of 2025 settle my unregistered past periods?',
  ]) {
    const r = match(q);
    assert.equal(r.kind, 'answer', q);
    assert.equal(r.e.id, 'settle-unregistered', q);
  }
  /* the card quotes the law's own wording about delay compensation, but a question that asks for
     a penalty figure is still declined: the entry must not become a penalty answer (audit 24) */
  for (const q of ['كام الغرامة على التأخير في تقديم الإقرار؟', 'what is the late payment penalty?']) {
    assert.equal(match(q).kind, 'decline', q);
  }
});

/* ---------------- 1.3.0: staff desk and the mergeable summary ---------------- */

test('the four new entries answer their own question and carry a verified source', () => {
  const ids = ['objection', 'tax-refund', 'assessment-limit', 'no-dues'];
  for (const id of ids) {
    const e = KB.find((x) => x.id === id);
    assert.ok(e, id + ' is missing from the base');
    assert.equal(e.src.status, 'live');
    assert.match(e.src.url, /^https:\/\//, id + ' needs an https source link');
    assert.match(e.src.verified, /^\d{4}-\d{2}-\d{2}$/, id + ' needs a verification date');
    assert.ok(e.src.art && e.src.law, id + ' needs a law and an article');
  }
  const q = {
    objection: 'الاعتراض على ربط الضريبة',
    'tax-refund': 'رد الضريبة المسددة بالزيادة',
    'assessment-limit': 'التقادم الضريبي',
    'no-dues': 'شهادة براءة ذمة'
  };
  for (const [id, text] of Object.entries(q)) {
    const r = match(text);
    assert.equal(r.kind, 'answer', text + ' should be answered');
    assert.equal(r.e.id, id, text + ' should reach ' + id);
  }
});

/* ---------------- 1.7.0: the four approved scope items, and the refusals that survive them ------- */

test('the four entries added in 1.7.0 answer their own question and carry a verified source', () => {
  const ids = ['dispute-settlement', 'listed-shares', 'egx-stamp', 'listing-incentive'];
  for (const id of ids) {
    const e = KB.find((x) => x.id === id);
    assert.ok(e, id + ' is missing from the base');
    assert.equal(e.src.status, 'live', id + ' is live law, not a closed window');
    assert.match(e.src.url, /^https:\/\//, id + ' needs an https source link');
    assert.equal(e.src.verified, '2026-12-10', id + ' was read off its own PDF on 10 December 2026');
    assert.ok(e.src.art && e.src.law, id + ' needs a law and an article');
    assert.ok((e.keys || []).length + (e.keysEn || []).length >= 12, id + ' needs everyday phrasings');
  }
  const q = {
    'dispute-settlement': ['عندي نزاع مع الضرايب قدام المحكمة، ينفع أنهيه؟', 'I have a tax dispute with the tax office in court, can I end it?'],
    'listed-shares': ['بعت اسهم في البورصة وكسبت، عليّا ضريبة؟', 'I sold shares on the exchange at a profit, do I owe tax?'],
    'egx-stamp': ['كام الدمغة على تداول الاسهم في البورصة؟', 'how much is the stamp duty on trading shares?'],
    'listing-incentive': ['شركة عايزة تطرح اسهمها في البورصة، فيه حافز؟', 'a company listing on the exchange, is there an incentive?']
  };
  for (const [id, texts] of Object.entries(q)) {
    for (const text of texts) {
      const r = match(text);
      assert.equal(r.kind, 'answer', text + ' should be answered');
      assert.equal(r.e.id, id, text + ' should reach ' + id);
    }
  }
});

test('what the new entries do not cover is still declined, not answered from a neighbour', () => {
  /* the two share entries cover securities listed on the Egyptian Exchange only. A share in a
     closed company, a capital gain outside the exchange, and crypto are all still refused, so the
     narrowing of the old blanket refusal did not turn into a licence to guess. */
  for (const text of [
    'بعت اسهم في شركة مش مقيدة في البورصة، عليّا ضريبة؟',
    'I sold shares in an unlisted company, is there tax?',
    'عندي ارباح راسماليه من بيع حصه في شركه مش مقيده',
    'capital gains on selling my stake in a private company',
    'لو بعت عمله رقميه وكسبت منها، عليّا ضريبه؟',
    'if I sell crypto at a profit, do I owe tax?'
  ]) {
    assert.equal(match(text).kind, 'decline', text + ' is outside what the entries cover');
  }
});

test('a staff reply is a file the citizen can open back, with the source attached', () => {
  api.setReview([
    { q: 'قدمت طلب استرداد ضريبة ومردوش', status: 'answered', entryId: 'tax-refund', note: 'راجع المأمورية بالمستندات', why: '' },
    { q: 'سؤال تاني لسه مفتوح', status: 'open', entryId: '', note: '', why: '' }
  ]);
  const text = api.revReplyText();
  assert.ok(text.includes('--- muyassir-reply ---'), 'the reply carries its own marker');
  assert.ok(text.includes('45'), 'the readable part carries the sourced answer');
  const items = api.revParse(text);
  assert.equal(items.length, 2, 'the reply reopens with both questions');
  assert.equal(items[0].entryId, 'tax-refund', 'and keeps the attached entry');

  const stream = w.document.getElementById('stream');
  stream.innerHTML = '';
  assert.equal(api.hoOpenReply(text), true, 'the citizen side accepts the reply');
  assert.ok(stream.textContent.includes(T.ar.replyPill), 'it is marked as a staff reply');
  assert.ok(stream.textContent.includes('راجع المأمورية بالمستندات'), 'the staff note is shown');
  assert.ok(stream.textContent.includes('المادة 53'), 'the answer card carries its article');
  assert.ok(stream.querySelector('a[href^="https://"]'), 'and its official link');
  assert.ok(stream.textContent.includes(T.ar.replyStill), 'the unanswered question says so');
});

test('a reply file is refused when it is not one, or when a question carries personal data', () => {
  assert.equal(api.hoOpenReply('hello'), false);
  assert.equal(api.hoOpenReply('--- muyassir-reply ---\n{"format":"other","items":[]}'), false);
  api.setReview([{ q: 'رقمي القومي 29901011234567', status: 'answered', entryId: 'no-dues', note: '', why: '' }]);
  assert.equal(api.hoOpenReply(api.revReplyText()), false, 'a national ID never comes back through a reply');
});

test('the anonymous counter exports per day, holds no question, and merges without double counting', () => {
  w.localStorage.setItem('muyassir.stats.v2', JSON.stringify({
    total: 3, by: { 'tax-refund': 2, none: 1 }, last: '2026-12-09',
    days: { '2026-12-09': { total: 3, by: { 'tax-refund': 2, none: 1 } } }
  }));
  const a = api.statsAggregate();
  assert.equal(a.format, 'muyassir-aggregate');
  assert.equal(a.days['2026-12-09'].total, 3);
  assert.ok(!JSON.stringify(a).includes('ضريبة'), 'the summary carries no question text');
  const other = {
    format: 'muyassir-aggregate', v: 1, app: '1.3.0', at: '2026-12-09T20:00:00.000Z',
    days: { '2026-12-09': { total: 2, by: { 'tax-refund': 1, 'no-dues': 1 } }, '2026-12-08': { total: 4, by: { none: 4 } } }
  };
  assert.equal(api.statsMergeObj(other), true);
  const t = api.mergedTotals();
  assert.equal(t.files, 1);
  assert.equal(t.total, 6, 'the two devices add up');
  assert.equal(t.by['tax-refund'], 1);
  assert.equal(api.statsMergeObj(other), 'dup', 'the same file is not counted twice');
  assert.equal(api.mergedTotals().total, 6);
  assert.equal(api.statsMergeObj({ format: 'nope' }), false);
  assert.equal(api.statsMergeObj({ format: 'muyassir-aggregate', at: 'x', days: { 'x': { total: 5 } } }), false,
    'a day that is not a date is ignored rather than merged');
});

test('cleanup', () => { dom.window.close(); });

test('the staff queue merges two copies without losing a claim or an audit line', () => {
  const qid = api.qidFor("سؤال واحد");
  const a = [{ id:qid, q:"سؤال واحد", status:"claimed", assignedTo:"منى", updatedAt:"2026-12-18T10:00:00.000Z",
    history:[{at:"2026-12-18T10:00:00.000Z", by:"منى", action:"claim"}] }];
  const b = [{ id:qid, q:"سؤال واحد", status:"answered", note:"اتجاوب", updatedAt:"2026-12-18T11:00:00.000Z",
    history:[{at:"2026-12-18T11:00:00.000Z", by:"أحمد", action:"status", from:"claimed", to:"answered"}] }];
  const ab = api.qMergeInto(a.map(x=>({...x})), b);
  const ba = api.qMergeInto(b.map(x=>({...x})), a);
  assert.equal(ab.length, 1, 'the same question is one item, not two');
  assert.equal(ab[0].history.length, 2, 'both audit lines survive');
  assert.equal(ab[0].status, "answered", 'the later copy decides the state');
  assert.equal(JSON.stringify(ab), JSON.stringify(ba), 'the merge is order-independent');
});

test('a question carrying a national ID never enters the queue', () => {
  const got = api.qMergeInto([], [{ q:"رقمي القومي 29801011234567، عليّا ضريبة؟", status:"open" }]);
  assert.equal(got.length, 0);
});

test('claiming a question records who took it', () => {
  api.setStaff({name:"منى", role:"agent"});
  api.setReview([{ id:api.qidFor("سؤال"), q:"سؤال", status:"open", history:[] }]);
  api.qClaim(0);
  const it = api.review[0];
  assert.equal(it.status, "claimed");
  assert.equal(it.assignedTo, "منى");
  assert.equal(it.history[it.history.length-1].action, "claim");
  api.setStaff({name:"", role:""});
});

test('the review screen shows a claim button, the assignee and the change log', () => {
  const q = "سؤال محتاج مصدر من موظف";
  api.setStaff({name:"منى", role:"agent"});
  api.setReview([{ id:api.qidFor(q), q:q, status:"open", history:[] }]);
  const box = w.document.getElementById("revList");
  assert.match(box.innerHTML, /data-claim="0"/, 'a claim button is on the item');
  assert.match(box.innerHTML, /data-close="0"/, 'a close button is on the item');
  const btn = box.querySelector('[data-claim="0"]');
  btn.dispatchEvent(new w.MouseEvent("click", {bubbles:true}));
  const it = api.review[0];
  assert.equal(it.status, "claimed");
  assert.equal(it.assignedTo, "منى");
  assert.match(w.document.getElementById("revList").innerHTML, /المسؤول:/, 'the assignee is shown');
  assert.equal(w.document.getElementById("revTally").textContent.includes("مستلم: ١"), true, 'the tally counts the claim');
});

test('a downloaded queue file merges back into the same list, and a second merge adds nothing', () => {
  api.setStaff({name:"منى", role:"agent"});
  api.setReview([{ id:api.qidFor("سؤال أ"), q:"سؤال أ", status:"claimed", assignedTo:"منى", history:[{at:"2026-12-18T10:00:00.000Z", by:"منى", action:"claim"}] }]);
  const text = "--- muyassir-queue ---\n" + JSON.stringify(api.qExport());
  const first = api.qMergeFromText(text);
  assert.equal(first.added, 0, 'its own export adds no new item');
  assert.equal(first.total, 1);
  const other = "--- muyassir-queue ---\n" + JSON.stringify({format:"muyassir-queue", v:2, items:[
    {id:api.qidFor("سؤال ب"), q:"سؤال ب", status:"answered", note:"اتجاوب", history:[{at:"2026-12-18T12:00:00.000Z", by:"أحمد", action:"status", from:"open", to:"answered"}]}
  ]});
  const second = api.qMergeFromText(other);
  assert.equal(second.added, 1);
  assert.equal(second.total, 2, 'the claim on the first item survives the merge');
  assert.equal(api.review.find(x=>x.q==="سؤال أ").assignedTo, "منى");
});

test('the 16395 handoff carries the conversation before the refusal, and no personal numbers', () => {
  api.setHandoff([
    { q:"الضريبة على بيع أرض فضاء؟", t:"2026-12-18T10:00:00.000Z", why:"السؤال خارج النصوص المنشورة عندنا",
      ctx:[{q:"أنا مسجل في القيمة المضافة", a:"سجلت"}, {q:"رقمي القومي 29801011234567", a:"لا"}] },
    { q:"رقمي الضريبي 123456789 وسؤالي إيه؟", t:"2026-12-18T11:00:00.000Z", why:"x" }
  ]);
  const p = api.handoffPayload(0, "16395");
  assert.equal(p.format, "muyassir-handoff");
  assert.equal(p.channel, "16395");
  assert.equal(p.guarantees.requestSent, false, 'the payload states that nothing was sent');
  assert.equal(p.items[0].context.length, 1, 'the context question with a national ID is dropped');
  assert.match(p.summary, /أنا مسجل في القيمة المضافة/, 'the summary names the questions before it');
  assert.match(p.summary, /الضريبة على بيع أرض فضاء/, 'and the refused one');
  assert.equal(api.handoffPayload(1, "16395"), null, 'a refused question carrying a tax number is not packaged at all');
  const txt = api.handoff16395Text(0);
  assert.match(txt, /تحويل من مُيَسِّر/);
  assert.equal(txt.includes("29801011234567"), false, 'the pasted summary carries no national ID');
  api.setHandoff([]);
});

test('every label the language pass touches has a string, so no button renders empty or "undefined"', () => {
  /* the 16395 buttons shipped with no string for a moment and rendered as blank pills; this catches
     that class of miss for every element the language pass sets, in both languages */
  const keys = ["i16395Title","i16395Note","i16395ItemLabel","i16395Copy","i16395Dl","i16395Stub",
    "qLimit","staffNameLabel","staffRoleLabel","staffSave","staffRoleAgent","staffRoleReviewer","staffRoleLead",
    "revPickLabel","revDl","revClear","revStaffLabel","revNoServer","qClaim","qClose","qMerged","revTally2"];
  for (const lang of ["ar","en"]) {
    const t = T[lang];
    for (const key of keys) {
      assert.equal(typeof t[key], "string", lang + ": missing string for " + key);
      assert.notEqual(t[key].trim(), "", lang + ": empty string for " + key);
    }
  }
});

test('a tester marks each answer and the measurement keeps verdict, refusal and time', () => {
  api.setMeasure([]);
  api.measureStart("سؤال عن الإقرار", "answer", "sme-simplified-2027", Date.now()-2500);
  assert.equal(api.measureMark("right"), true);
  api.measureStart("سؤال خارج التغطية", "refuse", "", Date.now()-1000);
  api.measureMark("wrong");
  api.measureStart("سؤال بصياغة غريبة", "answer", "vat-rate", Date.now());
  api.measureMark("confused");
  const s = api.measureSummary();
  assert.equal(s.n, 3);
  assert.equal(s.right, 1);
  assert.equal(s.wrong, 1);
  assert.equal(s.confused, 1);
  assert.equal(s.refusalsWrong, 1, 'a refusal marked wrong is counted apart');
  assert.equal(s.answered, 2);
  assert.equal(s.refused, 1);
  assert.ok(s.medianMs > 0, 'the time from question to answer is recorded');
  const exp = api.measureExport();
  assert.equal(exp.format, "muyassir-measure");
  assert.equal(exp.runs.length, 3);
  assert.equal(api.measureMark("right"), false, 'marking with nothing pending does nothing');
  api.setMeasure([]);
});

test('a reply file that still carries the queue block opens as a reply, and merges as a queue', () => {
  /* the shipped 1.9.2 wrote both blocks into one file and could not open its own reply */
  const entry = KB[0];
  api.setStaff({name:"منى", role:"agent"});
  api.setReview([{ q:"سؤال محتاج إجابة", status:"answered", entryId:entry.id, note:"إجابة الموظف",
    history:[{at:"2026-12-18T10:00:00.000Z", by:"منى", action:"claim"}] }]);
  const reply = api.revReplyText();
  const file = reply + "\n\n--- muyassir-queue ---\n" + JSON.stringify(api.qExport());
  assert.equal(api.hoOpenReply(file), true, 'the reply block is still parsed with the queue block after it');
  const stream = w.document.getElementById("stream").textContent;
  assert.match(stream, /سؤال محتاج إجابة/, 'the question rendered in the chat');
  assert.match(stream, /إجابة الموظف/, 'and the staff note with it');
  const merged = api.qMergeFromText(file);
  assert.notEqual(merged, null, 'the same file still merges as a queue');
  assert.equal(merged.added, 0, 'merging its own queue adds nothing');
  api.setReview([]);
  api.setStaff({name:"", role:""});
});

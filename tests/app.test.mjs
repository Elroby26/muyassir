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

test('the knowledge base holds the 13 entries and they rest on 9 different laws', () => {
  assert.equal(KB.length, 13);
  const laws = new Set(KB.map(lawIdOf));
  assert.equal(laws.size, 9, 'the single law count the interface shows must be 9, not 12 or 6');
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

test('the interface calls the engine the default path, not an option', () => {
  for (const lang of ['ar', 'en']) {
    const text = T[lang].aiTitle + ' ' + T[lang].aiSub;
    assert.ok(!/اختياري|optional/i.test(text), lang + ' still calls the engine optional');
  }
  assert.ok(/المسار الأساسي/.test(T.ar.aiTitle));
  assert.ok(/fallback|verifier/.test(T.en.aiSubOn) || /بديل/.test(T.ar.aiSubOn));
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

test('cleanup', () => { dom.window.close(); });

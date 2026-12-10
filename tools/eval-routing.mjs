/* Measure how the shipped app routes the fixed colloquial set.
 *
 * It runs the real files: index.html + app.js in a DOM, the real quantised model from ./models,
 * and the committed ai-index.json. Nothing is stubbed, so the number it prints is the number a
 * visitor gets. The routing decision itself is the app's own: match() for the keyword path,
 * aiRank() for the embedding path, and aiDecide() for the rule that combines them.
 *
 *   npm install --no-save @xenova/transformers@2.17.2 jsdom
 *   bash tools/fetch-model.sh            # the weights, once
 *   node tools/eval-routing.mjs          # prints every question, then the totals
 *   node tools/eval-routing.mjs --json   # the same table as JSON
 *   node tools/eval-routing.mjs --set tests/colloquial-holdout.json
 *                                        # a different question file, same measurement
 *   node tools/eval-routing.mjs --cache tests/colloquial-vectors.json
 *                                        # reuse the question vectors instead of re-embedding
 *
 * A question passes when the app answers with the expected entry, or declines when the set says
 * the question is outside coverage. Exit code is 1 when anything fails, so CI or a person can
 * gate on it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { pipeline, env } from '@xenova/transformers';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const cacheAt = (() => { const i = args.indexOf('--cache'); return i >= 0 ? args[i + 1] : null; })();
const setAt = (() => { const i = args.indexOf('--set'); return i >= 0 ? args[i + 1] : 'tests/colloquial-set.json'; })();

env.localModelPath = path.join(ROOT, 'models') + path.sep;
env.allowRemoteModels = false;
env.allowLocalModels = true;

const set = JSON.parse(fs.readFileSync(path.join(ROOT, setAt), 'utf8'));
const index = JSON.parse(fs.readFileSync(path.join(ROOT, 'ai-index.json'), 'utf8'));

function loadApp(lang) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .replace(/<script src="app\.js"><\/script>/, '');
  const dom = new JSDOM(html, {
    url: 'https://example.test/' + (lang === 'en' ? '#lang=en' : ''),
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  dom.window.eval(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'));
  return dom.window;
}

const apps = { ar: loadApp('ar'), en: loadApp('en') };
const ext = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: true });

/* wire the app's own semantic path up to the real model, exactly as aiLoad() does in the browser */
for (const lang of ['ar', 'en']) {
  const AI = apps[lang].__AI;
  AI.st = 'ready';
  AI.ext = ext;
  AI.vec = index.entries;
  AI.probes = index.probes;
}

let cache = {};
if (cacheAt && fs.existsSync(cacheAt)) cache = JSON.parse(fs.readFileSync(cacheAt, 'utf8'));

async function vectorFor(q) {
  if (cache[q]) return cache[q];
  const out = await ext(['query: ' + q], { pooling: 'mean', normalize: true });
  const v = out.tolist()[0].map((x) => Math.round(x * 1e5) / 1e5);
  cache[q] = v;
  return v;
}

const rows = [];
for (const item of set.questions) {
  for (const lang of ['ar', 'en']) {
    const q = item[lang];
    const app = apps[lang];
    const kw = app.__muyassir.match(q);
    const v = await vectorFor(q);
    const cos = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
    let b1 = null, b2 = null;
    for (const id in app.__AI.vec) {
      const s = cos(v, app.__AI.vec[id]);
      if (!b1 || s > b1.s) { b2 = b1; b1 = { id, s }; } else if (!b2 || s > b2.s) { b2 = { id, s }; }
    }
    let probe = -1;
    for (const p of app.__AI.probes) { const s = cos(v, p.v); if (s > probe) probe = s; }
    const rank = { id: b1.id, s1: b1.s, id2: b2 ? b2.id : null, s2: b2 ? b2.s : 0, probe };
    const fin = app.__muyassir.aiDecide(kw, rank);
    const got = fin.kind === 'answer' ? fin.e.id : fin.kind;
    rows.push({
      id: item.id, lang, q, expect: item.expect, got,
      pass: got === item.expect,
      kw: kw.kind === 'answer' ? kw.e.id : kw.kind,
      kwRaw: kw.raw === undefined ? null : Math.round(kw.raw * 1000) / 1000,
      s1: Math.round(rank.s1 * 1000) / 1000,
      s2: Math.round(rank.s2 * 1000) / 1000,
      margin: Math.round((rank.s1 - rank.s2) * 1000) / 1000,
      probe: Math.round(probe * 1000) / 1000,
      sim: rank.id
    });
  }
}

if (cacheAt) fs.writeFileSync(cacheAt, JSON.stringify(cache, null, 1) + '\n');

const totals = {};
for (const lang of ['ar', 'en']) {
  const r = rows.filter((x) => x.lang === lang);
  const answerable = r.filter((x) => x.expect !== 'decline');
  totals[lang] = {
    correct: r.filter((x) => x.pass).length,
    of: r.length,
    answerable: answerable.filter((x) => x.pass).length,
    answerableOf: answerable.length,
    declines: r.filter((x) => x.expect === 'decline' && x.pass).length,
    declinesOf: r.filter((x) => x.expect === 'decline').length,
    keywordOnly: answerable.filter((x) => x.kw === x.expect).length
  };
}

if (asJson) {
  console.log(JSON.stringify({ totals, rows }, null, 1));
} else {
  for (const r of rows) {
    console.log(
      (r.pass ? 'ok  ' : 'FAIL') + ' ' + r.id + '/' + r.lang +
      '  want ' + r.expect.padEnd(26) + ' got ' + String(r.got).padEnd(26) +
      ' kw ' + String(r.kw).padEnd(26) +
      ' s1 ' + r.s1.toFixed(3) + ' s2 ' + r.s2.toFixed(3) + ' m ' + r.margin.toFixed(3) +
      ' probe ' + r.probe.toFixed(3) + '  ' + r.q
    );
  }
  console.log('');
  for (const lang of ['ar', 'en']) {
    const t = totals[lang];
    console.log(lang + ': ' + t.correct + '/' + t.of + ' overall · ' +
      t.answerable + '/' + t.answerableOf + ' of the answerable ones on the intended entry · ' +
      t.declines + '/' + t.declinesOf + ' out-of-coverage questions declined · ' +
      'keyword path alone ' + t.keywordOnly + '/' + t.answerableOf);
  }
}

process.exit(rows.every((r) => r.pass) ? 0 : 1);

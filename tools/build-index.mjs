/* Rebuild ai-index.json: one vector per entry, plus the out-of-coverage probes.
 *
 * The app compares a question's vector with these, so an entry added or reworded without a rebuild
 * is reachable by the keyword scorer only. Run this after touching the knowledge base.
 *
 *   npm install --no-save @xenova/transformers@2.17.2 jsdom
 *   bash tools/fetch-model.sh          # the weights, once (118 MB, not committed)
 *   node tools/build-index.mjs
 *
 * It reads the entries out of app.js itself (through jsdom, exactly as the tests do), embeds the
 * same quantised model the browser loads, and rewrites ai-index.json. The recipe below is the one
 * the committed vectors were built with: e5 wants the "passage: " prefix on documents and
 * "query: " on questions, and the title and keywords are repeated in both languages so a question
 * phrased in either one lands on the same entry.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { pipeline, env } from '@xenova/transformers';

const ROOT = path.resolve(import.meta.dirname, '..');
const MODEL_DIR = process.env.MODEL_DIR || path.join(ROOT, 'models') + path.sep;
env.localModelPath = MODEL_DIR;
env.allowRemoteModels = false;
env.allowLocalModels = true;

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace(/<script src="app\.js"><\/script>/, '');
const dom = new JSDOM(html, { url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true });
dom.window.eval(fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8'));
const KB = dom.window.__muyassir.KB;
const current = JSON.parse(fs.readFileSync(path.join(ROOT, 'ai-index.json'), 'utf8'));

const passage = e => 'passage: ' + e.ar.t + ' · ' + (e.keys || []).join(' · ') + ' · '
  + e.en.t + ' · ' + (e.keysEn || []).join(' · ') + '\n' + e.ar.a;
const r5 = v => v.map(x => Math.round(x * 1e5) / 1e5);

const ext = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { quantized: true });

const entries = {};
const outE = await ext(KB.map(passage), { pooling: 'mean', normalize: true });
KB.forEach((e, i) => { entries[e.id] = r5(outE.tolist()[i]); });

const probes = [];
const outP = await ext(current.probes.map(p => 'passage: ' + p.t), { pooling: 'mean', normalize: true });
current.probes.forEach((p, i) => probes.push({ t: p.t, v: r5(outP.tolist()[i]) }));

const next = {
  model: current.model, dtype: current.dtype, dim: current.dim,
  /* a hash of the exact text embedded below, so a test can tell whether the index still matches the
     entries and their keys (a key added without a rebuild is invisible to the model) */
  sourceHash: crypto.createHash('sha256').update(KB.map(passage).join('\u0000')).digest('hex').slice(0, 16),
  built: new Date().toISOString().slice(0, 10),
  recipe: 'passage = "passage: " + ar title + " · " + ar keys + " · " + en title + " · " + en keys + newline + ar answer; mean pooling, normalised; @xenova/transformers 2.17.2 on onnx/model_quantized.onnx from ./models (the files the browser loads)',
  entries, probes
};
fs.writeFileSync(path.join(ROOT, 'ai-index.json'), JSON.stringify(next));
console.log('wrote ai-index.json:', Object.keys(entries).length, 'entries,', probes.length, 'probes');

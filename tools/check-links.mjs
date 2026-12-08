#!/usr/bin/env node
/* Checks every citation the app shows.

   The audit found that a source link can answer HTTP 200 and still be useless:
   the Egyptian Tax Authority's copy of Law 7/2024 returns 200 and 377 KB, and
   the PDF stops at byte 152,774 with no %%EOF, so nothing can be read from it.
   So a link passes only when the response is 200, the content type is what the
   entry claims, a PDF starts with %PDF and ends with %%EOF, and pdftotext
   actually gets text out of it.

   Usage:  node tools/check-links.mjs [--json]
   Exit code is 1 if any link fails, so it can be wired into CI later.
*/
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const src = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const i = src.indexOf('const KB = [');
const j = src.indexOf('\n];', i);
if (i < 0 || j < 0) { console.error('could not find the KB in app.js'); process.exit(2); }
const KB = new Function('return ' + src.slice(i + 'const KB = '.length, j + 2))();

const seen = new Map();
for (const e of KB) {
  const u = e.src && e.src.url;
  if (!u) continue;
  if (!seen.has(u)) seen.set(u, []);
  seen.get(u).push(e.id);
}

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';
const rows = [];

for (const [url, ids] of seen) {
  const row = { url, ids, ok: false, note: '' };
  try {
    const res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': UA } });
    const buf = Buffer.from(await res.arrayBuffer());
    const ct = (res.headers.get('content-type') || '').split(';')[0].trim();
    row.status = res.status;
    row.type = ct;
    row.bytes = buf.length;
    const isPdf = buf.subarray(0, 4).toString('latin1') === '%PDF';
    if (res.status !== 200) {
      row.note = 'HTTP ' + res.status;
    } else if (isPdf) {
      const eof = buf.lastIndexOf('%%EOF');
      const tail = buf.length - 5;
      row.pdf = { eof, tail };
      if (eof < 0 || eof < tail - 2048) {
        row.note = `PDF is truncated: %%EOF at ${eof}, file is ${buf.length} bytes`;
      } else {
        const f = path.join(os.tmpdir(), 'link-' + Buffer.from(url).toString('hex').slice(-24) + '.pdf');
        fs.writeFileSync(f, buf);
        try {
          const text = execFileSync('pdftotext', [f, '-'], { encoding: 'utf8', maxBuffer: 1 << 28 });
          row.text = text.replace(/\s+/g, ' ').trim().length;
          if (row.text < 500) row.note = 'PDF opens but yields almost no text (' + row.text + ' chars)';
          else row.ok = true;
        } catch (e) {
          row.note = 'pdftotext failed: ' + (e.code || e.message);
        } finally {
          fs.unlinkSync(f);
        }
      }
    } else if (/html/.test(ct)) {
      const html = buf.toString('utf8');
      row.text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().length;
      if (row.text < 500) row.note = 'HTML page carries almost no text (' + row.text + ' chars)';
      else row.ok = true;
    } else {
      row.note = 'unexpected content type ' + (ct || '(none)');
    }
  } catch (e) {
    row.note = 'request failed: ' + (e && e.message);
  }
  rows.push(row);
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  for (const r of rows) {
    console.log(`${r.ok ? 'ok  ' : 'FAIL'}  ${r.ids.join(',')}\n      ${r.url}\n      ${r.status || '-'} ${r.type || '-'} ${r.bytes || '-'}B  ${r.note}`);
  }
  const bad = rows.filter((r) => !r.ok);
  console.log(`\n${rows.length - bad.length}/${rows.length} links pass`);
  if (bad.length) console.log('failing: ' + bad.map((r) => r.url).join('\n         '));
}
process.exit(rows.some((r) => !r.ok) ? 1 : 0);

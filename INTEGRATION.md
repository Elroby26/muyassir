# Putting مُيَسِّر inside the Authority's site

This note is for whoever hosts or maintains the app on an Authority domain. It covers what the
package needs from a web server, how the app behaves once it is served there, the shape of the
content file, and how a new decision is added without rebuilding anything.

It describes the app as it is at version 1.9.1. Nothing here promises a service that does not
exist: the app has no server side, no hosted queue and no admin screen. What exists for the queue
and for the 16395 handoff is a file and a payload, described in sections 7 and 8.

## 1. What the package is

A folder of static files. No server code, no build step, no package install, no runtime
dependency, no database.

| File | What it is |
| --- | --- |
| `index.html` | the interface: markup, CSS and the static labels |
| `app.js` | the engine: matching, answer cards, calculators, export list, local review |
| `entries.json` | the decisions file, read at boot (section 4) |
| `legal.html` | about, privacy policy and terms, in Arabic and English |
| `manifest.json`, `icon-*.png` | install-to-home-screen manifest and icons |
| `sw.js` | service worker: app shell, offline behaviour |
| `ai-index.json` | the entry vectors and out-of-coverage probes the local model compares against |
| `transformers.min.js`, `ort-wasm-*.mjs`, `ort-wasm-*.wasm.gz` | the on-device model runtime |
| `models/` | the model weights, 85 MB gzipped, fetched with `tools/fetch-model.sh` |
| `ocr/` | the optional image reader, 15 MB, fetched only when someone uses it |

Two properties the Authority should be able to rely on:

- **Every path is relative** (`./`), so the folder works at any URL path, including a
  subdirectory such as `https://<authority>/muyassir/`.
- **Nothing is sent anywhere.** Once the files are downloaded there is no request to the
  Authority's servers, to any other origin, or to any model provider: matching runs in the page,
  the model runs in the page, image reading runs in the page, and a question read from a text file
  is read in the page. There is no account, no cookie, no analytics and no third-party script.

## 2. Serving it

- **HTTPS.** The service worker, the WebAssembly runtime and `DecompressionStream` all need a
  secure context.
- **One directory, whole folder.** Serve the folder from a single path and keep `sw.js` at its
  root: a service worker controls its own directory and everything below it, so the app cannot be
  split across paths.
- **Do not let the server decode the `.gz` files.** `models/…/model_quantized.onnx.gz`,
  `tokenizer.json.gz` and `ort-wasm-simd-threaded.asyncify.wasm.gz` are decompressed by the page
  itself. They must be served as `application/octet-stream` with **no** `Content-Encoding: gzip`:
  if the server adds it, the browser decodes the bytes and the page's own decompression fails.
- **Content types:** `.mjs` → `text/javascript`, `.json` → `application/json`, `.wasm` →
  `application/wasm`, the rest as usual.
- **Content-Security-Policy**, if the Authority sets one: `script-src 'self'
  'wasm-unsafe-eval'`, `worker-src 'self'`, `connect-src 'self'`. The model runtime compiles
  WebAssembly in the page, which is what `'wasm-unsafe-eval'` allows. No `unsafe-inline` is needed.
- **Caching.** The service worker asks the network first for `index.html`, `app.js`,
  `entries.json`, `legal.html` and `manifest.json`, so a corrected decision reaches a returning
  visitor on their next visit. The model and OCR files are cached first, because re-downloading
  them would cost the visitor 85 MB. A short `max-age` on the five content files is harmless.
- **Storage on the Authority's origin.** The app keeps its local data in the browser under
  whatever origin serves it: the export list (`muyassir.handoff.v1`), the local review
  (`muyassir.review.v1`), an anonymous counter (`muyassir.stats.v2`), two engine flags, the app
  shell cache and the model cache. Other paths on that origin cannot read it, and it is cleared
  from the app's own «بياناتي على الجهاز» tab. Budget the 85 MB model per browser profile, not per
  visitor.

## 3. Two ways to place it inside the Authority's site

1. **A link or a redirect to the app's own path.** Simplest, and the only shape that installs to a
   home screen and works offline as a PWA.
2. **An iframe inside an existing page.** The app is an ordinary page and needs no cooperation
   from the parent, but the response has to allow it: `Content-Security-Policy: frame-ancestors
   https://<authority>`. (`X-Frame-Options: ALLOW-FROM` is not reliable across browsers; use CSP.)
   Give the frame an explicit height and let the page scroll. The app sets its own `lang` and
   `dir`, so the parent page does not have to.

In both shapes it is the same static package: no API key, no endpoint and no backend has to be
provisioned for it.

## 4. `entries.json`: the decisions file

The file the app reads at boot. It ships with an empty `entries` array and a `_format` line that
restates the rules. The 24 built-in entries live in `app.js`, because their text is fixed
alongside the code it was verified against. An entry added here is answered exactly like a
built-in one.

```json
{
  "_format": "…",
  "entries": [
    {
      "id": "sme-simplified-2027",
      "ar": { "t": "…", "a": "…" },
      "en": { "t": "…", "a": "…" },
      "keys": ["…", "…"],
      "keysEn": ["…"],
      "src": {
        "law": "…", "art": "…", "from": "…",
        "status": "live", "verified": "2026-12-09",
        "url": "https://…", "lawId": "6/2025",
        "note": "…", "textAsOf": "…", "urlLabel": "…"
      }
    }
  ]
}
```

Required, or the entry is refused:

| Field | Rule |
| --- | --- |
| `id` | a unique string, not already used by a built-in entry or by an earlier entry in the file |
| `ar.t`, `ar.a` | Arabic title and answer, both non-empty |
| `en.t`, `en.a` | English title and answer, both non-empty |
| `keys` | a non-empty array of Arabic keywords and phrasings a citizen would type |
| `src.law` | the law as published |
| `src.art` | the article |
| `src.from` | the date the rule took effect |
| `src.status` | `live` or `ended`; an `ended` entry still shows, with its end tag |
| `src.verified` | the date a person last checked this entry against the published text, `YYYY-MM-DD` |
| `src.url` | an `https://` link to the published text, and nothing else |

Optional: `keysEn` (English phrasings), `src.lawId` (groups entries that quote the same law, for
the law count the interface shows), `src.note`, `src.textAsOf` (which consolidated version the
entry was read from) and `src.urlLabel`.

An entry that fails a rule is **not answered and not silently dropped**: it appears in the source
log as «مرفوض: …» / "rejected: …" with the reason, so a mistake in the file is visible in the app.

## 5. Adding a decision without a rebuild

1. Add the entry to `entries.json` and keep the file valid JSON.
2. Deploy the file. There is nothing to build, no version bump, no change to `app.js`.
3. The next visit picks it up. The service worker asks the network first for `entries.json`, so a
   returning visitor gets the new decision on their next load, and an offline visitor keeps the
   copy they already have until they are back online.

The new entry then behaves like a built-in one: the keyword matcher can route to it, the answer
card renders its law, article, validity date, verification date and link, the follow-up
suggestions can include it, the source log lists it, and the entry and law counts in the header
update by themselves because both are computed from the loaded entries.

Two things it does not get by itself:

- **A place in the semantic engine.** `ai-index.json` holds one 384-dimension vector per entry id
  and 14 out-of-coverage probes. An entry with no vector there is still answered, by the keyword
  scorer; the model simply never selects it. Adding it to the engine means computing its vector
  with the same model and the same pooling the app uses for a question (mean pooling, normalised)
  and adding it under the entry's id. That is a data change, still no rebuild.
- **A checked source.** `src.verified` is a date a person set after reading the published text.
  The app cannot tell whether an article has been amended since, and it never guesses.

Two rules for whoever writes an entry:

- The answer is a **summary of the published text**, written plainly, carrying the figure or the
  rule the article states. It is never advice, never an interpretation of a particular case, and
  never a figure the article does not contain.
- If the entry describes a rule that has ended, say so and set `status: "ended"`. The app keeps it
  visible with the date it stopped, because an outdated answer the reader recognises as outdated is
  safer than a missing one.

## 6. What this integration does not include

- No server-side log and no dashboard: a refused question stays in the visitor's browser, in the
  export list they control. The staff queue that exists is a file two people exchange by hand
  (section 7); nothing is centralised. A hosted queue is Phase 2 in the proposal, not built.
- No admin screen: `entries.json` is the interface, and reviewing it is a code review.
- No automatic re-verification of citations: `src.verified` records a human check, and
  `node tools/check-links.mjs` only proves the links still resolve.

## 7. The staff queue: a file, not a server

The review tab (`#view-rev`) keeps a queue on the device. Each question has an id derived from its
own text, a state (`open`, `claimed`, `answered`, `nosource`, `closed`), the name of the staff
member holding it, and a change log. «نزّل الطابور للمشاركة» writes the readable review plus a
machine block under the marker `--- muyassir-queue ---`; «افتح ملف تصدير أو ادمج طابور» merges a
file that carries that block into the queue on this device. The merge dedupes by id, unions the
change logs without duplicates, lets the later copy decide the visible state, and writes a fixed
key order, so two people who merged the same two copies end up with the same file in either
direction. A question carrying a national ID or a tax number is refused on import.

What a hosted version would need, and what the tab says in one line: a database, accounts with real
authentication (the name in the log today is a label typed on the device), a per-action record staff
cannot edit, both people seeing each other's work live, and a way to tell the citizen a reply
arrived. None of that exists here, and none of it is stubbed to look as if it does.

## 8. The 16395 handoff: a payload shape, sent by the person

The handoff tab builds the summary a person hands to the 16395 line or to a staffed desk when the
app refuses a question. Two outputs, both local:

- «انسخ ملخص التحويل» copies a short plain-text summary: the refused question, the few questions
  before it, the reason for the refusal, and the app version.
- «نزّل ملف التحويل (JSON)» writes the same thing as the object a hosted version would post.

The object, fixed at format `muyassir-handoff` version 1:

```json
{
  "format": "muyassir-handoff", "v": 1,
  "at": "2026-12-18T17:00:00.000Z", "app": "1.9.1",
  "channel": "16395", "locale": "ar",
  "summary": "plain-text account of the conversation up to the refusal",
  "items": [{
    "id": "q-…", "q": "the refused question", "why": "the reason shown to the citizen",
    "at": "…", "context": [{"q": "…", "a": "…"}], "considered": ["entry ids near it, if any"]
  }],
  "guarantees": {"personalNumbersRemoved": true, "requestSent": false, "offline": true}
}
```

`channel` is `16395` or `authority-site`. Both are produced by the same builder, so an endpoint
that accepts one accepts the other. A question carrying a national ID or a tax number is dropped
before the object is built, and the payload is refused outright if the refused question itself
carries one.

**Nothing is sent.** There is no endpoint in this app, no key, no fetch, and `requestSent` is
`false` in every payload. The integration the track asks for is the shape and the summary, plus the
person's own choice of where it goes: a phone call, WhatsApp, or the Authority's site if it has a
form. What a hosted version still needs on our side: a receiving endpoint with authentication, a
ticket number returned to the citizen, and a stated retention period for what it stores.

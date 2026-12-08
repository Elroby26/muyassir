# Changelog

## 1.1.0 — 8 December 2026

Everything here comes from the audit of the 1.0 build. The audit's 25 findings are
listed in the pull request that carries this version, each one marked fixed, not
fixed, or fixed differently.

### Answers and matching

- A question about VAT registration ("هل أنا ملزم بالتسجيل؟") was answered with the
  14% rate card, labelled «إجابة موثّقة». The matcher now reads the intent behind the
  question: registration words can only reach the registration and tax-card entries,
  and rate words can only reach rate entries. When the intent and the best entry
  disagree, the app declines and says why instead of answering.
- The «موثّقة» label now means only what it says: the words are copied from a
  published text. A match whose words cover less than 60% of the question is shown
  with a note that it is a weak match, however high the score.
- Confidence can no longer exceed 1, and the score that ranks entries is no longer
  the score that is displayed.
- Inheritance questions are declined with an explanation instead of being answered
  with the property-disposal or company-tax card, and so is a startup-exemption
  question that the app itself offers as an example of what it cannot answer.
- Entries gained the colloquial keys they were missing (selling a flat, distributed
  profits, e-invoices being mandatory). Routing over a 13-question colloquial set:
  13/13; over 9 out-of-coverage questions: 9 declined, 0 answered.

### Money parsing

- Amounts written with thousands separators (`800,000`, `800 000`, `1.200.000`,
  `٬`), Arabic-Indic digits and scale words («ألف», «مليون», «مليار») are read
  correctly. The app's own English example, `turnover 800,000`, now reaches the
  calculator instead of being ignored.

### Privacy and safety

- A question is never written into an HTML attribute any more. Escaping alone was
  not enough: `esc()` was correct for text and wrong for attributes, and a crafted
  `#q=` link could run script. Question text now reaches the DOM as text, and the
  link's question is validated and then removed from the URL.
- The privacy guard now catches what the app promises to catch: national IDs,
  Egyptian mobile numbers (010/011/012/015, +20, 0020), e-mail addresses, landlines
  and tax numbers in a registration context. Invoice numbers are no longer mistaken
  for personal data.
- The counter that remembers which entries answered stores entry ids only. The old
  key, which could hold question text, is deleted on first load.
- The page carries a Content-Security-Policy that allows no script, style, frame or
  connection other than its own files.
- `legal.html` (new): publisher, non-affiliation notice, privacy policy written
  against Egyptian law 151/2020 and its executive regulations (Decree 816/2025),
  terms, and the licence. The footer links to it.

### Data the user can get back

- «بياناتي على الجهاز»: export everything to one JSON file, restore it, clear it,
  and see the storage the browser reports. Previously, clearing site data lost every
  refused question with no way back.

### Offline behaviour

- `entries.json`, `index.html`, `app.js` and `legal.html` are network-first, so a
  correction or a deletion reaches a returning visitor. In 1.0 they were cache-first
  and a removed entry kept answering. Model and OCR files stay cache-first.
- A response is only cached when it really is the app, so a captive portal page is
  never stored as the interface.
- The model files are fetched with `cache: 'no-store'`, so the browser's HTTP cache
  no longer keeps a second 85 MB copy of the model next to the service worker's.
- The download meter counts the bytes actually downloaded (85 MB) instead of the
  decompressed stream (129 MB).

### Claims that did not match the code

- The model footprint is stated as it is: 85 MB downloaded, about 135 MB in memory
  while it runs, with the measured figure from `navigator.storage.estimate()` shown
  in the interface.
- The interface no longer says semantic matching is the default path: keyword
  matching is the default, and the model is an option the user switches on.
- One law count, computed from the entries (9), replaces the three that disagreed
  (6, 9, 12).
- Each source row shows the date that entry was verified, not one date for the
  whole base.
- One date format and one number format per language, everywhere.

### Repository

- `LICENSE` (MIT, for the app's own code), `THIRD-PARTY-NOTICES.md`, and the
  Apache-2.0 text that `ocr/tesseract.min.js` points at but was missing.
- `npm test`: 20 tests over the matcher, the amount parser, the privacy guard, the
  calculators, escaping and the service worker, run in CI on every push.
- `tools/check-links.mjs`: checks every citation for content, not just status.
- `app.js` split out of `index.html` so the app's code can be read, tested and
  cached on its own.

# مُيَسِّر (Muyassir) — sourced tax answers, with the source attached

A single-page app that answers Egyptian tax and tax-facilitation questions **from published legislation only**, and declines with a handoff when it has nothing sourced to quote. It installs to a phone home screen and works with no network at all.

A citizen-facing assistant: ask a tax question, get an answer with the law behind it, or get a straight handoff to a person. Content last checked against the published texts: **9 December 2026**.

## What it does

Five tabs:

| Tab | What it does |
| --- | --- |
| المحادثة (Chat) | Ask a question in Arabic or English, typed, read from a picture, or read from a plain text file. Every answer arrives with a source card, and the card states that the answer is indicative and not a binding opinion. |
| الحاسبة (Calculators) | Salary tax, the simplified turnover regime, and VAT. |
| سجل المصادر (Source log) | All 33 entries with law, article, validity and a live/ended tag. Each row carries the date that entry was last checked against its own published text, because they were not all checked on the same day. |
| تصدير الأسئلة (Export) | Every question the app refused, with its timestamp and the reason, kept on the device in a list the user controls. Nothing is sent: the user can copy it, download it, or open a `mailto:` / `wa.me` draft. |
| مكتب الموظف (Staff desk) | The staff side of the same file. Open a citizen's export, give each question a status and a note, attach a sourced answer from the knowledge base, and download a reply file. The citizen opens that file from the Export tab and reads the answer in the chat, with its law, article and link. |

Every answer card carries the law, the article, the date the rule took effect, a `ساري` / `منتهي السريان` tag, the date it was last checked against the published text, and a link to that text.

When the question falls outside the 33 entries, the app does not guess: it says it has no sourced answer and logs the question for a person.

One entry (`sme-old-flat`) is deliberately kept to show a repealed rule: the old flat EGP 1,000 / 2,500 / 5,000 amounts for small businesses, which ended on 28 February 2025. Ask for it and the card comes back with the ended tag and the date the rule stopped.

## How a question reaches an entry

The app routes a question with a deterministic phrase matcher over the 33 entries, and the entry's own words are what decide: every entry carries the everyday Egyptian and English phrasings a taxpayer actually types («بيتخصم من مرتبي», «باقي ليا فلوس عندهم», «sold my apartment»), alongside the wording of the law. The matcher looks for those phrasings word for word, then for the same words in another order with the taxpayer's words between them, then for single words weighted by how few entries claim them (an English plural tries its stem as well, so «invoices» meets «invoice»). A phrase found in the question is what carries an entry over the line; scattered single words are not enough on their own.

A small language model runs **inside the browser, on the device** as a second opinion for wording the phrasings do not cover. It is no longer the selector: on the 30-question colloquial set it was measured against (below), the phrase matcher reached all 25 answerable questions without it. It never writes an answer and never replaces one the phrasings already found. The chat view carries one control, **المحرك الدلالي**, which pauses the engine and returns to phrase matching alone.

Two rules still hold from the 1.1 build: the engine never downloads on a connection the visitor pays for by the megabyte (cellular, save-data, 2G/3G, or a browser that reports no connection type), where the same control becomes a one-tap download; and the choice to turn it off is remembered.

- **Two models ship, not one (1.8.0).** `multilingual-e5-small` for semantics (below), and `Xenova/whisper-base`, quantised, for turning a voice clip into text on the device: 51.6 MB gzipped in `models/Xenova/whisper-base`, decoded at 16 kHz mono, capped at one minute, and run in the page. Whisper's output is never answered directly: the transcript goes into the same review box the photo path uses, the numbers it heard are shown back, and the question cannot be sent until they are confirmed. The app says in plain words that digits are the weakest part and that typing is the accurate route, because that is what was measured (one of two short Arabic test clips came out wrong) and it is not a claim of accuracy.
- **What it is:** `multilingual-e5-small`, a multilingual sentence-embedding model, quantised to int8 and exported to ONNX (118 MB of weights, stored in the repo gzipped at 81 MB). The browser runs it with ONNX Runtime Web (WASM), inside the page.
- **Licence:** MIT. Weights: <https://huggingface.co/Xenova/multilingual-e5-small> (export of `intfloat/multilingual-e5-small`). Runtime: `@huggingface/transformers` (Apache-2.0) and `onnxruntime-web` (MIT).
- **What it never does:** it never writes an answer, and it never overrules a phrase match. It produces a vector for the question, compares it with the pre-computed vectors it was built with (33 of them, one for every entry), and can only *add* an answer where the phrase matcher found nothing and its own pick is far ahead of the rest. The index is rebuilt with `tools/build-index.mjs` after any entry is added or reworded; it loads the same quantised model the browser loads (`tools/fetch-model.sh` fetches the weights) and writes `ai-index.json`, including the out-of-coverage probes the app compares a question against before it answers. The answer text, the law, the article, the validity date and the link are the fixed published ones, unchanged. If the model is not confident, or if the question looks closer to a list of out-of-coverage topics, the app declines exactly as it did before.
- **What it costs:** about 85 MB of download, once (the model and the tokenizer, gzipped). The files stay compressed on the device, and while the model runs they are decompressed in memory, about 135 MB. The «بياناتي على الجهاز» section, inside the تصدير الأسئلة tab, shows the figure the browser reports through `navigator.storage.estimate()`, so the number is measured, not promised. On the first visit the app fetches the model from its own folder once the first paint is idle, so the page is usable and answerable immediately, decompresses it in the browser, and the service worker keeps it: after that the model loads from the device and works with no connection. A download that fails (offline, a proxy, a device that cannot run it) does not switch the engine off: the next visit and the next `online` event try again, and keyword matching answers in the meantime.
- **Turn it off:** the same control unloads it, returns to keyword matching, and the choice is remembered. Nothing else in the app depends on the model.

### What it measures

`tests/colloquial-set.json` is a fixed set of 30 questions written the way a taxpayer types them: misspellings, no diacritics, everyday words, no entry titles and no keyword phrases, 25 of them on a named entry and 5 outside coverage. Each is written in Arabic and in English, so the file is 60 questions. `tools/eval-routing.mjs` runs it through the shipped app with the real model, and prints one line per question.

| build | Arabic, 25 answerable | English, 25 answerable | out of coverage, 5 |
| --- | --- | --- | --- |
| 1.5.0 (before this work) | 7 on the intended entry | 2 | 4 declined |
| 1.6.0 | **25** | **25** | **5 declined** |
| 1.7.0 (four entries added, same set) | **25** | **25** | **5 declined** |
| 1.7.1 (three refusals, four routing keys, same set) | **25** | **25** | **5 declined** |
| 1.7.2 (English plurals, e-invoice phrasings, one refusal restored, same set) | **25** | **25** | **5 declined** |

Those are the numbers on the set the work was measured against, and a set you tune on flatters you. So a second set, `tests/colloquial-holdout.json` (12 questions, 10 answerable, written after the 1.6.0 work and not used to choose a key or a threshold), was measured against 1.7.0: **6 of 10** on the intended entry in Arabic, **9 of 10** in English, and **2 of 2** declined in both. 1.7.1 then fixed the four Arabic misses that set found: «إخطار بمبلغ» for the assessment notice, «ورقة من الضرايب» for the clearance certificate, «إقرار الشركة للسنة» for the company's return (the simplified-regime card had been winning it), and «مسموح بعد كل الوقت» for the five-year limit. The set measured **10 of 10** in Arabic, **9 of 10** in English and **2 of 2** declined. That is a regression floor, not a generalisation number: the set has been used to choose keys now, so it can no longer show that the routing generalises, and a fresh holdout is the next piece of work. 1.7.2 closed that one English miss: a question word now also tries its plural stem, so «invoices» meets the key «invoice», and the e-invoice entry carries nine more everyday English phrasings ("paper invoices", "issue invoices electronically"). The set now measures **10 of 10** in English too, and it stays a regression floor rather than a generalisation number. Two keys were tried and dropped in the same pass because they made other questions worse: a literal «سنة ٢٠١٨» sent every question naming that year to the limitation card, and a bare «إخطار» answered a notice about a tax card with the objection card. Both are recorded in CHANGELOG.md.

The model itself, measured on the same 60 questions: its top-1 pick is right on 32 of the 50 answerable ones (64%), its scores sit in a 0.11 band across the entries, and an out-of-coverage question scores as high as an in-coverage one. That is why it is a second opinion and not the selector, and why the decision rule only lets it answer when its pick is far ahead and the phrase matcher is silent.

On out-of-coverage questions the curated list stays absolute: foreign tax, rent, penalties, customs, shares in unlisted companies, vehicles, inheritance, crypto and social insurance are declined with a reason rather than answered from a neighbouring entry.

### Getting the weights into a fresh clone

The weights are 118 MB, which is over GitHub's 100 MB per-file limit, so they are not committed. One command fetches them, checks their SHA-256 and writes them where the app expects them:

```bash
bash tools/fetch-model.sh
```

That writes `models/Xenova/multilingual-e5-small/onnx/model_quantized.onnx.gz` (81 MB) and `tokenizer.json.gz` (4 MB), both gzipped deterministically (`gzip -9 -n`) because the app decompresses them in the browser with `DecompressionStream`. Skip this step and the app still works: every answer comes from the keyword scorer, and the engine control reports that the model is unavailable.

## Tests

```bash
npm ci
npm test
```

`tests/app.test.mjs` loads the real `index.html` and `app.js` in a DOM (jsdom) and checks, against the shipped code rather than a copy:

- the knowledge base holds 33 entries resting on 19 different laws, and every entry routes to itself from its own Arabic and English title;
- the questions the audit used to expose bad routing: a VAT-registration question must reach the registration entry and not the 14% rate card, a rate question must still reach the rate card, and an out-of-coverage question (foreign tax, rent, penalties, customs, social insurance, shares, inheritance, a startup exemption, a non-tax question) must be declined instead of answered;
- no question can produce a confidence outside 0..1, and a card only claims a strong match when the entry covers the question's words;
- the amount parser: thousands separators (`,` `٬` space, `1.200.000`), Arabic-Indic digits, «ألف» and «مليون» scaling, the app's own English example;
- the privacy guard: national IDs, Egyptian mobile numbers, e-mails and tax numbers are refused before anything is stored, while an invoice number is not mistaken for a personal number;
- the calculators against the published figures, including the point where the simplified regime stops;
- escaping in text and in attributes, and that a question containing quotes never lands in an attribute of the card;
- a hostile `#q=` link renders as text and never as markup;
- the anonymous counter contains no question text;
- a decision file cannot smuggle a `javascript:` source link;
- the service worker asks the network first for content and caches binaries first.

`node tools/check-links.mjs` re-checks every citation: status 200 is not enough, so it also requires a PDF to start with `%PDF`, end with `%%EOF` and yield text through `pdftotext` (the audit's truncated Law 7/2024 copy passed on status alone).

## What it is not

- **Not a generative model.** Nothing in the app generates legal text. A small local embedding model picks one of the 24 fixed entries, and where it cannot run a keyword scorer does; the words on the card are a summary built on the published text in every case, with the law, the article, the validity date and the link underneath. No API, no cloud model, no prompt ever leaves the device.
- **Not tax advice.** It is not a substitute for the Egyptian Tax Authority or an accountant. The amount due is settled on your return and at your tax office. Every answer card and calculator result also states, on the card itself, that it is indicative: a summary built on the published text, not a binding opinion or an official ruling, with the Authority's position on a case as the binding one.
- **Not affiliated with anyone.** This is an individual's prototype for a public-finance hackathon. It is not an official service, it carries no logo or endorsement of the Egyptian Tax Authority, the Ministry of Finance or any other body, and nothing in it is published on their behalf. `legal.html` says so in Arabic and English, with the publisher, the privacy policy, the terms and the licence.
- **Every citation is a government document.** The source links point at the Egyptian Tax Authority (`eta.gov.eg`), the General Authority for Investment (`gafi.gov.eg`), and, for the consolidated Income Tax Law 91 of 2005 (the version that carries all of Article 49), WIPO Lex (`wipo.int`); all of them returned HTTP 200 on 8 December 2026. A link outside a `gov.eg` domain is never labelled «النص الرسمي»; the button says «افتح المصدر» instead.
- **Not connected.** No accounts, no analytics, no telemetry, no third-party scripts, no fonts or libraries from a CDN. Every file the page asks for, including the model weights, is served from its own folder on the same host.

## Your data, and getting it back

Everything the app keeps stays in this browser's local storage: the questions it could not answer, your notes in the staff desk, and an anonymous counter of which entry answered (per day, so two devices' counters can be added up). Nothing is uploaded and there is no account.

The «بياناتي على الجهاز» (My data on this device) section, in the تصدير الأسئلة tab, shows how much space the app is using, exports everything to one JSON file, restores that file on another device or after clearing the browser, and clears it. Without it, clearing site data lost every refused question. See `legal.html` for what is stored, for how long, and for the rights the Egyptian data protection law (151/2020) gives you.

## Sending a question to a person

A refused question is kept in the Export tab with its time and the reason it was refused. From there the citizen can send it on:

- **Email** — a `mailto:` draft with the question, the timestamp and the reason already written.
- **WhatsApp** — a `wa.me` share with the same text, into whichever chat the citizen picks.

Both are plain links: the phone's own mail app or WhatsApp does the sending. There is no form, no endpoint and no server of ours in the path, and the recipient is the citizen's choice — their accountant, or the tax office they deal with. The queue is also copyable and downloadable as a text file, so it still works with no connection.

## The staff desk, and a reply the app can read back

The same file is the staff member's side of the exchange. In the tab «مكتب الموظف» (Staff desk) a
member of staff opens the citizen's export — the JSON from «بياناتي على الجهاز», or the text file
from the Export tab, or a reply file from an earlier round — and works through the questions:
a status (open, answered, needs a source), a sourced answer picked from the knowledge base itself,
and a note. Nothing is typed from memory: the answer the staff member attaches is one of the 24
entries, with its law, article, validity date and link already on it.

«نزّل ملف الرد» (Download the reply) writes one file with two layers: the readable part a person
reads (question, status, the sourced answer, its law and article, the note, the office name), and a
machine-readable block under the marker `--- muyassir-reply ---`. The citizen opens that same file
from the Export tab with «افتح رد الموظف» (Open a staff reply), and each answer appears in the chat
as a card with its source, the staff note under it, and the questions still unanswered marked as
such. A question carrying a national ID or a tax number is refused at both ends, as everywhere else.

## The staff queue, shared by exchanging the file

From 1.9.0 the review tab keeps a queue, not a single list. Each question carries a stable id
derived from its own text, a state (open, claimed, answered, needs a source, closed), the name of the
staff member who holds it, and a change log of who did what and when.

The staff member types a name and a role once, and that name is what the change log records.
«نزّل الطابور للمشاركة» writes the readable review plus a queue block under the marker
`--- muyassir-queue ---`. «افتح ملف تصدير أو ادمج طابور» merges: a file that carries the queue
marker is merged into this device's queue instead of replacing it, a file that does not is still read
as a citizen export. The merge is order-independent: two people who each claimed a question and then
swap files end up with both claims and both audit lines, the same question from two devices stays
one item, and merging the same file twice adds nothing. A question carrying a national ID or a tax
number is refused on import, as everywhere else.

The honest limit, and it is written in the tab: the queue is shared by exchanging the file, not by a
server. What that does not give you: both people seeing each other's work at the same moment, the
citizen being told a reply arrived, and a verified sign-in rather than a name typed on the device. A
hosted version needs a database, accounts with real authentication, and a per-action record staff
cannot edit. Everything above works with no connection, and no request is made at any point.

## Handing a question to the 16395 line

When the app refuses a question, the handoff tab builds the summary a person hands to the Authority's
16395 line: the refused question, the questions before it that led there, the reason for the refusal
and the app version. «انسخ ملخص التحويل» copies it as text to read down a phone or paste into a
message; «نزّل ملف التحويل (JSON)» writes the same thing as a `muyassir-handoff` v1 object, the shape
a hosted version would post to an endpoint of its own.

Nothing is sent. There is no endpoint, no key and no request in the app, and every payload says so.
A question carrying a national ID or a tax number never enters the payload. What a hosted version
still needs on our side: a receiving endpoint with authentication, a ticket number returned to the
citizen, and a stated retention period.

## Measuring the answers

A tester who wants numbers rather than impressions marks every answer under the chat: right, partly
right, wrong, or «مافهمتش السؤال» when the wording is the problem rather than the answer, and when
the app refused, whether the refusal was right. The clock runs from the question to the mark, so the
time includes the engine's own latency and the reading time. «ابدأ جولة الـ١٢ سؤال» counts a round
through the twelve questions in the tester kit.

Everything stays on the device. «نزّل القياس (JSON)» writes a `muyassir-measure` v1 file with every
run and a summary carrying the median. Nothing is sent anywhere, and the file is the tester's to
send back.

## A summary that adds up

The counter beside the chat is per device and anonymous: how many questions were asked and which
entry answered them, never the question. On its own it cannot tell the Authority what everyone
asks, so 1.3.0 makes it addable instead of centralising it: the counter is kept per day, «صدّر
الملخص» (Export summary) writes `muyassir-aggregate.json` with counts per day per entry and no
question text, and «ادمج ملخص» (Merge a summary) adds another device's file into this one and shows
the merged total with the device's own count under it. Merging the same file twice is refused by its
export stamp, and a day that is not a date is ignored.

The honest limit: a merged figure is only as wide as the number of files someone collected by hand.
A real aggregate for the Authority needs a server that receives these files, which would end the
no-server promise — that is a product decision, not an oversight.

## No outbound requests

Everything the app needs ships with it: HTML, CSS, JS, the manifest, the icons, and (when the model is switched on) the model files — all from the same folder on the same host.

The only external URLs in `index.html` are the citation links inside the source cards (for example the tax authority's own PDF of a law). Those are ordinary links: they open only when a person taps one.

You can check this yourself: open the browser's Network panel, load the app, switch the model on, use every tab, and every request you will see is for a file in this folder. Turn the network off and it keeps working, model included. The email and WhatsApp buttons do not add a request either: they hand a prefilled draft to the phone's own app when the citizen taps one.

## Install it as an app

Deploy the folder to any static host (GitHub Pages works, and the repository root is the site root), then:

- **Android / Chrome:** open the site → menu → *Install app* (or *Add to Home screen*).
- **iPhone / Safari:** open the site → Share → *Add to Home Screen*.

It then opens full screen from its own teal م icon, with no browser chrome.

The service worker (`sw.js`) caches the app shell on first load and caches the model files the first time the engine downloads them, so after that the app opens and runs with no connection: chat, calculators, source log and handoff queue all work offline, and so does semantic matching. Before the model is on the device, the same offline page still answers from the keyword scorer.

> Install and offline caching need the page to be served over `http(s)` — localhost or a real host. Opening `index.html` straight from disk still works as a normal page, but browsers refuse to register a service worker on `file://`, and the model needs `http(s)` too.

## Run it locally

No build, no dependencies, no install step.

```bash
# serve the folder (needed for install + offline + the model)
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` by double-click still works for a quick look at everything except semantic matching.

## Files

```
index.html                        the interface: markup, CSS and the static labels
app.js                            the engine: matcher, answer cards, calculators, export list, local review
manifest.json                     web app manifest (name, icons, standalone display)
sw.js                             service worker: caches the app shell, and the model once used
ai-index.json                     the 24 entry vectors the model uses and 14 out-of-coverage probes (124 KB)
entries.json                      decisions added without touching the code; shape and rules in INTEGRATION.md
legal.html                        about, privacy policy, terms and licence, in Arabic and English
LICENSE                           MIT, for the app's own code
THIRD-PARTY-NOTICES.md            the licence of every bundled library and data file
CHANGELOG.md                      what each version changed
tests/                            node:test suites: the app in a DOM, and the two routing sets
tools/                            fetch-model.sh, build-index.mjs, check-links.mjs, eval-routing.mjs
package.json                      the only dependency is jsdom, for the tests
.github/workflows/test.yml        runs npm test and the link check on every push
transformers.min.js               @huggingface/transformers, the model runtime (Apache-2.0)
ort-wasm-simd-threaded.asyncify.mjs   ONNX Runtime Web loader (MIT)
ort-wasm-simd-threaded.asyncify.wasm.gz   ONNX Runtime Web WASM binary, gzipped (6.6 MB)
models/Xenova/multilingual-e5-small/  the model files, fetched with tools/fetch-model.sh
tools/fetch-model.sh              downloads and verifies the model weights
icon-180.png                      iOS home screen icon
icon-192.png                      PWA icon (192)
icon-512.png                      PWA icon (512)
icon-512-maskable.png             PWA icon, maskable safe zone (512)
README.md                         this file
INTEGRATION.md                    how the app sits inside the Authority's site, the entries.json shape, adding a decision without a rebuild
```

When you change `index.html` or `app.js`, bump the `CACHE` name in `sw.js` (currently `muyassir-shell-v18`) so installed copies pick up the new version.

## Coverage

33 entries resting on 19 different laws: income tax brackets and the personal exemption, the annual return deadline, the payroll declaration (form 4), the simplified regime up to EGP 20m (Law 6 of 2025), the repealed flat amounts, the corporate rate, the VAT rate, the VAT registration threshold, dividends, the 2.5% property disposal tax, investment incentives (Law 72 of 2017), the tax card, the 5% e-invoice incentive, and, added in 1.3.0 from the procedures law, the objection to an assessment (30 days, Arts. 55 and 56), the refund of tax paid in excess (45 days, Art. 53), the five-year limit on assessment (Art. 44), the certificate of no outstanding tax (40 days, Art. 50), and, added in 1.3.1, the Law 5 of 2025 settlement of unregistered taxpayers and old periods, whose registration and dispute-closing windows closed on 12 August 2025, and, added in 1.5.0 from Law 149 of 2026, the deferral of VAT on machinery, equipment and medical devices used in industrial production (Art. 28 bis, with Art. 3) and the VAT credit-balance refund threshold for taxpayers under Law 6 of 2025 (Art. 30 para 1 item 3), and, added in 1.7.0, ending a tax dispute by agreement under Law 79 of 2016 as renewed by Law 152 of 2026 until 31 December 2026, the capital-gains treatment of securities listed on the Egyptian Exchange and the waiver of the tax unpaid on listed-share disposals from 16 June 2023 to 29 July 2026 (Law 151 of 2026, Arts. 2 and 5), the stamp duty on exchange trades at 0.5 per mille on each side (Law 153 of 2026, Art. 83 bis of the stamp duty law), and the 15% incentive for companies listing on the exchange (Law 151 of 2026, Art. 3). The four entries added in 1.3.0 were read off the Authority's own PDF of Law 206 of 2020, page by page, because that PDF carries no text layer.

Known gaps, which the app declines on: foreign tax, rental income in detail, capital gains outside securities listed on the Egyptian Exchange, shares in unlisted companies, crypto, penalties and delay compensation, customs, transfer pricing, social insurance.

## Reading a question from a picture

A photo or a screenshot of a document can be turned into text on the device: Tesseract, its SIMD core and the Arabic traineddata (15.4 MB in total, gzipped, under `ocr/`) are stored in the repository, so the image is never uploaded and no third party is contacted. The download is offered only on wifi or ethernet; on anything else the app states the size and waits for a press.

Arabic letters read well, Arabic-Indic digits do not: on a clean rendered test line the reader returned "00/" for ٨٠٠ and "٠١" for ١٠, and a clean line «حجم أعمالي ٨٠٠ ألف جنيه» came back with mixed scripts ("8٠0"). Recognised Arabic-Indic digits are now converted to 0-9 in the textarea, and the confirmed text goes through exactly the same parser as a typed question, so the amount is picked up. The reader still mixes scripts, so when the raw output contained Arabic digits the app keeps a checkbox that must be ticked before the question can be sent until the user ticks a box confirming they checked the numbers, and the box says what went wrong in our own test. Text without Arabic digits needs no extra step.

## Voice: measured, and left out of the demo

Reading a question out loud was the last item on the list. It was built and measured on the device with quantized whisper (transformers.js, Arabic) and then left out of the app:

| model | size | 6 s of speech | transcript of the same Egyptian Arabic clip |
|---|---|---|---|
| whisper-tiny (q8) | 42 MB | 2-4 s | «احنا عالقومية العربية مختلفة لن المخيط الأطلقية إلى الخليس» |
| whisper-base (q8) | 77 MB | 4-6 s | «نحن معكمية العربية مختلفة من المحيث الأطلسي إلى الثلية في فريق» |

Both are fast enough to demo. An earlier round of measurements put whisper-base above 110 seconds for the same six seconds; that number was wrong, caused by CPU contention on the test machine, not by the browser, and it is corrected here.

Accuracy is what keeps it out: on clean studio Arabic the base model returns «بسم الله رحمن رحيم» for «بسم الله الرحمن الرحيم», and on a 1960s Egyptian radio recording the gist survives while several words are wrong (المحيط came out المحيث, الخليج came out الثلية).

A real recording settles it. A 6.87-second WhatsApp voice note from a phone in a quiet room, asked to say «أنا عندي مشروع صغير حجم أعماله ٨٠٠ ألف جنيه، بدفع ضريبة إزاي؟», went through the same build:

| input | wall time | transcript |
|---|---|---|
| the voice note, 6.87 s | 10 s | « أنا عندي مشروح صغير حد مع أعماله تنمي تلفيقني برد فعضر بزعي» |

The turnover figure did not survive: ٨٠٠ ألف came back as «تنمي». The matcher declined that text, with the simplified-regime entry offered among its suggestions; the same sentence typed correctly matches that entry.

A larger model was tried next, on a real phone. A standalone test page loaded whisper-small (241 MB) in the phone's browser and ran the same kind of question on the device:

| input | wall time | transcript |
|---|---|---|
| 9.9 s of speech, on the phone, whisper-small (q8) | 37.9 s | «أنا عندي مشروح صغية حاجم أعماله تمومي تألبيناي بندفع الضرب الزاق» |

The turnover figure is gone again, and the sentence comes back as different words. The larger model failed the same way on a real phone, so voice is closed rather than pending: no local model small enough to run inside a page, on this hardware, keeps the numbers a tax answer depends on. The test page was removed after the measurement.

Cross-origin isolation was measured too, with a service worker that injects the COOP/COEP headers GitHub Pages cannot send. It does make the page cross-origin isolated and makes SharedArrayBuffer available, but it changed nothing here: the runtime ran one thread on a one-core test machine, and the same model already ran in 4-6 seconds without it. It would also replace this app's own service worker, which owns offline mode and the model cache, so it is not used.

## Caveats

- The 2.5% property-disposal entry is Article 42: the article was published as 43 and corrected by a Gazette supplement on 8 August 2026. The rate and the 60-day payment window are stable.
- The repealed flat-amount entry dates the transitional rule from tax periods starting 1 January 2023, not 2022: the same Gazette supplement of 8 August 2026 corrected that date. Only turnover up to EGP 1m gets the old flat amounts; between EGP 1m and 10m the transitional rule takes 0.5%, 0.75% and 1% of turnover.
- The 2026 amendments are cited as they stand: Law 149 of 2026 (VAT Article 3), Law 150 of 2026 (temporary tax card, Article 27 bis of the procedures law) and Law 151 of 2026 (dividend tax and the property-disposal article).
- The corpus is small on purpose. The demo is the source card and the refusal path, not breadth.
- The retrieval numbers above come from a 26-question set written for this corpus, not from a public benchmark. They measure whether the right entry is picked, nothing more.

# Changelog
## 1.4.0 (9 December 2026)

One sourced entry, on the law that settles unregistered taxpayers, and a survey of the 2026 tax
laws against what the app already answers.

- **New entry: تسوية أوضاع غير المسجلين (قانون 5 لسنة 2025), tagged as ended.** Read off the
  Authority's own PDF of Law 5 of 2025 (which has a text layer, so the pages were read as text and
  then checked against the page images). What it carries:
  - Art. 2: no tax assessment for periods before the law took effect (income tax, VAT, stamp duty,
    the resources development fee), with that date counting as the start of activity, on three
    conditions, the first being a registration application inside the window.
  - Art. 3: filing returns for 2020 onwards, and amended returns, without delay compensation or
    additional tax for the gap, inside a six-month window.
  - Arts. 4-7 named but not opened: the dispute-closing and disposal provisions, which the app
    deliberately does not answer.
  - The deadline, which is the part that matters today: three months from 13 February 2025, extended
    once by the Minister of Finance's Decision 167 of 2025 to 12 August 2025. Both the law (Art. 2,
    second paragraph, item 1, and Art. 6) and the Authority's own statement of 10 May 2025 say so.
  The card is marked `ended` and says plainly that the windows have closed and that no second
  extension is possible, because a card that reads like an open amnesty in December 2026 would be
  worse than no card.
- **Penalty questions stay declined.** The card quotes the law's own wording about delay
  compensation, so the tests now assert that «كام الغرامة على التأخير» and its English twin are
  still refused rather than answered from the new entry.
- **What was checked and not added.** Laws 149 to 153 of 2026 were read against the entries they
  touch: 149/2026 (VAT) is already the source of the 14% rate entry and does not change the
  registration threshold; 150/2026 is already the source of the tax-card entry and its Art. 38(1)
  keeps Law 6 of 2025 intact, which the simplified-regime entry already relies on; 151/2026 is
  already the source of the dividend and property entries; 152/2026 renews the dispute-settlement
  law to 31 December 2026 and 153/2026 taxes securities trades in stamp duty, and both sit in areas
  the app declines on purpose. Nothing was added for them.
- **What was checked and found sound.** Law 6 of 2025 was re-read article by article against the
  entry shipped in 1.3.0: the five turnover rates in Art. 10, the once-only 20% overrun rule, the
  Art. 7 exemptions, Art. 11, Art. 12, Art. 13, the Art. 3 conditions and the Art. 4 exclusions all
  match the card, and Art. 16 puts it in force on 1 March 2025 as the card says.
## 1.3.0 — 9 December 2026

Four more sourced entries, and the two things TAX-02 asks for that the app could only describe:
a staff side, and a question counter that can be added up.

- **The knowledge base grew from 13 entries to 17.** Four new entries, all on Law 206 of 2020, and
  each read off the Authority's own PDF of that law page by page, because the PDF carries no text
  layer and `pdftotext` returns nothing usable from it:
  - **الاعتراض على ربط الضريبة — 30 يومًا** (Arts. 55 and 56): the objection is filed on an
    objection statement, one original and three copies, at the office or through the electronic
    system; it must state every point of disagreement; the committee hears it within 30 days of
    filing, the office answers within 15 days, the committee decides within 60 days; 60 days from
    an attachment to challenge the decision; and an objection not filed in time leaves the
    assessment final.
  - **رد الضريبة المسددة بالزيادة — 45 يومًا** (Art. 53): refund within 45 days of a complete
    request, then delay compensation at the Central Bank's 1 January rate plus 2%; and Art. 32 on
    excess withholding being set against earlier liabilities first.
  - **مدة حق المصلحة في التقدير أو التعديل — 5 سنوات** (Art. 44): five years from the end of the
    filing period, six in evasion cases, with the grounds that interrupt it.
  - **شهادة براءة الذمة — 40 يومًا** (Art. 50): the certificate within 40 days of the request, the
    set-off by force of law, and the rule that public bodies may not pay out before checking it.
  Each entry carries its article, the date the rule took effect, the date it was checked
  (9 December 2026) and the Authority's PDF. The 28 July 2026 amendment (Law 150 of 2026) touched
  Art. 38(1) and added Art. 27 bis; none of the four articles above, and each entry says so.
- **The local review tab is now a staff desk.** A member of staff opens a citizen's export, sets a
  status, attaches a sourced answer picked from the knowledge base, writes a note and their office,
  and downloads a reply file. The citizen opens that file from the Export tab and reads each answer
  in the chat with its law, article and link, plus the note. The reply carries a readable part and a
  machine-readable block, so it reopens with the same statuses and attachments. The tab states what
  cannot work without a server: a shared queue, assignment, who-answered-when, and notifying the
  citizen.
- **The anonymous counter is now mergeable.** It is kept per day as well as in total, «صدّر الملخص»
  writes counts per day per entry with no question text, and «ادمج ملخص» adds another device's file
  and shows the merged total with the device's own count under it. A file merged twice is refused by
  its export stamp; a key that is not a date is ignored. The trade-off is written where the buttons
  are: a merged figure is only as wide as the files someone collected.
- **Voice input was not added.** The repository already holds the measurements that closed it
  (whisper-tiny and whisper-base, then whisper-small on a phone): every model lost the numbers a tax
  answer depends on — ٨٠٠ ألف came back as «تنمي», then «تمومي». A local model that cannot carry the
  figure is worse than typing, and a cloud one breaks the promise that nothing leaves the device, so
  the gap stays open and documented rather than papered over.

Tests: 33, up from 29. New: the four entries carry a law, an article, an https source and a
verification date and answer their own question; a staff reply reopens with its attachments, renders
as a card with its article and link in the chat, and is refused when it is not a reply or when a
question carries a national ID; the summary carries no question text, merges two devices' counts,
refuses the same file twice, and ignores a key that is not a date. The knowledge-base count test now
reads 17 entries on 9 laws.

## 1.2.4 — 9 December 2026

Three changes for the TAX-02 submission, no change to matching or to any answer text.

- **Every answer now says what it is.** TAX-02 asks the app to state that its output is
  indicative and not a binding opinion. The nearest sentence was «مش بديل عن المصلحة ولا عن
  محاسبك» / "not a substitute for the Authority or an accountant", which says what the app is
  not, not what its output is. The answer card, and the four calculator results, now carry:
  «إجابة استرشادية: ملخص مبني على النص المنشور، مش رأي ملزم ولا قرار رسمي. الرأي الملزم في
  حالتك هو رأي مصلحة الضرائب المصرية.» / "Indicative answer: a summary built on the published
  text, not a binding opinion or an official ruling. The binding position on your case is the
  Egyptian Tax Authority's." It sits directly under the answer text, above the source card.
- **A question can be read from a plain text file.** The chat had an image picker only. The new
  control «من ملف نصي» / "From a text file" reads a `.txt` file with `FileReader`, in the page,
  and puts the text in the same review box the image path uses, so the reader sees and can edit
  exactly what will be asked. The file itself is never uploaded: no request, no server. The text
  is capped at the same 600 characters a typed question gets, and the note says so when it is cut.
  A text file carries no reading error, so the digit confirmation the image path needs does not
  apply. A file that carries a national ID is refused by the same guard as a typed question.
- **`INTEGRATION.md`** — the note the proposal lists as documented and which had no document: how
  the app sits inside the Authority's site, the shape of `entries.json`, and how a decision is
  added without a rebuild.

The chat view's image label was Arabic in both languages; it is now translated, and says which
of the two inputs the text came from.

New tests: the indicative sentence is on the card in both languages and is read before the source
card; the text-file path shows the text back, asks it, uses no network API, caps the length, and
refuses a file carrying a national ID.

## 1.2.3 — 9 December 2026

One wording fix, no behaviour change. The engine card's not-yet-loaded state still said
«ونص الإجابة وسندها وتاريخ سريانها منقولين من النص المنشور في الحالتين» / "the answer
text, its source and its validity date are copied from the published text either way".
That state is what a visitor sees before the model is ready, or for good on a metered
connection, so it was the copy claim most likely to be read. Both languages now say
«ونص الإجابة ملخص مبني على النص المنشور في الحالتين» / "the answer is a summary built on
the published text either way". The badge test now covers this string too.

## 1.2.2 — 9 December 2026

Four wording fixes, no behaviour change. 1.2.1 corrected the badge on the answer card;
three other places still described the answer text as a copy of the published text, two
of them on the same screen as the corrected badge.

- The match line under an answer the model picked said «الإجابة منقولة من النص المنشور زي
  ما هي» ("The answer text itself is copied from the published text"). It now says
  «الإجابة ملخص مبني على النص المنشور، والموديل اختار المدخل» / "The answer is a summary
  built on the published text; the model chose the entry."
- The engine card's ready state ended with «نص الإجابة وسندها وتاريخ سريانها لسه منقولين
  من النص المنشور زي ما هم». It now ends with «والإجابة ملخص مبني على النص المنشور».
- The header badge counted «مدخل منقول من نص منشور» / "entries copied from a published
  text"; it now reads «مدخل مبني على نص منشور» / "entries built on published texts".
- The README sentence saying the words on the card are copied is corrected to match.

The 1.2.1 test now covers the match line and the header badge as well, in both languages.

## 1.2.1 — 9 December 2026

One wording fix, no behaviour change. The badge on every answer read «منقول من نص منشور»
("Text copied from a published source") and its tooltip said the wording was copied word
for word from the legal text. The card actually renders the entry's own plain-language
Arabic or English summary, with the law, the article, the validity date, the last-checked
date and the source link. The badge now reads «ملخص على نص منشور» / "Summary of a
published text", and the tooltip says the answer is a summary built on the published text
in the source card, not a copy of it. A test now fails if either language claims a
verbatim copy again.


## 1.2.0 — 9 December 2026

The semantic engine becomes the path the app uses by default, instead of a control a
visitor has to find. The keyword scorer does not go away: it becomes the verifier under
the engine and the fallback when the engine is not on the device yet or cannot run.

### The engine is the default

- On the first visit the app now fetches the model by itself, once the first paint is
  idle, on any connection the visitor does not pay for by the megabyte. Until 1.1 it
  started only when the browser reported `type` as `wifi` or `ethernet`, which is a value
  desktop Chrome and Edge usually do not report at all, so on an ordinary laptop the
  engine never started on its own.
- Cellular, save-data, 2G/3G and a browser that reports no connection type still get a
  one-tap download instead of 85 MB of somebody's data. The control in the chat view is
  now the pause switch, not the on switch: «وقّف المحرك (يرجع للمطابقة بالكلمات)».
- A failed download no longer switches the engine off for good. 1.1 wrote the "off"
  preference on any error, so one offline first visit or one blocked request meant the
  engine never came back; the preference now stays unset, the next visit and the next
  `online` event try again, and keyword matching answers in the meantime.
- The interface says what is true: «المحرك الدلالي (المسار الأساسي)» in Arabic and
  «Semantic engine (the default path)» in English, and the copy names the keyword scorer
  as the verifier and the fallback rather than the default.

### Arbitration

The decision the engine is allowed to make now lives in one function, `aiDecide`, so it
can be tested without a model running:

- the curated out-of-coverage list stays absolute, and a question nearer the
  out-of-coverage probes than any entry is still declined;
- a keyword answer the card would itself label «weak match — check it» may now be
  replaced by a confident model pick. In 1.1 any keyword answer was final;
- a keyword answer is never downgraded to a question, however weak: asking the reader to
  choose between two entries is worse than the weak answer the app already flags;
- a strong keyword answer (coverage ≥ 0.6, confidence ≥ 0.85) is never swapped, because
  on the routing sets it was the more accurate of the two.

Measured on the 8 December build, the model's scores for in-coverage questions sit
between 0.80 and 0.87, and its ranking prefers the salary entry over the simplified-SME
entry on small-business questions. That is why the engine still does not hold sole
authority: it decides coverage, it answers what the keyword scorer cannot reach, it
resolves genuine ties, and it can veto an answer as out of coverage, while the keyword
scorer keeps the precision it measured.

### Tests

`npm test` runs 24 tests, four of them new: the auto-start rule (desktop unknown
connection starts, cellular does not, an explicit off is kept, nothing starts offline),
the arbitration cases above, the error path that must not disable the engine, and the
wording that must not call the engine optional.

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

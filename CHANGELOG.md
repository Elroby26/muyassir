# Changelog
## 1.9.3 - 20 December 2026

A bug in the file the app writes and cannot read back. No entry added, no answer text changed.

- **The reply file opens again.** 1.9.0 made «نزّل الطابور للمشاركة» append the queue block after the
  reply text, and the reply reader parsed everything after its own marker, so the trailing
  `--- muyassir-queue ---` block broke the parse: the citizen got «الملف مش ملف رد من مُيَسِّر» on a
  file the app had just written. The reader now cuts at the queue marker before parsing and trims,
  and the same file still merges as a queue.
- **A test that fails without the fix.** It builds a real reply file with both blocks, opens it as a
  reply (the question and the staff note render), then merges the same file as a queue. Reverting
  the fix makes it fail.
- **Tests: 53 pass.** What is not covered by a test: the file picker itself, which needs a real
  browser; the deployed build was opened and the flow was checked by hand.

## 1.9.2 - 18 December 2026

Measurement, so a tester's round produces numbers that can be quoted without spin. No entry added,
no answer text changed, no figure moved.

- **Mark the answer you just got.** Under the chat, three or four buttons appear after every answer:
  right, partly right, wrong, and «مافهمتش السؤال» kept apart from a wrong answer because a wording
  problem is not a wrong answer. When the app refused, the strip asks whether the refusal was right
  or wrong instead.
- **The time is measured, not estimated.** The clock starts when the question is sent and stops when
  the tester marks the answer, so the number includes the engine's own latency and the reading time,
  and it is labelled as such.
- **A round of twelve.** «ابدأ جولة الـ١٢ سؤال» starts a counter that shows «٤ من ١٢» as the tester
  works through the twelve questions in the tester kit.
- **On the device, and a plain file out.** Nothing is sent. «نزّل القياس (JSON)» writes a
  `muyassir-measure` v1 file: every run with its question, verdict, which entry answered or that the
  app refused, and the time in milliseconds, plus a summary with the median.
- **Tests: 52 pass.** One new: marking records the verdict, the refusal verdict is counted apart,
  the median time is above zero, and marking with nothing pending does nothing. What is not covered
  by a test: the strip itself rendering in a real browser after an answer, and the download.

## 1.9.1 - 18 December 2026

The 16395 handoff, as a payload and a summary the person sends. No entry added, no answer text
changed, no figure moved.

- **A summary built for whoever answers the line.** The handoff tab now has a picker over the
  refused questions, «انسخ ملخص التحويل» for a short plain-text summary (the refused question, the
  questions before it, the reason, the app version), and «نزّل ملف التحويل (JSON)» for the object a
  hosted version would post. Both are produced by one builder, so an endpoint that accepts one
  accepts the other.
- **Format `muyassir-handoff` v1**, documented in INTEGRATION.md section 8, with `channel`
  (`16395` or `authority-site`), the conversation summary, the per-item context, and
  `guarantees.requestSent: false`.
- **It is a stub and says so, in the app and in the docs.** Nothing is sent: no endpoint, no key, no
  request. A question carrying a national ID or a tax number is dropped from the context, and a
  refused question that itself carries one produces no payload at all.
- **INTEGRATION.md brought up to date** for the queue (section 7) and the handoff (section 8), with
  what a hosted version would need on our side: a receiving endpoint with authentication, a ticket
  number returned to the citizen, and a stated retention period.
- **Tests: 51 pass.** Two new: the payload carries the questions before the refusal, drops a
  context question with a national ID, refuses a question carrying a tax number, and the copied
  summary contains no national ID; and every label the language pass sets has a string in both
  languages, after the two 16395 buttons briefly shipped with no string and rendered as blank
  pills. What is not covered by a test: the clipboard write and the file download themselves,
  which need a real browser.

## 1.9.0 - 18 December 2026

The review tab becomes a mergeable queue. No entry added, no answer text changed, no figure moved.

- **A question is now an item with a state.** Each one gets a stable id from its own text, a state
  (open, claimed, answered, needs a source, closed), the name of the staff member holding it, and a
  change log of who did what and when. The tally line counts each state.
- **Claim and close.** A staff member types a name and a role once on the device; that name is what
  the log records. The claim and close buttons write the state and the log line, and the item shows
  the last three log lines.
- **Two copies merge instead of overwriting.** «نزّل الطابور للمشاركة» adds a queue block under
  `--- muyassir-queue ---`, and «افتح ملف تصدير أو ادمج طابور» merges a queue file into the queue
  this device holds. The merge dedupes by id, unions the change logs without duplicates, lets the
  later copy decide the visible state, and sorts and writes a fixed key order so both devices end up
  with the same file. A citizen export with no queue block is still read as an export.
- **The limit is stated in the tab, in plain words.** The queue is shared by exchanging the file, not
  by a server; both people seeing each other's work live, telling the citizen a reply arrived, and a
  verified sign-in still need a host, with a database, real accounts and an audit record staff cannot
  edit. The README's "file round trip, not a queue" paragraph was replaced to match.
- **Tests: 49 pass.** Three of them are new: the merge is order-independent and keeps both audit
  lines, a question carrying a national ID never enters the queue, claiming records the name, and
  the review screen renders the claim button, the assignee and the tally. What is not covered by a
  test: the file download and the file picker themselves, which need a real browser.

## 1.8.2 - 18 December 2026

The five phrasings 1.8.1 left open, closed to two. No entry added, no answer text changed.

- **The percentage guard knows the cap.** It used to refuse any question that mentioned a
  percentage when the entry it matched was not a rate entry, so «مقابل التأخير ممكن يوصل لكام في
  المية؟» was declined even though the cap entry is exactly about a percentage. The cap entry and
  the solidarity-contribution entry are now inside the guard's allowed set.
- **State-owned profits have their own intent.** «شركة مملوكة للدولة بتورد نسبة من أرباحها
  للخزانة؟» and «نسبة أيلولة أرباح شركات الدولة كام؟» were answered by the corporate-rate entry,
  which wins on «شركة» and «أرباح». A state-companies intent now redirects those questions to the
  entry that covers them, the same way the registration intent already redirects.
- **The clarify card speaks the citizen's words.** When the app has to ask which one you mean, the
  options are now short purpose lines instead of entry titles: for the cards it names the permanent
  five-year card for a business with its documents and the temporary eight-month card for one still
  being set up; for refunds it names the income-tax refund and the VAT credit balance separately.
  It stays at two options, never five.
- **Sweep: 68 of 70.** The two that remain are the two above that are genuinely ambiguous and now
  ask a clearer question, which is the right answer for them rather than a routing fix.

## 1.8.1 - 18 December 2026

Routing only. No entry added, no answer text changed, no figure moved.

A sweep of 70 natural phrasings (two per entry, colloquial and MSA, plus the four that failed in
the tester-kit dry run) went from 60 routing correctly to 65. The keys that were added are the words
people actually type: «الشركة بتوزع أرباح», «استرداد الضريبة الزيادة», «مملوكة للدولة», «بتورد»,
«أقدم طلب النظام المبسط على أي نموذج», «الدفاتر المطلوبة», «البطاقة الضريبية المؤقتة مدتها كام»,
«فيه تمويل للمشروعات», «ضريبة القيمة المضافة كام».

One refusal was narrowed again: the out-of-coverage pattern for penalties used to catch «مقابل
التأخير» even though the cap entry answers it, so the pattern now leaves delay compensation to its
own entry and keeps refusing fines and offences it does not cover.

Five phrasings still do not route, and they are listed rather than hidden:
- «مشروعي صغير، استرداد الضريبة الزيادة بياخد قد إيه؟» asks which one you mean, because a refund
  question for a small business reads to the matcher as both the income-tax refund and the VAT
  credit balance.
- «شركة مملوكة للدولة بتورد نسبة من أرباحها للخزانة؟» and «نسبة أيلولة أرباح شركات الدولة كام؟»
  still land on the corporate-rate entry.
- «أنا لسه بأسس مصنع ومش معايا سند حيازة، أعمل بطاقة ضريبية إزاي؟» asks which card you mean.
- «مقابل التأخير ممكن يوصل لكام في المية؟» is refused by the guard that declines a percentage
  question when the entry it matched is not a rate entry; the cap entry is about a percentage, so
  the guard needs to know that.

## 1.8.0 - 18 December 2026

The five gaps the review of 18 December found, on Ahmed's «اعمل الحاجة دى ولازم حل». No existing
answer text changed and no figure moved; the entries are the same, plus nine.

- **Voice input, on the device.** A question can now arrive as an audio clip. The clip is decoded in
  the browser to 16 kHz mono and transcribed by `Xenova/whisper-base`, quantised, stored in
  `models/Xenova/whisper-base` gzipped exactly like the semantic model (51.6 MB). Nothing is
  uploaded and no service is contacted. The transcript lands in the same review box the photo path
  uses, and if it carries numbers the question cannot be sent until they are confirmed. **This is
  not a claim of accuracy:** measured on two short Arabic recordings, one word came out right
  («أهلا») and one wrong («تشرفنا» -> «دعي شار راثنا»), and no Egyptian sentence-length recording was
  available to measure. The interface says so in plain words, and typing stays the accurate route.
- **Nine entries: the rest of the track's own source list.** Law 148 of 2026 (departure fee and
  cement fee), Law 154 of 2026 (transfer of state-owned companies' profits), Law 155 of 2026 (the
  solidarity contribution collected by the Authority and made deductible), Law 7 of 2025 (the 100%
  cap on delay compensation and the settlement of offences), MoF Decision 420 of 2025 (the
  simplified regime's forms and minimum records), and the four Tax Authority announcements: the
  eight-month temporary tax card, the white list and excellence card, the financing facility for
  simplified-regime businesses, and the electronic set-off. 24 -> 33 entries, 12 -> 19 laws. Law
  152 of 2026 and Law 153 of 2026 were already here from 1.7.0.
- **Documents, steps and who it applies to, on every entry.** A block drawn only from the cited text
  or the Authority's own statement; where a source names no document list, the block says so and
  routes to the tax office instead of inventing one.
- **Simplified MSA is the default answer language.** Every entry has an MSA body beside the
  colloquial one, with the same figures and the same articles, and the main interface strings have
  MSA versions. «عامية» in the header switches back to the colloquial bodies. The switch moves no
  number, article or date.
- **One refusal narrowed.** The out-of-coverage pattern for penalties and delay compensation used to
  swallow the new Law 7 of 2025 entry; it now steps aside when the question names the cap or the
  settlement, and keeps refusing everything else about penalties.

## 1.7.2 - 10 December 2026

The last English holdout miss, a plural that never matched its key, and a refusal that had stopped
holding. No entry was added, no answer text changed, the model was not touched.

- **English plurals reach their keys.** Question words were compared against keywords as written, so
  «invoices» never met the key «invoice»: a doctor asking about paper invoices got a "which did you
  mean" card instead of the e-invoice entry. A word of the question now also tries its plural stem
  (`invoices` -> `invoice`, `shares` -> `share`), which closes the one English miss 1.7.1 recorded.
- **The e-invoice entry carries the way the question is actually put.** Nine everyday English
  phrasings ("paper invoices", "paper invoice", "issue invoices electronically", "invoices
  electronically", "issue an electronic invoice", "electronic invoices", "e-invoicing", "invoice on
  paper", "electronic receipts") and eight Egyptian ones («فواتير ورقية», «فاتورة ورقية», «فواتير
  إلكترونية», «أصدر فواتير إلكترونية», «بطلع فواتير ورقية», «الفاتورة الإلكترونية بتغير الضريبة»,
  «الفواتير الإلكترونية بتقلل الضريبة»).
- **A refusal that had stopped holding.** "I sold shares in a company not listed on the exchange"
  was answered by the listed-shares entry, because the gap pattern only knew «غير مقيد» and
  "unlisted". "not listed", "not on the exchange", "off the exchange", "over the counter",
  "unquoted", "closely held", «مش متداولة» and «غير متداولة» now refuse, which is what that entry's
  own note says must happen.
- **The index was rebuilt** after the key changes, and two tests now guard both fixes.

Measured after the change with the real model, on the same files: the 30-question set stays 25 of 25
in Arabic and 25 of 25 in English with 5 of 5 declines, and the 12-question set measures 10 of 10 in
Arabic and 10 of 10 in English with 2 of 2 declines. Both sets have now been used to choose keys, so
they are regression floors; a fresh set is still what would show the routing generalises. `npm test`
is 44 of 44, two of them new for the plural and the unlisted-share refusal.

Version 1.7.2, service worker cache v18.

## 1.7.1 - 10 December 2026

Three questions the VAT rate card was answering with 14%, one misrouted holdout question, and four
routing keys. No entry was added, the model was not touched, the calculators are unchanged, and the
answer texts, laws, articles and validity dates are the ones 1.7.0 shipped.

- **Three refusals where the rate card was answering the wrong question.** The VAT entry returned
  its 14% card at confidence 1 for «بصدّر للخارج، ضريبة القيمة المضافة بتتحسب إزاي؟», «ضريبة الخصم
  والإضافة على الخدمات كام؟» and «إيه السلع المعفاة من ضريبة القيمة المضافة؟». The card does say
  that exports are zero-rated subject to the executive regulations, in one line, but it carries
  nothing about how that figure is worked out; withholding on services is a different tax at
  different rates; exemptions are a list in the schedule annexed to the law. All three are declined
  now, in both languages, with the reason stated. The refusals are as narrow as they can be: a
  question that asks what the rate is, or whether exports are exempt, still reaches the rate card.
- **The company's own return was being answered by the simplified-regime card.** A company
  accountant asking for the last day to file the company's return for last year got Law 6 of 2025,
  because «شركة صغيرة» outweighed everything the annual-return entry owned. The annual-return entry
  now carries the company's return as a phrasing of its own («إقرار الشركة», «إقرار الشركات»,
  «تقديم إقرار الشركة», «إقرار السنة المالية», «إقرار الشركة للسنة», «إقرار الشركات السنوي») and
  wins that question at 3.46 against 1.96, where before it lost at 1.08 against 1.96.
- **Two keys tried and dropped, because a wrong answer is worse than a refusal.** A literal
  «سنة ٢٠١٨» key on the assessment-limit entry fixed its holdout question and then answered
  «إقرار سنة ٢٠١٨», «مرتبي سنة ٢٠١٨» and «فاتورة سنة ٢٠١٨» with the five-year limitation card; it was
  replaced by «مسموح بعد كل الوقت», which is what that question is actually asking. A bare «إخطار»
  key on the objection entry answered a notice about a tax card with the 30-day objection card; the
  key is bound to the assessment instead («إخطار بمبلغ», «إخطار بتعديل», «إخطار بتقدير», «إخطار بربط
  الضريبة»). A third variant, «كلمتني على سنة», was dropped for pulling an objection question to the
  limitation card.
- **The clearance certificate in everyday words.** «ورقة من الضرايب» and «ورقة من مصلحة الضرائب»
  were added to the no-dues entry, which had been answering that question with a "which did you
  mean" card instead of the certificate.
- **Article 149 of the income tax law was added by Law 30 of 2023, not substituted by it.** The
  e-invoice entry's source line said «كما استُبدلت», which is the wrong verb for that article; it
  now reads «أُضيفت بالقانون 30 لسنة 2023». The owner approved the wording before the change.
- **Measured with the real weights, after the rebuild.** `ai-index.json` was rebuilt from the
  changed keys with the shipped quantised model (24 vectors, 14 probes, source hash recorded). The
  30-question set is unchanged: 25 of 25 answerable in Arabic, 25 of 25 in English, 5 of 5 declined.
  The holdout set went from 6 of 10 to **10 of 10** on the intended entry in Arabic with 2 of 2
  declined; English stays at **9 of 10**, and that one miss is a "which did you mean" card on a
  doctor asking about e-invoices, not a wrong answer. Because the holdout set was used to fix what
  it found, its number is a regression floor now rather than a generalisation number, and
  `tests/routing.test.mjs` and the README both say so; a fresh holdout is the next piece of work.
  `npm test` is 42 of 42.
- **The README's own numbers were corrected first**, in a separate commit (ef44131) that came out of
  the audit: it still described the 1.6.0 base, listed the wrong files, and understated the holdout
  misses by saying all four stayed silent.

Version 1.7.1, service worker cache v17.

## 1.7.0 — 10 December 2026

The three scope items the owner approved on 10 December, in four entries, read off the primary texts.

- **Ending a tax dispute (Law 152 of 2026, renewing Law 79 of 2016).** The window is open until
  31 December 2026: the committees continue with requests not yet decided and take new ones until
  that date. The card carries the procedure from Law 79 of 2016 — the form and its contents, the
  week to refer the request, the 30 days to assess whether it is serious, the three-month suspension
  of the case and its automatic renewal, the recommendation and the five days to accept it — and
  says plainly that the text does not promise an automatic waiver of penalties.
- **Listed shares (Law 151 of 2026, Arts. 2 and 5).** Capital gains on securities listed on the
  Egyptian Exchange are exempt (Art. 50 item 7 as added), losses are neither deductible nor carried
  forward (Art. 31 item 7), a disposal that results in the shares being struck off the exchange
  falls outside the exemption, and the tax unpaid on listed-share disposals between 16 June 2023 and
  29 July 2026 is waived (Art. 5).
- **Stamp duty on exchange trades (Law 153 of 2026).** Art. 83 bis of the stamp duty law: 0.5 per
  mille on the buyer and 0.5 on the seller, 0.25 each where the trade is bought and sold the same
  day, market makers excluded, withheld and remitted within five days of the start of the following
  month, and Art. 5 of Law 199 of 2020 repealed.
- **The 15% listing incentive (Law 151 of 2026, Art. 3).** Fifteen per cent off the income tax in
  the return for three years from listing, for a company listing on the exchange on a prospectus
  approved by the Financial Regulatory Authority, with a market value of at least EGP 50bn at
  listing and at least 20% of the shares offered or EGP 10bn worth, once in the company's life, not
  stackable with other tax incentives, and extendable by a decision of the Minister of Finance.
- **The refusal list narrowed, not weakened.** Two curated patterns used to decline every share
  question. They now decline only what the two share entries do not cover: shares or stakes in an
  unlisted company, and capital gains outside listed securities. Crypto gained a refusal of its own,
  because the listed-share entry sat close enough to it to produce a "which did you mean" card
  instead of a clean decline. A test asserts the surviving refusals in both languages.
- The base is now **24 entries on 12 different laws** (Law 79 of 2016 and Law 153 of 2026 are new to
  it). `ai-index.json` was rebuilt with the real weights, the routing sets still measure 25 of 25 in
  Arabic, 25 of 25 in English and 5 of 5 declined, the holdout floor is unchanged at 6 of 10 and 9 of
  10, and `npm test` is 42 of 42.
- The cards were read off the Authority's own PDFs of Laws 151, 152 and 153 of 2026 (Gazette issue
  30 مكرر أ of 28 July 2026), the procedure in the dispute entry off the Authority's PDF of Law 79 of
  2016 as amended by Laws 15 and 174 of 2018, and the renewal date off the Authority's statement of
  24 June 2026. The page images were read as well as the text layer, because the text layer of the
  short renewal law mangles the list of renewing laws.

Version 1.7.0, service worker cache v16.

## 1.6.0 — 10 December 2026

Routing that works on the way a taxpayer actually writes, measured instead of claimed.

- **The everyday phrasing layer.** Each of the 20 entries now carries the Egyptian and English
  phrasings people really type («بيتخصم من مرتبي», «باقي ليا فلوس عندهم», «sold my apartment»)
  alongside the wording of the law. They live in one table, `EVERYDAY_KEYS`, kept apart from the
  entries so the two vocabularies can be reviewed separately, and they name only the subject of
  their own entry.
- **The matcher reads them three ways.** A phrase found word for word in the question; the same
  words in another order or with the taxpayer's words between them; and single words weighted by
  how few entries claim them. Phrase evidence counts for 10% more than the score alone, so an entry
  that holds the question's own phrase beats one that merely contains several of its words.
- **Two tokenisation faults fixed.** The stop list was compared against unnormalised words, so
  «على» never matched the token «علي» and a preposition could anchor a match; and the colloquial map
  was consulted before the definite article came off, so «المرتب» and «مرتبي» landed on different
  tokens. Both were costing real questions.
- **Both titles are used, not only the language on screen.** A bilingual reader types an English
  title in the Arabic view, and that title is the strongest signal there is.
- **Out-of-coverage detection widened, never weakened.** Selling or buying shares is recognised in
  either word order (it used to be answered by the dividend or property card once the everyday keys
  were in), vehicles are declined instead of offered two tax entries that are not about them, and
  English "rent" is caught as well as «إيجار». Every curated entry stays absolute.
- **The model is a second opinion, not the selector.** Measured on 60 questions its top-1 pick is
  right 60% of the time, its scores sit in a 0.05 band across the 20 entries, and an
  out-of-coverage question scores as high as an in-coverage one. It can now only add an answer where
  no entry matched the question's words, and never replaces a phrase match. The interface and the
  README say so.
- **The measurement is in the repo.** `tests/colloquial-set.json` (30 questions, 60 with English,
  5 outside coverage) is the permanent regression suite; `tools/eval-routing.mjs` runs it through
  the shipped app with the real weights and prints every question. On that set the app went from
  **7 of 25 to 25 of 25** in Arabic and from **2 of 25 to 25 of 25** in English, with **5 of 5**
  out-of-coverage questions declined. `tests/colloquial-holdout.json` is a second set written
  afterwards and never used for tuning: **6 of 10** in Arabic and **9 of 10** in English on the
  intended entry, recorded as a floor in the tests. That gap is the honest state of it.
- `ai-index.json` records a hash of the text it embedded, and a test fails if an entry or a key
  changes without a rebuild.

Version 1.6.0, service worker cache v15.

## 1.5.0 — 9 December 2026

Two entries from the July 2026 VAT amendments, and the semantic index rebuilt over all of them.

- **Deferring VAT on machinery and medical devices (Law 149 of 2026, Art. 28 bis, with Art. 3).**
  Payment of the VAT on machinery, equipment and medical devices imported or bought in the local
  market by factories and production units for industrial production is suspended for one year from
  customs release or from the purchase, extendable for justified reasons to three years in total. If
  the Authority establishes that they were used in industrial production in that period they are
  exempt, and the producer may then not dispose of them for other purposes within the five years
  after the exemption before notifying the Authority and paying the tax due. If the period passes
  without industrial use, the tax and the additional tax fall due from the release or purchase date
  until payment.
- **VAT credit balance refund for small businesses (Law 149 of 2026, Art. 30 para 1 item 3).** The
  general rule is a credit balance outstanding for more than four consecutive tax periods; for
  taxpayers under Law 6 of 2025 the balance may be claimed once more than three months have passed.
- **Semantic index rebuilt.** `ai-index.json` now carries a vector for every one of the 20 entries,
  plus the 14 out-of-coverage probes, built with the same model files the browser loads
  (`tools/build-index.mjs`). Before this, five entries had no vector and were keyword-only.
- Both entries carry the law, the article, the in-force date (29 July 2026, the day after
  publication in the Official Gazette of 28 July 2026) and the official PDF.

Version 1.5.0, service worker cache v14.
## 1.4.2 — 9 December 2026

Puts two things back on the settlement card that the restore left out.

- **What the closed window offered for pre-2020 disputes.** Article 4 let a taxpayer who had an
  estimated assessment close the dispute against 30% of the tax due on the return filed, or the tax
  due under the last previous agreement plus 40% where no return was filed, the return showed no tax
  due, or it ended in tax losses. Article 5 let one who had been inspected close it against a waiver
  of 100% of the delay compensation, additional tax and additional amounts, provided the principal
  was paid in full within three months. Both are written on the card as what the window offered and
  as no longer available, and both depend on the Article 6 application, which closed on 12 August
  2025.
- **What is still open.** Joining the simplified regime under Law 6 of 2025 has no deadline, and the
  reduced rates run from the date of joining; the wipe of periods before joining was conditional on
  registering by 12 August 2025, so it is not available now.

Dates, the closing date and the ended tag are unchanged. Service worker cache moved to v13.

## 1.4.1 — 9 December 2026

Restores the Law 5 of 2025 settlement card that 1.3.1 replaced.

1.3.1 shipped its own version of that card, and that version put the law in force on 1 March 2025.
The law says otherwise: Article 11 puts it in force the day after publication, and it was published
in the Official Gazette, issue 6 مكرر (و), on 12 February 2025, so it took effect on 13 February
2025. The three-month windows therefore started on 13 February 2025, not 1 March, and the single
extension under MoF Decision 167 of 2025 ran from 13 May 2025 to 12 August 2025.

This release puts back the 1.4.0 entry verbatim: id settle-unregistered, in force from 13 February
2025, the closing date of 12 August 2025, the extension decision, the Authority's announcement of
12 August 2025 as the last day, the 9 December 2026 check date, and the ended tag on the source
block. No other entry changed, and the Laws 149, 150 and 151 of 2026 citations that 1.3.1 carried
are kept.

Service worker cache moved to v12 so a returning visitor gets the corrected card rather than the
1.3.1 copy.

## 1.3.1 — 9 December 2026

One more sourced entry, on the settlement law, and the honest ending of its deadlines.

- **قانون 5 لسنة 2025: تسوية أوضاع غير المسجلين والفترات القديمة — المهل انتهت في 12 أغسطس 2025.**
  Article 2 stopped tax accounting for periods before the law for an unregistered taxpayer who
  registers within three months (extendable once by the Minister), on condition that no action was
  already taken against them and the documents go in through the Authority's systems. Article 3
  opened filing for any period from 2020, and amended returns for an error or omission, with no
  delay compensation on the difference and no penalties where the returns went in within six months
  of the law coming into force. Articles 4 and 5 allowed disputes over periods ending before
  1 January 2020 to be closed against 30% of the tax on the filed return, or the last agreement plus
  40%, or the principal with 100% of the delay compensation waived, on an application filed within
  three months under Article 6.
  MoF Decision 167 of 2025 extended the Article 2 and Article 6 periods by three months, from
  13 May 2025 to 12 August 2025, and the Authority announced 12 August 2025 as the last day. No
  later extension is published on the Authority's site (checked 9 December 2026), so the card says
  in its first line that the windows have closed rather than reading as a live offer. What is still
  open is joining the simplified regime under Law 6 of 2025, which has no deadline; the wipe of
  periods before joining was conditional on registering by 12 August 2025.
  The source block carries the law, the articles, the decision that moved the deadline, the
  Authority's own announcement and the verification date. The entry is tagged live because the law
  is in force; the closing date lives in the card text, where a reader cannot miss it.
- **18 entries, 10 laws.** The settlement entry is the first in the base to rest on Law 5 of 2025.
- **Reachability.** «تسجيل» and «مسجل» fire the app's registration intent, which only lets the VAT
  registration and tax card entries through, so the new entry was added to that intent's allow
  list. Without it the card was unreachable from the wording people actually use, and the test that
  asks four real phrasings would have failed.
- **Rejected, and why.** The delay-compensation cap in Article 45 bis of Law 7 of 2025 stays out:
  the app deliberately declines every penalty and delay question and the tests assert that, so the
  entry would contradict the app's own behaviour. Nothing was written from memory; the settlement
  entry comes from the Authority's PDF of Law 5 of 2025, which has a text layer, read in full.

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

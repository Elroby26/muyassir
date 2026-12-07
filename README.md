# مُيَسِّر (Muyassir) — sourced tax answers, with the source attached

A single-page app that answers Egyptian tax and tax-facilitation questions **from published legislation only**, and declines with a handoff when it has nothing sourced to quote. It installs to a phone home screen and works with no network at all.

A citizen-facing assistant: ask a tax question, get an answer with the law behind it, or get a straight handoff to a person. Content last checked against the published texts: **7 December 2026**.

Hosted copy of the same app: <https://files.instinct.com/uwu2a56g0e2h>

## What it does

Four tabs:

| Tab | What it does |
| --- | --- |
| المحادثة (Chat) | Ask a question in Arabic or English. Every answer arrives with a source card. |
| الحاسبة (Calculators) | Salary tax, the simplified turnover regime, and VAT. |
| سجل المصادر (Source log) | All 13 entries with law, article, validity and a live/ended tag. |
| التحويل لموظف (Handoff) | Every question the app refused, with its timestamp and the reason, ready to send to a person. |

Every answer card carries the law, the article, the date the rule took effect, a `ساري` / `منتهي السريان` tag, the date it was last checked against the published text, and a link to that text.

When the question falls outside the 13 entries, the app does not guess: it says it has no sourced answer and logs the question for a person.

One entry (`sme-old-flat`) is deliberately kept to show a repealed rule: the old flat EGP 1,000 / 2,500 / 5,000 amounts for small businesses, which ended on 28 February 2025. Ask for it and the card comes back with the ended tag and the date the rule stopped.

## What it is not

- **Not a language model.** Matching is deterministic keyword scoring over 13 entries hand-copied from published texts. No generation, no embeddings, no model, no API call. Phrasing that sits far from the corpus gets declined instead of answered by approximation.
- **Not tax advice.** It is not a substitute for the Egyptian Tax Authority or an accountant. The amount due is settled on your return and at your tax office.
- **Not connected.** No accounts, no analytics, no telemetry, no third-party scripts, no fonts or libraries from a CDN. The page is one HTML file that requests nothing outside its own folder.

## Sending a question to a person

A refused question is queued in the Handoff tab with its time and the reason it was refused. From there the citizen can send it on:

- **Email** — a `mailto:` draft with the question, the timestamp and the reason already written.
- **WhatsApp** — a `wa.me` share with the same text, into whichever chat the citizen picks.

Both are plain links: the phone's own mail app or WhatsApp does the sending. There is no form, no endpoint and no server of ours in the path, and the recipient is the citizen's choice — their accountant, or the tax office they deal with. The queue is also copyable and downloadable as a text file, so it still works with no connection.

## No outbound requests

Everything the app needs ships with it: HTML, CSS, JS, the manifest and the icons. There is no `fetch`, no `XMLHttpRequest`, no external `<script>`, `<link>` or `@font-face` pointing off-site, and no analytics.

The only external URLs in `index.html` are the citation links inside the source cards (for example the tax authority's own PDF of a law). Those are ordinary links: they open only when a person taps one.

You can check this yourself: open the browser's Network panel, load the app, use every tab, and the only requests you will see are for the files in this folder. Turn the network off and it keeps working. The email and WhatsApp buttons do not add a request either: they hand a prefilled draft to the phone's own app when the citizen taps one.

## Install it as an app

Deploy the folder to any static host (GitHub Pages works, and the repository root is the site root), then:

- **Android / Chrome:** open the site → menu → *Install app* (or *Add to Home screen*).
- **iPhone / Safari:** open the site → Share → *Add to Home Screen*.

It then opens full screen from its own teal م icon, with no browser chrome.

The service worker (`sw.js`) caches the whole app on first load, so after that first visit the app opens and runs with no connection: chat, calculators, source log and handoff queue all work offline.

> Install and offline caching need the page to be served over `http(s)` — localhost or a real host. Opening `index.html` straight from disk still works as a normal page, but browsers refuse to register a service worker on `file://`.

## Run it locally

No build, no dependencies, no install step.

```bash
# serve the folder (needed for install + offline)
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` by double-click also works for a quick look.

## Files

```
index.html                   the whole app: HTML, CSS and JS in one file
manifest.json                web app manifest (name, icons, standalone display)
sw.js                        service worker: caches the app shell for offline use
icon-180.png                 iOS home screen icon
icon-192.png                 PWA icon (192)
icon-512.png                 PWA icon (512)
icon-512-maskable.png        PWA icon, maskable safe zone (512)
README.md                    this file
```

When you change `index.html`, bump the `CACHE` name in `sw.js` (for example `muyassir-shell-v2`) so installed copies pick up the new version.

## Coverage

13 entries drawn from 9 laws: income tax brackets and the personal exemption, the annual return deadline, the payroll declaration (form 4), the simplified regime up to EGP 20m (Law 6 of 2025), the repealed flat amounts, the corporate rate, the VAT rate, the VAT registration threshold, dividends, the 2.5% property disposal tax, investment incentives (Law 72 of 2017), the tax card, and the 5% e-invoice incentive.

Known gaps, which the app declines on: foreign tax, rental income in detail, capital gains in detail, penalties, customs, transfer pricing, social insurance.

## Caveats

- The 2.5% property-disposal entry carries a numbering caveat: the article was published as 43 and corrected by a Gazette supplement on 8 August 2026. The rate and the 60-day payment window are stable.
- The corpus is small on purpose. The demo is the source card and the refusal path, not breadth.

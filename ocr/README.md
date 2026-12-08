# OCR assets

These four files are what the "read a picture" path needs. They are committed so
the app works with no network and contacts no third party when a document is
photographed.

| File | What it is | Licence |
| --- | --- | --- |
| `tesseract.min.js` | Tesseract.js, the browser build | Apache-2.0 |
| `worker.min.js` | its worker script | Apache-2.0 |
| `tesseract-core-simd-lstm.wasm.js` | tesseract.js-core, SIMD LSTM WASM core | Apache-2.0 |
| `ara.traineddata.gz` | Tesseract Arabic traineddata, gzipped | Apache-2.0 |

`tesseract.min.js` carries a header pointing at `tesseract.min.js.LICENSE.txt`,
which holds the full Apache-2.0 text; that file has to stay next to it.
The licences of everything else the app ships are in
[`../THIRD-PARTY-NOTICES.md`](../THIRD-PARTY-NOTICES.md).

`ara.traineddata.gz` is the upstream traineddata file, gzipped with `gzip -9 -n`
so the bytes are reproducible; the app decompresses it in the browser with
`DecompressionStream`. To refresh it, download the file from the Tesseract
traineddata repository and re-run the same `gzip -9 -n` step, then check the
`bytes` figure in the download prompt in `app.js` (search for `ara.traineddata`).

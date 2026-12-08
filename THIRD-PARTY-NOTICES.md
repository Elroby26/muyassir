# Third-party notices — مُيَسِّر (Muyassir)

مُيَسِّر ships the libraries and data files below inside this repository so that
it can work with no network. Each one keeps its own licence; the MIT licence in
`LICENSE` covers only the app's own code. Nothing here is loaded from a CDN.

| Component | Files in this repo | Licence | Upstream |
| --- | --- | --- | --- |
| Tesseract.js (OCR, browser build) | `ocr/tesseract.min.js`, `ocr/worker.min.js` | Apache-2.0 | <https://github.com/naptha/tesseract.js> |
| tesseract.js-core (SIMD LSTM WASM core) | `ocr/tesseract-core-simd-lstm.wasm.js` | Apache-2.0 | <https://github.com/naptha/tesseract.js-core> |
| Tesseract Arabic traineddata | `ocr/ara.traineddata.gz` | Apache-2.0 | <https://github.com/tesseract-ocr/tessdata> |
| Transformers.js (`@huggingface/transformers`) | `transformers.min.js` | Apache-2.0 | <https://github.com/huggingface/transformers.js> |
| onnxruntime-web | `ort-wasm-simd-threaded.asyncify.mjs`, `ort-wasm-simd-threaded.asyncify.wasm.gz` | MIT | <https://github.com/microsoft/onnxruntime> |
| multilingual-e5-small (int8 ONNX export) | `models/Xenova/multilingual-e5-small/**` | MIT | <https://huggingface.co/intfloat/multilingual-e5-small>, export by <https://huggingface.co/Xenova/multilingual-e5-small> |
| jsdom (tests only, not shipped) | `node_modules/` (dev dependency) | MIT | <https://github.com/jsdom/jsdom> |

## Apache-2.0 components

The full text of the Apache License 2.0 is in
[`ocr/tesseract.min.js.LICENSE.txt`](ocr/tesseract.min.js.LICENSE.txt), next to
the file whose header points at it, and is also available at
<https://www.apache.org/licenses/LICENSE-2.0>.

Nothing in this repository has been modified in the Apache-2.0 components: the
files are the upstream builds as published, gzipped only where the app
decompresses them in the browser (`DecompressionStream`).

## MIT components

`onnxruntime-web` and the `multilingual-e5-small` weights are used under the MIT
licence, whose text is reproduced here:

> Permission is hereby granted, free of charge, to any person obtaining a copy of
> this software and associated documentation files (the "Software"), to deal in
> the Software without restriction, including without limitation the rights to
> use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
> the Software, and to permit persons to whom the Software is furnished to do so,
> subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

## Model card and data

`multilingual-e5-small` is a sentence-embedding model published by Microsoft
(`intfloat`). This app uses it for one narrow job: turning a question into a
vector so it can be compared with 12 pre-computed entry vectors. It never
generates text. The model card, training-data description and intended-use
notes are at <https://huggingface.co/intfloat/multilingual-e5-small>.

The tax content in `entries.json` and in `app.js` is not third-party software:
it is quoted from Egyptian legislation and from the Egyptian Tax Authority's own
publications, and every entry carries the link it was copied from.

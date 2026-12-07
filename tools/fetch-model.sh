#!/usr/bin/env bash
# Fetch the optional local model for مُيَسِّر.
#
# The app ships every file it needs except the model weights, because the weights
# are 118 MB and GitHub refuses files over 100 MB. This script downloads them from
# the model's official Hugging Face repository, checks the SHA-256 of what it got,
# and writes them into ./models as deterministic gzip files (the app decompresses
# them in the browser with DecompressionStream).
#
#   bash tools/fetch-model.sh
#
# Nothing else in the app depends on this script: without the model files the app
# works exactly as before and the "semantic matching" control reports that the
# model is unavailable.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/models/Xenova/multilingual-e5-small"
BASE="https://huggingface.co/Xenova/multilingual-e5-small/resolve/main"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

MODEL_SHA="f80102d3f2a1229f387d3c81909990d8945513e347b0eab049f7de3c6f98c193"
TOK_SHA="0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39"

mkdir -p "$DEST/onnx"

echo "→ config and tokenizer metadata"
for f in config.json tokenizer_config.json special_tokens_map.json; do
  curl -fsSL "$BASE/$f" -o "$DEST/$f"
done

echo "→ tokenizer.json (17 MB)"
curl -fsSL "$BASE/tokenizer.json" -o "$TMP/tokenizer.json"
echo "$TOK_SHA  $TMP/tokenizer.json" | sha256sum -c -
gzip -9 -n -c "$TMP/tokenizer.json" > "$DEST/tokenizer.json.gz"

echo "→ model_quantized.onnx (118 MB)"
curl -fsSL "$BASE/onnx/model_quantized.onnx" -o "$TMP/model_quantized.onnx"
echo "$MODEL_SHA  $TMP/model_quantized.onnx" | sha256sum -c -
gzip -9 -n -c "$TMP/model_quantized.onnx" > "$DEST/onnx/model_quantized.onnx.gz"

echo "done. model files in $DEST:"
du -h "$DEST/onnx/model_quantized.onnx.gz" "$DEST/tokenizer.json.gz"

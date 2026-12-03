# Vendored: in-browser Kokoro text-to-speech

- `kokoro.web.js`: kokoro-js 1.2.1 (`dist/kokoro.web.js`), Apache License 2.0, https://github.com/hexgrad/kokoro (bundles Transformers.js 3.5.1, Apache 2.0, and phonemizer, Apache 2.0).
- `ort-wasm-simd-threaded.jsep.{mjs,wasm}`: ONNX Runtime Web as shipped in @huggingface/transformers 3.5.1, MIT License, https://github.com/microsoft/onnxruntime.

The model weights (onnx-community/Kokoro-82M-v1.0-ONNX, Apache 2.0) are downloaded by the browser from Hugging Face on first use and cached there. Text never leaves the browser: speech is generated on the device by `public/tts-worker.js`.

These are copied from the npm packages instead of installed, because the npm package pulls in onnxruntime-node, whose install script downloads native binaries the static site never uses.

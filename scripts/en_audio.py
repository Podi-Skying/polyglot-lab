"""Pre-record the restaurant's English lines with Kokoro-82M (Apache 2.0), offline.

Setup (once, outside the repo):
  python3 -m venv v && v/bin/pip install kokoro-onnx soundfile
  download kokoro-v1.0.int8.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases
Run:
  npx vite-node --config vitest.config.ts scripts/en-audio-list.ts > /tmp/en-lines.json
  v/bin/python scripts/en_audio.py /tmp/en-lines.json <model.onnx> <voices.bin> public/audio/en
Then: npx vite-node --config vitest.config.ts scripts/en-audio-list.ts -- --ts > src/data/englishAudio.ts
Existing clips are kept, so re-running only records new lines.
"""
import json, os, subprocess, sys, tempfile

import soundfile as sf
from kokoro_onnx import Kokoro

lines_path, model, voices, out_dir = sys.argv[1:5]
os.makedirs(out_dir, exist_ok=True)
kokoro = Kokoro(model, voices)
for line in json.load(open(lines_path)):
    dest = os.path.join(out_dir, line["file"] + ".mp3")
    if os.path.exists(dest):
        continue
    samples, rate = kokoro.create(line["text"], voice=line["voice"], speed=0.95, lang="en-gb")
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        sf.write(tmp.name, samples, rate)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-ac", "1", "-b:a", "40k", dest], check=True)
    print(line["text"], "->", dest)

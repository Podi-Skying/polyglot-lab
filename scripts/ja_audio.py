"""Pre-record the workshop's Japanese lines with Kokoro-82M (Apache 2.0), offline.

Setup (once, outside the repo):
  python3 -m venv v && v/bin/pip install kokoro-onnx "misaki[ja]" soundfile
  download kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx releases
Run:
  npx vite-node --config vitest.config.ts scripts/ja-audio-list.ts > /tmp/ja-lines.json
  v/bin/python scripts/ja_audio.py /tmp/ja-lines.json <model dir> public/audio/ja
Existing clips are kept, so re-running only records new lines. A line may name its own "voice" and
"speed" (picture-story characters each have a voice).
"""
import json, os, subprocess, sys, tempfile

import soundfile as sf
from kokoro_onnx import Kokoro
from misaki import ja

lines_path, model_dir, out_dir = sys.argv[1:4]
g2p = ja.JAG2P()
kokoro = Kokoro(os.path.join(model_dir, "kokoro.onnx"), os.path.join(model_dir, "voices.bin"))
for line in json.load(open(lines_path)):
    dest = os.path.join(out_dir, line["file"] + ".mp3")
    if os.path.exists(dest):
        continue
    # The kana reading (particles spelled as spoken) avoids kanji misreadings such as 七時 → ななじ.
    ph = g2p(line["kana"])
    ph = ph[0] if isinstance(ph, tuple) else ph
    samples, rate = kokoro.create(ph, voice=line.get("voice", "jf_alpha"), speed=line.get("speed", 0.9), lang="ja", is_phonemes=True)
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        sf.write(tmp.name, samples, rate)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-ac", "1", "-b:a", "40k", dest], check=True)
    print(line["text"], "→", dest)

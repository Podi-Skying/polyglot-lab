"""Record the mock listening tests with Kokoro-82M (Apache 2.0), offline: one mp3 per part.

Each turn is spoken in its own voice (bf_/bm_ British, af_/am_ American), with a short pause between
speakers and a longer one after the narrator's intro. Same setup as scripts/en_audio.py.
Existing clips are kept; delete one to record it again.
"""
import json, os, subprocess, sys, tempfile

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from kokoro_onnx.config import EspeakConfig

parts_path, model, voices, out_dir = sys.argv[1:5]
os.makedirs(out_dir, exist_ok=True)
espeak = EspeakConfig(data_path=os.environ["ESPEAK_DATA"]) if os.environ.get("ESPEAK_DATA") else None
kokoro = Kokoro(model, voices, espeak_config=espeak)

for part in json.load(open(parts_path)):
    dest = os.path.join(out_dir, part["file"] + ".mp3")
    if os.path.exists(dest):
        continue
    pieces, rate = [], 24000
    for i, turn in enumerate(part["turns"]):
        lang = "en-us" if turn["voice"].startswith("a") else "en-gb"
        samples, rate = kokoro.create(turn["text"], voice=turn["voice"], speed=1.0, lang=lang)
        pieces.append(samples)
        gap = 2.0 if i == 0 else 0.45
        pieces.append(np.zeros(int(rate * gap), dtype=samples.dtype))
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        sf.write(tmp.name, np.concatenate(pieces), rate)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-ac", "1", "-b:a", "48k", dest], check=True)
    print(part["file"], "->", dest, f"{sum(len(p) for p in pieces) / rate:.0f}s")

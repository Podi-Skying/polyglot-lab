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
import json, os, re, subprocess, sys, tempfile

import soundfile as sf
from kokoro_onnx import Kokoro
from kokoro_onnx.config import EspeakConfig

# How the engine should say words it would misread (Mandarin and Cantonese dish names, local places,
# abbreviations). Only the audio changes; the line on screen stays as written.
RESPELL = [
    (r"\((\d+)pcs\)", r", \1 pieces"),
    (r"(\d+) ml\b", r"\1 mil"),
    (r"\b20(\d\d)\b", lambda m: "twenty " + ("oh " + m.group(1)[1] if m.group(1)[0] == "0" else m.group(1))),
    (r"\bXiangxi\b", "Shyang-shee"),
    (r"\bXiang\b", "Shyang"),
    (r"\bXiao\b", "Sheeyao"),
    (r"\bWuXi\b", "Woo-shee"),
    (r"\bChao\b", "Chow"),
    (r"\bShou\b", "Show"),
    (r"\bKou Shui Ji\b", "Koh Shooway Jee"),
    (r"\bShui\b", "Shooway"),
    (r"\bKou Yuk\b", "Cow Yook"),
    (r"\bSichuan\b", "Sitch-wahn"),
    (r"\bTsingtao\b", "Ching-dow"),
    (r"\bWagyu\b", "Wag-yoo"),
    (r"\bwagyu\b", "wag-yoo"),
    (r"\bXO\b", "X O"),
    (r"\bNian\b", "Nyen"),
    (r"\bShacha\b", "Shah-chah"),
    (r"\bLaunceston\b", "Lonseston"),
]


def spoken(text):
    for pat, rep in RESPELL:
        text = re.sub(pat, rep, text)
    return text


lines_path, model, voices, out_dir = sys.argv[1:5]
os.makedirs(out_dir, exist_ok=True)
# espeak-ng ignores a data path longer than ~160 characters; ESPEAK_DATA can point at a short link to it.
espeak = EspeakConfig(data_path=os.environ["ESPEAK_DATA"]) if os.environ.get("ESPEAK_DATA") else None
kokoro = Kokoro(model, voices, espeak_config=espeak)
for line in json.load(open(lines_path)):
    dest = os.path.join(out_dir, line["file"] + ".mp3")
    if os.path.exists(dest):
        continue
    samples, rate = kokoro.create(spoken(line["text"]), voice=line["voice"], speed=0.95, lang="en-gb")
    with tempfile.NamedTemporaryFile(suffix=".wav") as tmp:
        sf.write(tmp.name, samples, rate)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp.name, "-ac", "1", "-b:a", "40k", dest], check=True)
    print(line["text"], "->", dest)

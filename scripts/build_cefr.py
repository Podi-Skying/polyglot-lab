"""Builds public/data/cefr-en.json (word -> CEFR level) from the two open lists in scripts/cefr/.

Sources (see public/data/CEFR-SOURCES.md):
- CEFR-J Vocabulary Profile 1.5 (A1-B2), Tono Laboratory, TUFS: free for research and commercial use with citation.
- Octanove Vocabulary Profile C1/C2 1.0, Octanove Labs: CC BY-SA 4.0.
Both via https://github.com/openlanguageprofiles/olp-en-cefrj

Output: {"word": "B1"} or, when parts of speech differ in level, {"word": {"*": "A2", "verb": "B1", ...}}
where "*" is the lowest level across parts of speech. Run: python3 scripts/build_cefr.py
"""
import csv, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent
ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"]
POS = {"noun": "noun", "verb": "verb", "adjective": "adjective", "adverb": "adverb"}
words: dict[str, dict[str, str]] = {}

for name in ["cefrj-vocabulary-profile-1.5.csv", "octanove-vocabulary-profile-c1c2-1.0.csv"]:
    for row in csv.DictReader(open(ROOT / "cefr" / name, encoding="utf-8")):
        level = row["CEFR"].strip()
        if level not in ORDER:
            continue
        pos = POS.get(row["pos"].strip().lower(), "other")
        for head in row["headword"].split("/"):
            head = re.sub(r"\s+", " ", head.strip().lower())
            if not head:
                continue
            entry = words.setdefault(head, {})
            for key in (pos, "*"):
                if key not in entry or ORDER.index(level) < ORDER.index(entry[key]):
                    entry[key] = level

out = {}
for word, entry in sorted(words.items()):
    distinct = {v for k, v in entry.items()}
    out[word] = entry["*"] if len(distinct) == 1 else {k: v for k, v in sorted(entry.items()) if k != "other"}
path = ROOT.parent / "public" / "data" / "cefr-en.json"
path.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print(f"{len(out)} words -> {path} ({path.stat().st_size // 1024} KB)")

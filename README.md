# Polyglot Lab

**Learn More. Speak Naturally. Think Globally.**

A free, local-first personal language learning platform. English and Japanese first, built to support any language. No account, no subscription, no paid APIs: your data stays in your browser.

Open it and you know what to study today, what to review, and which sentence comes next.

- Daily plan generated automatically from your language split (default 120 min: English 70% / Japanese 30%)
- Tick off tasks, skip them, or log extra study
- Adjust daily time, language shares, levels, goals and the method mix (Chunks · 100LS · SSS · Vocabulary · Speaking)
- Weekly stats by day, language and method
- **Materials library** with a built-in Dragon English 100 course frame: import your own copy's sentences (paste, text file, or PDF read in the browser) and practise them with 中翻英 active recall
- **Spaced repetition** for chunks, words, sentences and mistakes (Again / Hard / Good / Easy), plus a timed Hidden Moments quick review
- Chunks Library, Vocabulary Library and Mistake Bank
- **Language RPG**: level and EXP from real practice, a world map, word cards that grow from 初遇 to 精通 through evidence, a card collection, and a three-phase theme boss (the Forgotten Guardian, emotions vocabulary)
- JSON backup and restore
- Works on phone, tablet and desktop; Traditional Chinese UI (English available)

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit tests
npm run build      # static site in out/
```

## Docs

- [Product requirements](docs/PRD.md)
- [Learning methods research](docs/LEARNING_METHODS.md)
- [Learning Materials System](docs/LEARNING_MATERIALS_SYSTEM.md)
- [Data model](docs/DATA_MODEL.md)
- [Evidence-based learning](docs/EVIDENCE_BASED_LEARNING.md)
- [Interface principles](docs/INTERFACE.md)
- [Gamification](docs/GAMIFICATION.md) and [card collection & boss battles](docs/CARD_BOSS_SYSTEM.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Roadmap](docs/DEVELOPMENT_ROADMAP.md)

## Your data

Everything is stored in this browser's IndexedDB. Clearing site data deletes it, and it does not sync between devices. Export a backup from **設定 → 資料與備份** at least once a month.

Book content you import is copyrighted: it stays in your browser and in your own backups. Don't commit it to this repository or share those backups publicly.

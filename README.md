# Polyglot Lab

**Learn More. Speak Naturally. Think Globally.**

A free, local-first personal language learning platform. English and Japanese first, built to support any language. No account, no subscription, no paid APIs: your data stays in your browser.

Milestone 1 (this version) is the **Personal Learning Dashboard**: open it and you know what to study today.

- Daily plan generated automatically from your language split (default 120 min: English 70% / Japanese 30%)
- Tick off tasks, skip them, or log extra study
- Adjust daily time, language shares, levels, goals and the method mix (Chunks · 100LS · SSS · Vocabulary · Speaking)
- Weekly stats by day, language and method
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
- [Learning Materials System (next phase)](docs/LEARNING_MATERIALS_SYSTEM.md)
- [Data model](docs/DATA_MODEL.md)
- [Technical architecture](docs/TECHNICAL_ARCHITECTURE.md)
- [Roadmap](docs/DEVELOPMENT_ROADMAP.md)

## Your data

Everything is stored in this browser's IndexedDB. Clearing site data deletes it, and it does not sync between devices. Export a backup from **設定 → 資料與備份** at least once a month.

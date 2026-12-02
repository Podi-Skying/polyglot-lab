# Development Roadmap

Full scope and rationale: [PRD.md](./PRD.md) §14–15. The materials-first ordering below follows [LEARNING_MATERIALS_SYSTEM.md](./LEARNING_MATERIALS_SYSTEM.md) (agreed 2026-12-02).

## ✅ Milestone 1: Personal Learning Dashboard

- Responsive layout: sidebar on tablet/desktop, bottom navigation on mobile
- English (70%) and Japanese (30%) profiles; add, pause, delete languages
- Adjustable daily total and per-language share; per-method split per language
- **Personal Learning Mode**: 120-minute plan generated automatically each day
- Task completion tracking, skipping, extra study logging
- Weekly statistics (by day, language, method), optional non-punishing streak
- Local persistence in IndexedDB; validated JSON export/import; erase all data
- Traditional Chinese UI with English as a second interface language

## Milestone 2: Learning Engine + Materials foundation (next)

Designed together because units link to chunks, vocabulary and review cards.

- Data: `materials`, `learningUnits`, `learningActivities`, chunks, vocabulary, review state (Dexie schema v2 + migration; v1 backups still import)
- Chunks Library and Vocabulary Library, linked back to their source unit
- One spaced-repetition scheduler (same day / 1 / 3 / 7 / 14 / 30 days, adjustable; Again / Hard / Good / Easy)
- **Mistake Bank** on the same scheduler, linked to material and unit
- Personal Sentence Collection

## Milestone 3: Learning Materials System

- `/materials/` library: five material types, search, filters, favourite, archive
- Add materials manually, by URL, from TXT/Markdown/JSON, and from PDF (client-side text extraction + review step; text only, PDF stays on the device)
- **Dragon English 100 — Sentence Mastery Course**: 100-unit course frame in code; prompts and reference answers entered or imported by the learner, stored only locally
- Unit workflow: read → understand → extract → retrieve (中翻英 active recall) → apply → review; five 0–5 self-assessment dimensions; Mastered only after stable recall
- Daily plan picks content: due reviews first, then in-progress material, then new units (2–3 new sentences/day, adjusted for review load)
- Validate the shared unit model with one Japanese material

## Milestone 4: Listening & Reading

- 100LS 10-stage workflow, audio links, shadowing timer (repetition count is a guide, not a rule)
- SSS reading log: books, pages, time, words read toward 1,000,000

## Milestone 5: Speaking & Writing

- Browser audio recording (stored locally), speaking modes, pattern application
- Writing workspace and archive; corrections feed the Mistake Bank

## Milestone 6: Assessment & Analytics

- Weekly assessment, unit mastery, review accuracy, weakness analysis, 90-day report
- **Real-Life Application Tracker** (table already exists)
- Offline service worker, accessibility and performance passes, deployment

Not before the core loop is stable: AI tutor, cloud sync, accounts, community features.

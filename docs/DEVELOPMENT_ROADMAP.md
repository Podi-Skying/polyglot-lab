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

## ✅ Milestone 2: Learning Engine + Materials foundation

Designed together because units link to chunks, vocabulary and review cards. Covers the foundation of the original Milestone 3.

- Data: `materials`, `learningUnits`, `learningActivities`, chunks, vocabulary, review cards and logs (Dexie schema v2 + migration; v1 backups still import)
- `/materials/` library: five material types, search, filters, favourite, archive; add by hand or with a source link
- **Dragon English 100 — Sentence Mastery Course**: 100-unit course frame in code; prompts and reference answers imported by the learner and stored only in their browser
- Import from pasted text, `.txt` / `.md`, or **PDF read in the browser** (pdf.js; the file never leaves the device). Drill-book layout (numbered prompts, then the answers) is paired automatically; blocks whose counts don't match are shown for a one-click fix instead of being guessed
- Unit workflow: understand → 中翻英 active recall → apply → extract chunks/words → 0–5 self-assessment; Mastered only after stable recall **and** application
- One spaced-repetition scheduler (same day / 1 / 3 / 7 / 14 / 30 days, adjustable; Again / Hard / Good / Easy) for chunks, words, units and mistakes
- Chunks Library, Vocabulary Library (mnemonic field), **Mistake Bank** linked to material and unit
- Review session with keyboard shortcuts and **Hidden Moments** timed quick review
- Daily plan tasks link to concrete material: due reviews first, then 2–3 new units, fewer when reviews pile up

## Milestone 3: Evidence-based learning (in progress)

See [EVIDENCE_BASED_LEARNING.md](./EVIDENCE_BASED_LEARNING.md) (direction set 2026-12-02).

- ✅ Phase A: automatic study timer with active / idle detection
- Phase B: auto-checked recall (done for 中翻英), tasks verified from evidence (done), typed answers for flashcards
- Phase D: one-click start and 5-minute session (done), resume, missed-day recovery
- Phase E: evidence dashboard and weekly report

## Materials, continued

- TXT/Markdown/JSON import for other material types; OCR notice → OCR for scanned PDFs
- Validate the shared unit model with one Japanese material
- Personal Sentence Collection; per-material notes and reading position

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

# Development Roadmap

Full scope and rationale: [PRD.md](./PRD.md) §14–15.

## ✅ Milestone 1: Personal Learning Dashboard

- Responsive layout: sidebar on tablet/desktop, bottom navigation on mobile
- English (70%) and Japanese (30%) profiles; add, pause, delete languages
- Adjustable daily total and per-language share; per-method split per language
- **Personal Learning Mode**: 120-minute plan generated automatically each day
- Task completion tracking, skipping, extra study logging
- Weekly statistics (by day, language, method), optional non-punishing streak
- Local persistence in IndexedDB; validated JSON export/import; erase all data
- Traditional Chinese UI with English as a second interface language

## Milestone 2: Learning Engine

- Chunks Library (functional words, communication functions, substitution practice)
- Vocabulary Library with search and filters
- Flashcards + spaced repetition (same day / 1 / 3 / 7 / 14 / 30 days, adjustable)
- Hidden Moments quick review (30 s – 5 min)
- **Mistake Bank** on the same scheduler (table already exists)
- Personal import of sentence-recall lists (kept local; see LEARNING_METHODS.md)

## Milestone 3: Input Practice

- Learning materials manager (links only, no third-party media copies)
- 100LS stage tracker, practice counter, shadowing workflow
- SSS reading tracker: sessions, time, completed books, words toward 1,000,000

## Milestone 4: Output Practice

- Browser audio recording (stored locally), speaking modes
- Writing workspace and archive; corrections feed the Mistake Bank

## Milestone 5: Analytics

- Weekly 0–5 self-assessment, monthly report, 90-day programme
- **Real-Life Application Tracker** (table already exists) in reports

## Milestone 6: Optimisation

- Service worker for full offline use, accessibility and performance passes, Cloudflare Pages deployment

Not before the core loop is stable: AI features, cloud sync, accounts, community features.

# Data Model

Source of truth: [`src/types/index.ts`](../src/types/index.ts). Storage: IndexedDB via Dexie ([`src/lib/db/index.ts`](../src/lib/db/index.ts)), database name `polyglot-lab`, schema version 1.

| Table | Entity | Purpose | UI |
| --- | --- | --- | --- |
| `settings` | `AppSettings` | Daily target (default 120 min), rest days, streak toggle, interface/translation language | Milestone 1 |
| `languages` | `Language` | One learning profile per language: priority %, levels, goal, active/paused, start date, colour, per-method weights | Milestone 1 |
| `dailyTasks` | `DailyTask` | The auto-generated plan for a date: language × method × planned minutes, status `pending`/`done`/`skipped` | Milestone 1 |
| `studySessions` | `StudySession` | Actual study time. Completing a task writes one; extra study can be logged by hand | Milestone 1 |
| `mistakes` | `Mistake` | **Mistake Bank**: original vs correction, category, review schedule | Reserved (Phase 2) |
| `realLifeUses` | `RealLifeUse` | **Real-Life Application Tracker**: real use of a language (work, friends…), optional confidence 1–5 | Reserved (Phase 5) |

## Differences from the PRD sketch (§10)

- `Language` gains `goal`, `startDate`, `color`, `order`, `methodWeights` and timestamps. `dailyTargetMinutes` is derived (`settings.dailyTargetMinutes × priority`), not stored, so it can never drift out of sync.
- `DailyGoal` is replaced by `DailyTask` rows: per-language goals are the sum of that day's tasks, and completion is tracked per task.
- `StudySession` gains `date` (local day key, indexed for weekly stats) and `taskId`.
- `method` is a closed union: `chunks | listening (100LS) | reading (SSS) | vocabulary | speaking`.

## Personal Learning Mode (auto daily plan)

`generateDailyPlan()` in [`src/lib/scheduling/plan.ts`](../src/lib/scheduling/plan.ts):

1. Rest day → no tasks.
2. Daily target is split across **active** languages by priority (largest-remainder rounding, so minutes always add up exactly).
3. Each language's minutes are split across methods by that language's weights. Zero-minute tasks are dropped.

The default weights reproduce PRD §4.1 exactly: English 84 min (Chunks 20 · 100LS 25 · SSS 20 · Vocabulary 9 · Speaking 10) and Japanese 36 min (Chunks 10 · 100LS 15 · SSS 7 · Vocabulary 2 · Speaking 2).

The plan is created the first time a day is opened. When settings change, today's plan is rebuilt: completed tasks are kept, and each language's remaining minutes are spread over the methods not yet done.

## Backup format

```json
{ "app": "polyglot-lab", "schemaVersion": 1, "exportedAt": "…",
  "data": { "settings": [], "languages": [], "dailyTasks": [], "studySessions": [], "mistakes": [], "realLifeUses": [] } }
```

Imports are validated with Zod ([`src/lib/validation/backup.ts`](../src/lib/validation/backup.ts)): field types and lengths, valid dates, known methods, no records pointing at unknown languages, and no backups from a newer schema. A valid import replaces all data in one transaction.

## Migrations

Bump `SCHEMA_VERSION`, add `this.version(n).stores({...}).upgrade(tx => …)` in `PolyglotDB`, and teach `parseBackup` to upgrade older backups.

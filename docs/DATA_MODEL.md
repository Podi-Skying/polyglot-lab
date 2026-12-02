# Data Model

Source of truth: [`src/types/index.ts`](../src/types/index.ts). Storage: IndexedDB via Dexie ([`src/lib/db/index.ts`](../src/lib/db/index.ts)), database name `polyglot-lab`, schema version 2.

| Table | Entity | Purpose | UI |
| --- | --- | --- | --- |
| `settings` | `AppSettings` | Daily target (default 120 min), rest days, streak toggle, interface/translation language | Milestone 1 |
| `languages` | `Language` | One learning profile per language: priority %, levels, goal, active/paused, start date, colour, per-method weights | Milestone 1 |
| `dailyTasks` | `DailyTask` | The auto-generated plan for a date: language × method × planned minutes, status `pending`/`done`/`skipped` | Milestone 1 |
| `studySessions` | `StudySession` | Study time. `source: "timer"` rows are measured by the study timer (active/idle seconds, unit, start time); `task` / `manual` rows are self-reported and never count as evidence | Milestone 1, timer in Milestone 3 |
| `materials` | `Material` | Books, courses, channels, articles, personal sets. Type, status, favourite, optional `courseKey` for built-in course frames | Milestone 2 |
| `learningUnits` | `LearningUnit` | One practisable piece of a material (e.g. one of 100 sentences): `prompt` (recall cue), `content` (reference answer), notes. Status is derived | Milestone 2 |
| `learningActivities` | `LearningActivity` | What was done with a unit: understand, retrieve (with typed answer + grade), apply, assess (0–5 self-assessment) … | Milestone 2 |
| `chunks` | `Chunk` | Chunks Library: expression, translation, category, examples, optional source unit | Milestone 2 |
| `vocabulary` | `Vocabulary` | Vocabulary Library with Multiple Track Attack mnemonic field | Milestone 2 |
| `mistakes` | `Mistake` | **Mistake Bank**: original vs correction, category, linked material/unit; resolved items leave the review queue | Milestone 2 |
| `reviewCards` | `ReviewCard` | One spaced-repetition card per chunk / word / unit / mistake (unique `[itemType+itemId]`) | Milestone 2 |
| `reviewLogs` | `ReviewLog` | Every grade given, with previous and next interval | Milestone 2 |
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

## Spaced repetition

[`src/lib/scheduling/srs.ts`](../src/lib/scheduling/srs.ts). Cards climb a ladder of intervals (`settings.reviewIntervals`, default 0 / 1 / 3 / 7 / 14 / 30 days; past the end, intervals double up to 365). Again → step 0 (a lapse once the card has been reviewed), Hard → stay, Good → +1, Easy → +2.

A unit's status is derived, never set by hand ([`src/lib/scheduling/units.ts`](../src/lib/scheduling/units.ts)): `new` → `learning` (some activity) → `practising` (step ≥ 1) → `reviewing` (step ≥ 3) → `mastered` only when the card reached step 5 without a failed last review **and** the learner has applied the sentence (an Apply activity or an application self-score ≥ 4).

## Evidence-based task status

See [EVIDENCE_BASED_LEARNING.md](./EVIDENCE_BASED_LEARNING.md). A task's state (planned / in progress / verified / self-reported / skipped) is derived, never stored: timer sessions for that language and method, plus today's review logs and apply activities ([`src/lib/evidence/tasks.ts`](../src/lib/evidence/tasks.ts)). Typed recalls carry an automatic `autoScore` / `autoVerdict` next to the learner's own `grade`.

## Material in the daily plan

For each material in progress: due unit reviews first, then 2–3 new units (`settings.newUnitsPerDay`), reduced to 1 when 10+ cards are due and to 0 when 20+ are due. Dashboard tasks link to the concrete material, unit range or review queue.

## Backup format

```json
{ "app": "polyglot-lab", "schemaVersion": 2, "exportedAt": "…",
  "data": { "settings": [], "languages": [], "dailyTasks": [], "studySessions": [], "mistakes": [], "realLifeUses": [],
            "materials": [], "learningUnits": [], "learningActivities": [], "chunks": [], "vocabulary": [],
            "reviewCards": [], "reviewLogs": [] } }
```

Imports are validated with Zod ([`src/lib/validation/backup.ts`](../src/lib/validation/backup.ts)): field types and lengths, valid dates, known methods, no records pointing at unknown languages, no units pointing at unknown materials, at most one review card per item, http(s)-only source links, and no backups from a newer schema. Version 1 backups still import (new tables default to empty). Backups include imported book text, so they should not be shared publicly. A valid import replaces all data in one transaction.

## Migrations

v1 → v2 adds the learning tables and fills `reviewIntervals` / `newUnitsPerDay` on existing settings.

Bump `SCHEMA_VERSION`, add `this.version(n).stores({...}).upgrade(tx => …)` in `PolyglotDB`, and teach `parseBackup` to upgrade older backups.

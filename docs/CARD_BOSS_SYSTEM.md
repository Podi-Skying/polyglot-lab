# Card collection & boss battles

Kai's spec (2026-12-02): an Evidence-Based Language Learning RPG. Explore → collect word cards → train them → build a deck → beat a theme boss → unlock the next region. This file records what is built and the decisions behind it. Spec §18 asked for a vertical slice first; Phases 1–3 are in, Phase 4 (full map progression) is partly in, Phase 5 is not started.

## What exists

| Spec | Built |
| --- | --- |
| Card collection (§5, Phase 1) | `/collection/`: every vocabulary row is a card. Filter by theme and stage, tap for a detail sheet with the five ability scores, example and next review. |
| Card training (§6, Phase 2) | `/train/`: rounds of 6, weakest and due cards first. Recognition (choose the meaning), listening (browser speech, when available), recall (type the word from the Chinese), application (fill the training sentence). Hint = first letter; "show answer" is recorded as revealed. |
| First boss (§8–9, Phase 3) | Region 遺忘洞窟 / The Forgotten Cavern, theme 情緒與心理狀態 (14 words), boss 遺忘守衛 / The Forgotten Guardian. |
| Boss Gate (§4) | `/boss/?id=`: four requirements with have/need, what's missing, three readiness meters, deck of 8 with auto-build. Never a dead end: when locked, the main button goes to the practice that unlocks it. |
| Battle (§8) | `/battle/?run=`: phase 1 context selection (10 dmg), phase 2 recall from a Chinese cue (15), phase 3 new situation with no cue (20). HP 100; a hint halves damage. Questions only use deck words. |
| Results & mistakes (§11) | Performance per phase, EXP, words to strengthen. Each missed word becomes a Mistake Bank entry and its card is due today. Losing keeps every card and all EXP. |
| World map (§3, Phase 4, partial) | `/world/`: one open region with Discovery, Training, Rest point and Boss Gate nodes, the recommended node highlighted; two more regions shown locked. |
| Home (§12) | One main quest (due reviews → region training/discovery → boss → today's plan), recent cards, today's progress, mini map, boss conditions. |

## Decisions

- **Integrate, don't duplicate (§14.10).** The existing `vocabulary` table is `VocabularyCard` (plus `themeIds`). Existing vocabulary flashcard reviews count as recall evidence.
- **Mastery is computed, not stored.** `CardProgress` is derived from `cardAttempts` and vocabulary review logs (`src/lib/cards/mastery.ts`). Stages come from counts that only grow, so a miss can make a card "shaky" and bring its review forward but can never take away a proven stage (§6.3).
  - learned: a clean recognition or listening answer
  - trained: a clean recall (no hint, not revealed)
  - skilled: trained + a clean application
  - mastered: skilled + a recall on a later day + application in two different sentences (the training sentence and a boss sentence)
- **EXP (§10).** Player EXP and card mastery are separate. Per card attempt: first clean answer +5, clean recall +3 (+5 instead if on a later day), clean application +5, clean recognition/listening +1, hinted or revealed +1, wrong 0. One award per card, skill and day, so repetition can't farm. A finished battle +10, first victory +10 more. Abandoned battles give nothing.
- **Idempotency.** Each battle answer carries the question cursor; a second submit for the same question is ignored. Discovery uses deterministic ids, and a word already saved by hand gets the theme tag instead of a duplicate.
- **Content is original and in config.** All sentences in `src/data/realms.ts` were written for Polyglot Lab; balance numbers (gate thresholds, HP, damage, deck size) live there, not in UI code.
- **No currencies, no rarity yet.** The design board showed feathers and gems; with no use in the spec they are left out. Rarity (§5.3) is separate from mastery and is deferred.
- **Honest scoring.** Typed answers are exact matches against accepted forms; a one-letter slip is told as a typo but still counts as wrong. Battle percentages are labelled as this battle's answers, not an English assessment (§11.2).

## Data (schema v3)

New tables: `cardAttempts`, `decks`, `battleRuns`, `battleEvents`. All are in JSON backups, validated on import (unknown language, battle events without a run, duplicate ids are rejected), and removed with their language.

## Next

1. More regions and bosses (Sunken Archive: learning & memory; Silent Citadel: work), each with its own question pool.
2. Phase 4: region unlocks driven by boss clears, region recommendations on the map.
3. Phase 5: elite nodes, boss-specific mechanics, rarity frames and achievements, card art per stage once illustrations exist.

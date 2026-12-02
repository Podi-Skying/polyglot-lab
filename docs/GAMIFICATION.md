# Gamification: a light RPG for real practice

Polyglot Lab should feel like something you want to come back to, not a task manager. The direction is a light RPG for adults: character growth, quests and unlocks, built on the existing clean interface. Rewards must always come from real practice, never from ticking a box or leaving a page open.

## Principles

- **EXP rewards verifiable practice only.** It is derived from timed sessions, review logs and activities that already exist. Self-reported sessions earn nothing.
- **Retention is worth the most.** A sentence remembered a day or more later earns more than a first-time answer.
- **The minimum is five minutes.** The home page offers one main quest and a five-minute start; the full 120-minute plan is still there but folded away.
- **A miss bends the streak, it doesn't break it.** One missed day between practice days is forgiven. After a miss the main quest becomes a five-minute comeback quest. After a longer break the streak restarts, but level, EXP and total practice days remain.
- **One next step.** The home page highlights a single quest.

## EXP rules (Phase 1)

| Event | EXP |
| --- | --- |
| Any graded answer | +2 |
| Remembered (grade other than "again") | +3 |
| Remembered after an interval of at least one day | +5 |
| Typed recall the auto-check found correct | +3 |
| Written application sentence | +5 |
| Actively timed minute (idle time excluded) | +1 |

Level *n* → *n+1* needs `100 + 50·(n−1)` EXP. Ranks: Lv 1–2 見習旅人, 3–5 初級探索者, 6–9 中級冒險家, 10–14 熟練旅行者, 15+ 語言大師. English and Japanese each have their own skill level from the same rules.

Nothing new is stored: `src/lib/game/progress.ts` computes everything from existing rows, so old data and backups get EXP retroactively.

## Roadmap

1. **Phase 1, gamified home (done):** greeting, level ring, rank, EXP bar, per-language skill levels, main quest or comeback quest, five-minute start, three stats (today's verified tasks, streak, delayed recalls), full plan folded away, "how is EXP earned".
2. **Phase 2, quest rewards:** EXP gain and level-up feedback right after a session, mastery badges tied to delayed recall.
3. **Phase 3, skill tree and exploration map:** Chunks, 100LS, SSS, vocabulary and speaking progress separately and unlock new challenges.
4. **Phase 4, mastery and Boss Challenges:** no-hint recall, listening and situational output that verify retention.

Test Phase 1 for 7 days before building the rest: does starting get quicker, do you come back more often, and do delayed recalls improve?

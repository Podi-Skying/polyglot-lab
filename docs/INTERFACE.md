# Interface principles

Agreed with Kai on 2026-12-02 after "too many features, users won't use them". The audience procrastinates, so every screen should make the next action obvious and everything else quiet.

## Navigation

Three places plus a gear, named for what you do there:

| Place | Routes | Holds |
| --- | --- | --- |
| 今天 Today | `/`, `/review/` | The next action, today's progress, today's tasks. Review opens from here. |
| 學習 Learn | `/materials/`, `/library/` | Materials and units; chunks, words and Mistake Bank (switch at the top). |
| 進度 Progress | `/stats/` | Weekly charts and the study log (incl. logging extra study). |
| ⚙ Gear | `/settings/`, `/languages/` | Settings and languages (switch at the top). |

Phone: three tabs at the bottom, gear top-right.

## Rules

1. **One primary action per screen.** Today: 開始學習 (or 加入教材 when there is nothing to practise). Review: 開始複習. Unit: the recall box.
2. **Show only what applies now.** The review prompt appears only when cards are due; library search and filters appear from 10 items; the mistakes "show resolved" toggle appears only when something is resolved.
3. **Secondary actions one level deeper.** Self-report, skip, re-plan and log extra study live in `⋯` menus; extra unit exercises (understand, extract, self-assess, history) and the unit text live in collapsible sections.
4. **Rows are tap targets.** A task row opens that task; no separate checkbox to hunt for.
5. **Plain, specific labels.** No step numbers, no page subtitles that repeat the title.
6. **Immediate feedback.** Buttons and links scale slightly on press (100 ms); under `prefers-reduced-motion` the scale is removed and transitions are instant.

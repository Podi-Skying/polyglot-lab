# Interface principles

Agreed with Kai on 2026-12-02 after "too many features, users won't use them". The audience procrastinates, so every screen should make the next action obvious and everything else quiet.

## Navigation

Four places plus a gear, named for what you do there (冒險 added 2026-12-02 for the card game):

| Place | Routes | Holds |
| --- | --- | --- |
| 今天 Today | `/`, `/review/` | The next action, today's progress, today's tasks. Review opens from here. |
| 冒險 Adventure | `/world/`, `/collection/`, `/train/`, `/boss/`, `/battle/`, `/grammar/` | World map (English / 日本語 tabs), card collection, card training, Boss Gate and battles, the Japanese Word Workshop (docs/JAPANESE_GRAMMAR.md). |
| 學習 Learn | `/materials/`, `/library/` | Materials and units; chunks, words and Mistake Bank (switch at the top). |
| 進度 Progress | `/stats/` | Weekly charts and the study log (incl. logging extra study). |
| ⚙ Gear | `/settings/`, `/languages/` | Settings and languages (switch at the top). |

Phone: the same five places as the sidebar (今日探索, 世界地圖, 單字卡冊, 學習, 成長紀錄) at the bottom, gear top-right (2026-12-03). Training, battles and workshop rounds (`/grammar/play/`) are focus screens: the tab bar is hidden and the screen has its own ✕ / leave.

## Look

Dark fantasy palette from Kai's design board (2026-12-02), used everywhere: cave blue `#0E1522`, rock `#1C2A3A`, slate `#3B4A59`, ivory `#F4EBDD`, dark gold `#EBC98F` (the one primary button per screen), lake teal `#8DC5C6`, lavender `#C6B3F0`, coral `#E39A9A`. Art is original inline SVG (`src/components/game/Art.tsx`): the cat explorer, the stone gate, the cave backdrop and the Forgotten Guardian. The guardian deliberately avoids a white horned mask, so it isn't mistaken for an existing game's character. No currencies are shown: numbers on screen must mean something. Headings use serif display faces (Cinzel for Latin, Noto Serif TC for Chinese, via `next/font`). The home board follows the design mock (2026-12-03): level/rank/EXP bar on top, the greeting over a wide cave scene, the main quest in a gold double frame (`OrnateFrame` in `src/components/game/Ornament.tsx`) overlapping the scene with a parchment button (`.btn-parchment`), portrait word cards with face-down slots that lead to discovery, a tall today tile, floating islands for the world map and the boss panel with its conditions. The sidebar uses the board's labels (今日探索, 世界地圖, 單字卡冊, 學習, 成長紀錄). Text over art always sits on a dark wash. Painted illustrations are Kai's original assets in `public/art/*.webp` (compressed; the PNG sources stay on Kai's machine): hero scene, cat explorer (explorer / levelup / rest), stone gate, the guardian, three islands, two region scenes, the card frame and five cat portraits chosen by word mood. The frame is tinted per mastery stage.

## Rules

1. **One primary action per screen.** Today: 開始學習 (or 加入教材 when there is nothing to practise). Review: 開始複習. Unit: the recall box.
2. **Show only what applies now.** The review prompt appears only when cards are due; library search and filters appear from 10 items; the mistakes "show resolved" toggle appears only when something is resolved.
3. **Secondary actions one level deeper.** Self-report, skip, re-plan and log extra study live in `⋯` menus; extra unit exercises (understand, extract, self-assess, history) and the unit text live in collapsible sections.
4. **Rows are tap targets.** A task row opens that task; no separate checkbox to hunt for.
5. **Plain, specific labels.** No step numbers, no page subtitles that repeat the title.
6. **Immediate feedback.** Buttons and links scale slightly on press (100 ms); under `prefers-reduced-motion` the scale is removed and transitions are instant.
7. **Answers are marked where they are.** After a choice, the right option turns teal with ✓ and a wrong pick turns coral with ✕ and a short shake; a typed answer's box does the same.
8. **Tap targets are at least 44 px tall**, text links included.
9. **Dialogs are modal.** Focus moves into the dialog, Tab stays inside, Escape closes it, the page behind doesn't scroll, and focus returns to what opened it (`src/hooks/useModal.ts`).
10. **A card nobody has answered yet goes to training, not review.** It isn't counted as due until its first answer.
11. **One language at a time.** Game names (regions, themes, bosses, sins, elements, topics) and preset language names follow the interface language (`useNames` in `src/lib/names.ts`; language names are swapped in `AppProvider`). The Chinese interface may add the English name as a subtitle; the English interface shows English only. Word meanings stay in Chinese because they are what the learner studies.
12. **The avatar is painted.** Sidebar, phone header and app icons use the cat's head cropped from Kai's `cat-explorer` art (`public/art/avatar-cat.webp`, `icon-192.png`, `icon-512.png`, `apple-icon.png`).

# 言葉の工房 · The Word Workshop (Japanese grammar)

Kai's grammar-game proposal (2026-12-03, reviewed at 84/100) turned into a
region of the existing site, not a separate game. Sentence Builder and Verb Forge
are one workshop; grammar points are cards on the same Leitner ladder as words.

## What maps onto what the site already has

| Proposal | Already on the site | Decision |
| --- | --- | --- |
| Mastery per grammar point (已接觸 → 熟練) | Lv.1–7 Leitner levels replayed from answers (`lib/cards/mastery.ts`) | **Reused.** Each grammar point is a card id `jg:<point>`; its level comes from `masteryFor`. The four labels are shown on top: 尚未學習 (no clean answer), 正在學習 Lv.1–2, 基本掌握 Lv.3–4, 熟練 Lv.5+. |
| Spaced review | Doubling intervals 1–64 days, wrong drops two levels | **Reused.** Due grammar cards make a review round of sentence tasks that use them, plus forge questions. |
| "Repeated use in different sentences" | Lv.5/6 need 1/2 application contexts | **Reused.** Sentence tasks are `application` answers with the task id as context, so a particle reaches Lv.5 only after being used right in real sentences. |
| EXP, fixing a mistake gives less | Verifiable EXP per card/skill/day; assisted answers +1 | **Reused.** A pass after a miss is stored as assisted: progress, never a first-time pass. Wrong answers cost nothing. |
| Answer records | `cardAttempts` table | **Reused.** No new table, no backup change; rows carry `activityType: "grammar_workshop"`. They count as Japanese chunk practice for the daily plan. |
| Mistake review | Mistake Bank on the review scheduler | **Reused.** A first-check miss saves one entry per task (updated in place): particle/conjugation → grammar, politeness → natural_expression, order → word_order. |
| Card metaphor | Word cards with levels | **Extended.** Four card kinds from the review: word tiles, particle chips, form dimensions, the situation card (listener + message). |
| Levels and unlocks | World map regions, quests, one main action | **Reused.** A Japanese side of the world map (English / 日本語 tabs); chapters open in order; the home main quest includes grammar reviews and the next chapter when Japanese is active. |
| Reading aloud | `useSpeech` (speaks inside the tap) | **Reused** with `ja-JP`. |

## Where it differs, and why

- **Rules, not answer keys.** English answers are exact-match with typo tolerance.
  Japanese uses its own checker (`lib/japanese/sentence.ts`): 飲みた vs 飲んだ is a
  grammar error, not a typo. Many answers are right: 私は may be left out or added,
  に or へ for a destination, and the middle blocks can be in any order.
- **Layered verdict.** grammar (particle vs. noun vs. verb frame, time vs. tense) →
  context (what the task asks, politeness for this listener) → natural (a note only:
  が for は, topic not first, 日曜日 without に). Only the first two fail a task.
  Word order is never scored: "closer to the verb = more emphasis" is not a rule.
- **Verbs by class + rule** (`lib/japanese/verbs.ts`): godan / ichidan / する / 来る,
  godan sound changes, 行く→行った, 帰る is godan (帰らない). The stem is not one block:
  飲ま・飲み・飲ん. The forge offers wrong-class stems (食べら, 帰) as traps.
- **Separate dimensions.** Polarity, tense (非過去 / 過去, not "present/future") and
  politeness are three toggles; the te-form is its own connecting form.
- **No boss yet.** The proposal's core loop is build → check → explain → revisit,
  not combat. A combined-situation boss can reuse the battle code later.

## Content (MVP, all original)

25 nouns, 13 verbs (full conjugation tables are the test fixtures), 9 particle
functions + politeness, tense and polarity cards, 8 forge forms, 17 tasks across
build / fix / choose. Data in `src/data/japanese.ts`.

| Chapter | Teaches | Clears when |
| --- | --- | --- |
| 1 句尾引擎 | verb last, は, を, politeness by listener | its 4 tasks passed |
| 2 助詞裝配 | に/へ, で place, と, に time, bare relative time, で means | its 6 tasks passed |
| 3 動詞鍛造 | verb class, ます/ません/ました/ませんでした, then ない/た/なかった/て | class + 4 polite forms answered cleanly |
| 4 情境對話 | tense, polarity, politeness together | its 7 tasks passed |

## Reading aids and audio (2026-12-03, Kai's second round)

- Kana (above) and romaji (below, Hepburn, particles as spoken: は wa, を o, へ e) switch on
  separately in a round; the choice is remembered in the browser (`lib/japanese/romaji.ts`).
- Word blocks can be dragged with mouse or touch: tray → sentence at any position, reorder
  inside the sentence, drag out to remove. Tapping still works as before.
- Read-aloud: the browser's ja-JP voice was silent on devices without a Japanese voice, so
  every line the workshop says (17 model sentences, 13 verbs × dictionary + 8 forms = 134
  clips, about 1 MB) is pre-recorded with **Kokoro-82M** (open-source, Apache 2.0, voice
  `jf_alpha`), from the kana reading so kanji are never misread. Clips are static files in
  `public/audio/ja/`; no API key, account or network service at run time. The browser voice
  stays as a fallback. Regenerate with `scripts/ja-audio-list.ts` + `scripts/ja_audio.py`
  when tasks or verbs change (a test fails if a line has no clip).

## Quiz language (2026-12-03, Kai's learning-method spec)

No Chinese inside a quiz. Everything on the /grammar/play screen is Japanese plus English whatever
the interface language: task prompts (`sayEn`), word-card glosses (`meaningEn`), lesson rules and
example translations (`ruleEn`, `exampleMeaningEn`), feedback, hints, forge rule steps and the
explanation saved to the Mistake Bank. `useQuizText()` (src/components/grammar/useQuizText.ts) gives
these components the English workshop strings. Grammar card names on the hub are shown in English
too. Chrome outside a quiz (hub headings, chapter blurbs, nav) keeps the interface language, as
agreed with the vocabulary thread. The Chinese fields in src/data/japanese.ts are no longer shown in
quizzes. A test fails if Chinese shows up in the quiz strings.

How the spec's Japanese question types map onto the workshop:

| Spec type | Workshop task |
| --- | --- |
| C11 particle cloze | Build and fix tasks: pick the particle after each noun |
| C12 conjugation cloze, verb forms | Verb Forge (class → stem + ending), live verb form in build tasks |
| S13/S14 sentence building, error correction | Build, fix and choose tasks |
| C15 dialogue context | The listener decides polite or plain form |
| C13 kana cloze, V05–V09 word ↔ English, C14 | Not built yet: these are vocabulary types for a Japanese word deck |

## Not built yet

- 名詞擴充鏈 (の) and 自由造句 (free production) chapters.
- Grammar cards in the card book, a combined-situation boss, workshop art
  (island, background, NPCs). The banner borrows `scene-archive` and the cat for now.

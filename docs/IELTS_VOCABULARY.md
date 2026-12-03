# IELTS vocabulary practice

Kai's IELTS vocabulary spec (2026-12-03, modelled on the Check → Build → Prove flow of
British Council's GEL vocabulary lists) is folded into the existing card system rather than
built as a second one. This file records what was reused, what changed and what waits.

Copyright: nothing from GEL or other IELTS material is copied: no word lists, definitions,
example sentences, questions, images or audio. Questions are built from Kai's own word list
(kept in the browser only), sentences written for this site, and the public dictionary
(dictionaryapi.dev, Wiktionary data, CC BY-SA, credited where shown).

## Already in place

| Spec | Site |
| --- | --- |
| Box 1–7, 1/2/4…64 days | Leitner Lv.1–7, derived from answers (`src/lib/cards/mastery.ts`) |
| Only due cards promote; promoted today isn't reviewed again today | Same: early answers don't count, the interval restarts on promotion |
| One record per answer | `cardAttempts` with skill, hint, reveal, time |
| Separate scores per ability | `scores.recognition / recall / listening / application / retention` |
| Topic lists | The seven sins (Kai's own grouping) and themes; no second list system |
| ~10-minute sessions | A training round (`TRAINING_ROUND` cards); daily quests and streak |
| Collocations, IPA, audio | Card fields; IPA from the dictionary; en-GB browser voice |

## Changed

- **Question types by stage** (`trainingQuestion`):
  - Check, first meeting, picking from 4: word → meaning, English definition → word, word → closest synonym.
  - Build, Lv.1–2, typed: meaning → word, sometimes with every other letter shown (`spellingPattern`).
  - Prove, Lv.3+, typed: meaning or English definition → word; Lv.4–5 the word in a sentence, rotating
    between the example sentence, the dictionary's example and the learner's collocations.
- **Only typed answers promote.** Picking from options is a check: a miss counts, a hit doesn't promote.
- **A miss** drops one level and brings the card back the next day; correct then restores the old level
  and interval (Kai's decision card, option C, 2026-12-03).
- **Dictionary facts on the card** (`Vocabulary.dictionary`): English definition, synonyms, antonyms and an
  example, looked up once per card (`src/lib/dictionary/enrich.ts`) when it is shown or about to be trained.
  A definition that contains the word itself is never used as a cue.

## Not built (and why)

| Spec item | Status |
| --- | --- |
| Picture matching | Needs a licensed picture per word; later, if ever |
| Word families / word forms | No free, reliable source of derived forms yet |
| Antonym questions | Kept as feedback only: Wiktionary antonyms are per sense, so a question could have two right answers |
| Collocation and preposition questions | Next: the learner's collocations are on the cards already |
| Reading cloze, paraphrasing, writing and speaking tasks | Need original passages; the materials area is where they'd go |
| Server database (PostgreSQL), accounts | Not used: data stays in the browser by design |

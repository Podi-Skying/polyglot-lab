# Seven-sins world and Leitner levels

The main world groups vocabulary under the seven sins. Each sin is a region with
its own colour, element and topics, and later its own boss.

| Sin | Character | Element | Topics |
| --- | --- | --- | --- |
| 傲慢 Pride | Lucifer | 光 Light | confidence, authority, judgement, argument |
| 嫉妒 Envy | Leviathan | 水 Water | comparison, desire, emotion, competition |
| 憤怒 Wrath | Samael | 火 Fire | conflict, criticism, resistance, strong feeling |
| 怠惰 Sloth | Belphegor | 土 Earth | inertia, efficiency, action, habit |
| 貪婪 Greed | Mammon | 金屬 Metal | wealth, trade, resources, profit |
| 暴食 Gluttony | Beelzebub | 冰 Ice | excess, appetite, consumption, satisfaction |
| 色慾 Lust | Asmodeus | 木 Wood | attraction, senses, charm, relationships |

Definitions live in `src/data/realms.ts` (`SINS`).

## Levels

Mastery is a Leitner box from Lv.1 to Lv.7, derived from recorded answers
(`src/lib/cards/mastery.ts`); nothing about the level is stored separately.

| Level | Name | Review interval |
| --- | --- | --- |
| 1 | 初識 | 1 day |
| 2 | 記憶 | 2 days |
| 3 | 熟悉 | 4 days |
| 4 | 穩定 | 8 days |
| 5 | 精通 | 16 days |
| 6 | 專家 | 32 days |
| 7 | 大師 | 64 days |

- A clean recall (no hint, answer not revealed) promotes a card only when it is
  due, that is on or after the last level change plus the interval. Early
  answers don't count.
- A wrong answer drops the card one level (never below 1) and brings it back the next day; correct then, it
  returns to its old level and interval, wrong again, it drops one more.
- Only typed answers and reviews promote. Picking from options is a first check: a miss counts, a hit doesn't promote.
- Lv.5 needs one application context (using the word in a sentence); Lv.6 needs two.
- The review queue's due date follows the level (`syncLeitnerDue`).

Rarity, if shown, is cosmetic and never affects levels.

## Import

The importer (`src/lib/import/leitner.ts`, opened from 單字卡冊 → 匯入單字表)
reads a Google Sheets CSV export or JSON. Imported words stay in the browser
only and are never committed to this public repository.

- Blank dates stay blank; they are never filled with today.
- A word without a sin is left unclassified (shown under 其他); no sin is guessed.
- Old levels and dates are kept as history (`legacy`) and are not trusted as the
  current level.
- Existing words are never overwritten; import is idempotent.
- Missing definitions can optionally be filled from dictionaryapi.dev
  (Wiktionary, CC BY-SA) and are marked 自動帶入.

## Re-test (placement)

An imported card starts as 待檢定 and stays out of the review queue until it is
placed. Its first recall after import places it: correct returns it to its old
level, at most Lv.4; wrong starts it at Lv.1. Re-tests go one sin at a time from
Pride, ten cards a round and about twenty a day (`PLACEMENT_ROUND`,
`PLACEMENT_DAILY`).

## Pronunciation

The card shows IPA, a UK recording from Wiktionary when there is one (otherwise
the browser's en-GB voice), and a link to the Cambridge Dictionary page. Cambridge
is linked to, never scraped or embedded.

## Sin bosses (next)

Gate: 10 cards collected in the sin, 5 of them at Lv.3 or above. The battle is
four phases worth 100 points, with 80 to pass. Gate progress is shown now; the
battles are not built yet.

## CEFR levels

Every English card shows its CEFR level (A1–C2) next to its Leitner level, and the card book can filter
and sort by it. Levels come from two open lists, built into `public/data/cefr-en.json` by
`scripts/build_cefr.py`: the CEFR-J Wordlist 1.5 (A1–B2, Tono Laboratory, TUFS; free with citation) and the
Octanove C1/C2 profile (CC BY-SA 4.0). Credits in `public/data/CEFR-SOURCES.md`; Cambridge's English
Vocabulary Profile is not used. A word matches when it is listed (by its part of speech where levels
differ) or is a regular inflection of a listed word (plural, -ed, -ing). Derived words (arrogance from
arrogant) and words in neither list show "未收錄 / Not listed": no level is guessed. Matching runs in the
browser, so imported word lists never leave it.

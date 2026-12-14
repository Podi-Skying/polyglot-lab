import { getDB, type PolyglotDB } from "@/lib/db";
import { saveVocabulary } from "@/lib/db/learning";
import { nowIso } from "@/lib/dates";
import { localProgressChanged } from "@/lib/storage/localProgress";
import {
  FALSE_FRIENDS,
  PATTERNS,
  PATTERN_PER_SESSION,
  PATTERN_WORKED,
  PATTERN_ZH,
  filledClue,
  patternCardId,
  patternTheme,
  kidPairs,
  levelTwo,
  type Pattern,
  type PatternExample,
} from "@/data/patterns";
import type { Vocabulary } from "@/types";

/**
 * The Pattern Workshop's record (P16): which words were worked out from a rule on first sight, and how the
 * learner did at telling real families from look-alikes. Kept in this browser and synced (localProgress);
 * the words themselves are cards in the database.
 */
export interface PatternGuess {
  /** patternCardId of the word, or `ff-<a>-<b>` for a family-or-lookalike question. */
  id: string;
  correct: boolean;
  at: string;
}

export interface PatternProgress {
  guesses: PatternGuess[];
}

export const PATTERN_STORE = "polyglot.patterns.v1";

export function loadPatternProgress(): PatternProgress {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(PATTERN_STORE);
    const p = raw ? (JSON.parse(raw) as Partial<PatternProgress>) : {};
    return { guesses: Array.isArray(p.guesses) ? p.guesses.filter((g) => g && typeof g.id === "string") : [] };
  } catch {
    return { guesses: [] };
  }
}

/** Only the first answer to a question counts: after that it isn't unseen any more. */
export function recordPatternGuess(p: PatternProgress, id: string, correct: boolean): PatternProgress {
  if (p.guesses.some((g) => g.id === id)) return p;
  const next = { guesses: [...p.guesses, { id, correct, at: nowIso() }] };
  try {
    localStorage.setItem(PATTERN_STORE, JSON.stringify(next));
    localProgressChanged();
  } catch {
    /* storage full or blocked: the guess just isn't kept */
  }
  return next;
}

const isFamilyQuestion = (g: PatternGuess) => g.id.startsWith("ff-");

/** First-sight accuracy for words worked out with a rule, and for family-or-lookalike questions. */
export function patternStats(p: PatternProgress) {
  const rate = (xs: PatternGuess[]) => (xs.length ? Math.round((100 * xs.filter((x) => x.correct).length) / xs.length) : null);
  const words = p.guesses.filter((g) => !isFamilyQuestion(g));
  const family = p.guesses.filter(isFamilyQuestion);
  return { total: words.length, correct: words.filter((g) => g.correct).length, rate: rate(words), familyTotal: family.length, familyRate: rate(family) };
}

/** The card for an example's word if the learner already has one: the workshop's own, or the same word from elsewhere. */
export function cardFor(pattern: Pattern, e: PatternExample, cards: Vocabulary[]): Vocabulary | undefined {
  const id = patternCardId(pattern, e);
  const text = e.to.toLowerCase();
  return cards.find((c) => c.id === id) ?? cards.find((c) => c.languageId === "lang-en" && c.word.trim().toLowerCase() === text);
}

/** "Same family, or only look alike?": one question in a session. */
export interface FamilyQuestion {
  id: string;
  a: string;
  b: string;
  answer: "family" | "lookalike" | "meaning-only";
  truth: string;
}

export interface PatternSession {
  worked: PatternExample[];
  predict: PatternExample[];
  /** The pattern's first session: the rule stays on screen while guessing. */
  first: boolean;
  /** Two family-or-lookalike questions: one real pair from this rule, one false friend. */
  family: FamilyQuestion[];
  left: number;
}

const ffId = (a: string, b: string) => `ff-${[a, b].map((w) => w.toLowerCase()).sort().join("-")}`;

/**
 * The next session of a pattern: worked examples first (first session only), then new words to work out,
 * at most PATTERN_PER_SESSION in all; then one real pair and one false friend to sort. The false friend is
 * the first one not yet answered (cycling once all are), so each session shows a different one.
 */
export function planPatternSession(pattern: Pattern, cards: Vocabulary[], progress: PatternProgress, flip = Math.random() < 0.5): PatternSession {
  const list = levelTwo(pattern);
  const fresh = list.filter((e) => !cardFor(pattern, e, cards));
  const first = fresh.length === list.length;
  const worked = first ? list.slice(0, PATTERN_WORKED) : [];
  const predict = fresh.filter((e) => !worked.includes(e)).slice(0, PATTERN_PER_SESSION - worked.length);

  const asked = new Set(progress.guesses.map((g) => g.id));
  const friend = FALSE_FRIENDS.find((f) => !asked.has(ffId(f.a, f.b))) ?? FALSE_FRIENDS[progress.guesses.filter(isFamilyQuestion).length % FALSE_FRIENDS.length]!;
  const session = [...worked, ...predict];
  // The real pair is one the learner hasn't met yet, so it is judged with the rule, not remembered; once
  // every word has been met, the session's last one. Only word families have a "same root" pair to show.
  const unseen = fresh.filter((e) => !session.includes(e));
  const real = pattern.layer === "word-family" ? (unseen[0] ?? session.at(-1)) : undefined;
  const family: FamilyQuestion[] = [];
  if (real) family.push({ id: ffId(real.from, real.to), a: real.from, b: real.to, answer: "family", truth: `${real.from} and ${real.to} share one root: ${pattern.title}.` });
  family.push({ id: ffId(friend.a, friend.b), a: friend.a, b: friend.b, answer: friend.kind, truth: friend.truth });
  if (flip) family.reverse();

  return { worked, predict, first, family, left: fresh.length - worked.length - predict.length };
}

/** Make the session's words into cards (or tag the learner's own card with the pattern). Returns the card ids. */
export async function addPatternCards(pattern: Pattern, examples: PatternExample[], today: string, db: PolyglotDB = getDB()): Promise<string[]> {
  const ids: string[] = [];
  const theme = patternTheme(pattern);
  for (const e of examples) {
    const all = await db.vocabulary.where("languageId").equals("lang-en").toArray();
    const have = cardFor(pattern, e, all);
    if (have) {
      if (!have.themeIds?.includes(theme)) await db.vocabulary.update(have.id, { themeIds: [...(have.themeIds ?? []), theme], updatedAt: nowIso() });
      ids.push(have.id);
      continue;
    }
    ids.push(
      await saveVocabulary(
        {
          id: patternCardId(pattern, e),
          languageId: "lang-en",
          word: e.to,
          translation: PATTERN_ZH[e.to] ?? "",
          exampleSentence: filledClue(e),
          category: pattern.layer === "word-family" && !pattern.id.startsWith("vowel-") ? "academic" : "everyday",
          source: `Pattern Workshop · ${pattern.title}`,
          themeIds: [theme],
          // The pattern itself is the memory hook: "cardiac ← heart (c → h)".
          mnemonic: `${e.to} ← ${e.from} (${pattern.title})`,
          // The workshop's own definition, written for the sense the rule teaches. An empty sense list marks
          // the card as looked up, so a dictionary's first sense ("canine": a member of Caninae) never replaces it.
          dictionary: { checkedAt: nowIso(), definition: e.gloss, senses: [] },
        },
        today,
        db,
      ),
    );
  }
  return ids;
}

/** A pattern is mastered when every word is a card at Lv.4 or higher (eight days between reviews). */
export const MASTERED_LEVEL = 4;

export function patternState(pattern: Pattern, cards: Vocabulary[], levelOf: (id: string) => number | undefined) {
  const held = pattern.examples.map((e) => cardFor(pattern, e, cards)).filter((c): c is Vocabulary => !!c);
  const levels = held.map((c) => levelOf(c.id) ?? 1);
  const has = (e: PatternExample) => !!cardFor(pattern, e, cards);
  const kids = kidPairs(pattern);
  const two = levelTwo(pattern);
  return {
    cards: held,
    started: held.length > 0,
    complete: held.length === pattern.examples.length,
    mastered: held.length === pattern.examples.length && levels.every((l) => l >= MASTERED_LEVEL),
    atLevel: levels.filter((l) => l >= MASTERED_LEVEL).length,
    /** Level 1 (pictures): every pair is a card. A pattern with no level 1 counts it as done. */
    kidDone: kids.every(has),
    kidHave: kids.filter(has).length,
    twoDone: two.every(has),
    twoHave: two.filter(has).length,
  };
}

/** Level 1's "real family or look-alike?" round: two false friends a child can picture, and one real pair. */
export const KID_FALSE_FRIENDS = ["rest|rust", "sun|summer", "glue|clue", "big|bag"];

/** Picture words with a second real relative among the other rules' known words: never a wrong option. */
const ALSO_FAMILY: Record<string, string[]> = { centipede: ["hundred"], tripod: ["foot"] };

export interface KidSession {
  pairs: PatternExample[];
  /** For each pair, three known words to choose from: its own and two from other rules. */
  options: string[][];
  family: FamilyQuestion[];
}

/** One picture-level session: all of the pattern's picture pairs (two or three), then two family questions. */
export function planKidSession(pattern: Pattern, progress: PatternProgress, rand: () => number = Math.random): KidSession {
  const pairs = kidPairs(pattern);
  const pool = [...new Set(PATTERNS.filter((p) => p.id !== pattern.id).flatMap((p) => kidPairs(p).map((e) => e.from.toLowerCase())))];
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)]!;
  const shuffle = <T,>(xs: T[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  };
  const own = new Set(pairs.map((e) => e.from.toLowerCase()));
  const options = pairs.map((e) => {
    const also = new Set(ALSO_FAMILY[e.to.toLowerCase()] ?? []);
    const others = shuffle(pool.filter((w) => !own.has(w) && !also.has(w))).slice(0, 2);
    return shuffle([e.from.toLowerCase(), ...others]);
  });
  const asked = new Set(progress.guesses.map((g) => g.id));
  const friends = KID_FALSE_FRIENDS.map((k) => FALSE_FRIENDS.find((f) => `${f.a}|${f.b}` === k)!);
  const friend = friends.find((f) => !asked.has(ffId(f.a, f.b))) ?? pick(friends);
  const real = pick(pairs);
  const family: FamilyQuestion[] = shuffle([
    { id: ffId(real.from, real.to), a: real.from, b: real.to, answer: "family", truth: real.kid!.say },
    { id: ffId(friend.a, friend.b), a: friend.a, b: friend.b, answer: "lookalike", truth: friend.zh },
  ]);
  return { pairs, options, family };
}

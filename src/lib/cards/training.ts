import type { CardActivity, CardSkill, Vocabulary } from "@/types";
import { blankOut } from "./answer";
import { shuffle } from "./battle";
import { nextSkillFor, type CardMastery } from "./mastery";

/** One training question about one card (spec §6.1). */
export interface TrainingQuestion {
  id: string;
  cardId: string;
  skill: CardSkill;
  activity: CardActivity;
  /** recognition/listening: pick the meaning. recall/application: type the word. */
  kind: "choose" | "type";
  /**
   * How the question asks (docs/IELTS_VOCABULARY.md):
   * meaning — word → Chinese meaning (or Chinese → word when typed); definition — English definition → word;
   * synonym — word → the closest word in meaning; spelling — Chinese cue with some letters shown;
   * sentence — the word in a sentence.
   */
  variant: "meaning" | "definition" | "synonym" | "spelling" | "sentence";
  /** English definition shown as the cue (definition variants). */
  prompt?: string;
  /** The word with letters hidden, e.g. "p_l_cy" (spelling). */
  pattern?: string;
  /** Word shown (recognition) or spoken (listening). */
  word?: string;
  /** Prompt sentence with ______ (application). */
  sentence?: string;
  sentenceTranslation?: string;
  /** Chinese cue (recall). */
  meaning?: string;
  partOfSpeech?: string;
  options?: { cardId: string; label: string }[];
  accepted: string[];
}

const formsOf = (c: Vocabulary) => [c.word];

/** Hide every other letter after the first, keeping spaces and hyphens: "policy" → "p_l_c_". */
export function spellingPattern(word: string): string {
  let n = 0;
  return [...word]
    .map((ch, i) => {
      if (!/[a-z]/i.test(ch)) return ch;
      n++;
      return i === 0 || n % 2 === 1 ? ch : "_";
    })
    .join("");
}

/** A definition that doesn't give the word away. */
function usableDefinition(card: Vocabulary): string | undefined {
  const d = card.dictionary?.definition;
  if (!d || d.length > 220) return undefined;
  const stem = card.word.toLowerCase().slice(0, Math.max(4, card.word.length - 2));
  return d.toLowerCase().includes(stem) ? undefined : d;
}

const pickOne = <T,>(list: T[], rand: () => number): T => list[Math.floor(rand() * list.length) % list.length];

/**
 * Choose the question that moves this card forward, in three stages (docs/IELTS_VOCABULARY.md):
 * Check on the first meeting (pick the meaning, the word for an English definition, or a synonym),
 * Build at Levels 1–2 (type the word from its meaning, sometimes with every other letter shown),
 * Prove from Level 3 (type it from the meaning or an English definition, then use it in sentences).
 * Recognition becomes a listening question when the browser can speak and the card is already known.
 * Application falls back to recall when no sentence holds the word.
 */
export function trainingQuestion(
  card: Vocabulary,
  mastery: CardMastery | undefined,
  pool: Vocabulary[],
  opts: { canSpeak?: boolean; delayed?: boolean; rand?: () => number } = {},
): TrainingQuestion {
  const rand = opts.rand ?? Math.random;
  const skill = mastery ? nextSkillFor(mastery) : "recognition";
  const level = mastery?.level ?? 1;
  const base = { cardId: card.id, accepted: formsOf(card), partOfSpeech: card.partOfSpeech };
  const others = pool.filter((p) => p.id !== card.id && p.word.toLowerCase() !== card.word.toLowerCase());
  const options = () =>
    shuffle(
      [card, ...shuffle(others.filter((p) => p.translation !== card.translation), rand).slice(0, 3)],
      rand,
    ).map((c) => ({ cardId: c.id, label: c.translation }));

  if (skill === "application") {
    // An example sentence, the dictionary's example, or one of the learner's own collocations that contains the word.
    const sources = [card.exampleSentence, card.dictionary?.example, ...(card.collocations ?? [])];
    // Rotate among the sentences that hold the word, so Levels 5 and 6 can see it used in different ones.
    const usable = sources.map((x, i) => (x && blankOut(x, formsOf(card)) ? i : -1)).filter((i) => i >= 0);
    const i = usable.length ? pickOne(usable, rand) : -1;
    if (i >= 0)
      return {
        ...base,
        // The example sentence keeps its old id, so answers recorded before stay the same context.
        id: i === 0 ? `train-${card.id}-a` : `train-${card.id}-a${i}`,
        skill: "application",
        activity: "sentence_application",
        kind: "type",
        variant: "sentence",
        sentence: blankOut(sources[i]!, formsOf(card))!,
        sentenceTranslation: i === 0 ? card.exampleTranslation : undefined,
      };
  }
  if (skill === "recall" || skill === "application") {
    const recall = { ...base, skill: "recall" as const, activity: (opts.delayed ? "delayed_review" : "recall") as TrainingQuestion["activity"], kind: "type" as const };
    const definition = usableDefinition(card);
    const ways: TrainingQuestion["variant"][] = ["meaning"];
    if (!mastery?.needsPlacement) {
      if (level <= 2 && card.word.length >= 5 && /^[a-z][a-z' -]*$/i.test(card.word)) ways.push("spelling");
      if (level >= 3 && definition) ways.push("definition");
    }
    const way = pickOne(ways, rand);
    if (way === "spelling")
      return { ...recall, id: `train-${card.id}-s`, activity: "spelling", variant: "spelling", meaning: card.translation, pattern: spellingPattern(card.word) };
    if (way === "definition") return { ...recall, id: `train-${card.id}-d`, variant: "definition", prompt: definition };
    return { ...recall, id: `train-${card.id}-r`, variant: "meaning", meaning: card.translation };
  }
  if (opts.canSpeak && mastery && mastery.attempts > 0 && mastery.scores.listening < 50) {
    return { ...base, id: `train-${card.id}-l`, skill: "listening", activity: "listening", kind: "choose", variant: "meaning", word: card.word, options: options() };
  }

  // Check: a first look, three ways.
  const recognition = { ...base, skill: "recognition" as const, activity: "recognition" as const, kind: "choose" as const };
  const definition = usableDefinition(card);
  const synonym = card.dictionary?.synonyms?.find((w) => !others.some((o) => o.word.toLowerCase() === w));
  const ways: TrainingQuestion["variant"][] = ["meaning"];
  if (definition && others.length >= 3) ways.push("definition");
  if (synonym && others.length >= 3) ways.push("synonym");
  const way = pickOne(ways, rand);
  if (way === "definition") {
    const pickFrom = others.filter((o) => o.partOfSpeech && o.partOfSpeech === card.partOfSpeech);
    const distract = shuffle(pickFrom.length >= 3 ? pickFrom : others, rand).slice(0, 3);
    return {
      ...recognition,
      id: `train-${card.id}-gd`,
      variant: "definition",
      prompt: definition,
      options: shuffle([card, ...distract], rand).map((c) => ({ cardId: c.id, label: c.word })),
    };
  }
  if (way === "synonym") {
    const near = new Set([card.word.toLowerCase(), ...(card.dictionary?.synonyms ?? [])]);
    const distract = shuffle(
      others.filter((o) => !near.has(o.word.toLowerCase()) && !(o.dictionary?.synonyms ?? []).includes(card.word.toLowerCase())),
      rand,
    ).slice(0, 3);
    if (distract.length === 3)
      return {
        ...recognition,
        id: `train-${card.id}-gs`,
        variant: "synonym",
        word: card.word,
        options: shuffle([{ cardId: card.id, label: synonym! }, ...distract.map((c) => ({ cardId: c.id, label: c.word }))], rand),
      };
  }
  return { ...recognition, id: `train-${card.id}-g`, variant: "meaning", word: card.word, options: options() };
}

/**
 * A short round: weakest cards first (spec §12.3: due and shaky before new),
 * so a five-minute session always works on what is closest to slipping.
 */
export function pickTrainingCards(cards: Vocabulary[], mastery: Map<string, CardMastery>, size: number, dueIds: Set<string> = new Set()): Vocabulary[] {
  const key = (c: Vocabulary) => {
    const m = mastery.get(c.id);
    // Re-tests first (an imported card waits for one), then due and missed cards, then the lowest levels.
    return (m?.needsPlacement ? -20 : 0) + (dueIds.has(c.id) || m?.shaky ? -10 : 0) + (m?.level ?? 0);
  };
  return [...cards].sort((a, b) => key(a) - key(b)).slice(0, size);
}

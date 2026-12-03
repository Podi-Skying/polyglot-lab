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

/**
 * Choose the question that moves this card forward. Recognition becomes a
 * listening question when the browser can speak and the card is already known.
 * Application falls back to recall when the card has no usable example sentence.
 */
export function trainingQuestion(
  card: Vocabulary,
  mastery: CardMastery | undefined,
  pool: Vocabulary[],
  opts: { canSpeak?: boolean; delayed?: boolean; rand?: () => number } = {},
): TrainingQuestion {
  const rand = opts.rand ?? Math.random;
  const skill = mastery ? nextSkillFor(mastery) : "recognition";
  const base = { cardId: card.id, accepted: formsOf(card), partOfSpeech: card.partOfSpeech };
  const options = () =>
    shuffle(
      [card, ...shuffle(pool.filter((p) => p.id !== card.id && p.translation !== card.translation), rand).slice(0, 3)],
      rand,
    ).map((c) => ({ cardId: c.id, label: c.translation }));

  if (skill === "application") {
    // An example sentence, or one of the learner's own collocations that contains the word.
    const sentence = [card.exampleSentence, ...(card.collocations ?? [])].map((x) => (x ? blankOut(x, formsOf(card)) : null)).find(Boolean) ?? null;
    if (sentence)
      return {
        ...base,
        id: `train-${card.id}-a`,
        skill: "application",
        activity: "sentence_application",
        kind: "type",
        sentence,
        sentenceTranslation: card.exampleTranslation,
      };
  }
  if (skill === "recall" || skill === "application") {
    return {
      ...base,
      id: `train-${card.id}-r`,
      skill: "recall",
      activity: opts.delayed ? "delayed_review" : "recall",
      kind: "type",
      meaning: card.translation,
    };
  }
  if (opts.canSpeak && mastery && mastery.attempts > 0 && mastery.scores.listening < 50) {
    return { ...base, id: `train-${card.id}-l`, skill: "listening", activity: "listening", kind: "choose", word: card.word, options: options() };
  }
  return { ...base, id: `train-${card.id}-g`, skill: "recognition", activity: "recognition", kind: "choose", word: card.word, options: options() };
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

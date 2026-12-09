import type { Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";
import type { PassageGap, TrainingQuestion } from "@/lib/cards/training";
import { passageSegments } from "@/data/clozePassages";
import { jaPassagesForKey } from "@/data/jaPassages";
import { jaCardId, jaKeyOf, jaWord } from "@/data/japaneseVocab";
import { acceptedForms } from "./vocab";

/**
 * A Japanese workshop word in its passage (data/jaPassages.ts), for the workshop's typed context question
 * and the daily review (Kai, 2026-12-09). A gap for the card asked and for each other word of the passage
 * the learner has answered before; words not met yet stay printed. At Level 1–2 a card's English meaning
 * is listed as a hint (never Chinese). Null when the card has no passage.
 */
export function jaPassage(
  cardId: string,
  cards: Vocabulary[],
  mastery: Map<string, CardMastery>,
  rand: () => number = Math.random,
): NonNullable<TrainingQuestion["passage"]> | null {
  const key = jaKeyOf(cardId);
  const list = key ? jaPassagesForKey(key) : [];
  if (!list.length) return null;
  const x = list[Math.floor(rand() * list.length) % list.length];
  const have = new Set(cards.map((c) => c.id));
  const gaps: PassageGap[] = [];
  const printed: string[] = [];
  x.gaps.forEach((gap, i) => {
    const id = jaCardId(gap.key);
    const m = mastery.get(id);
    if (id === cardId || (have.has(id) && m && m.attempts > 0)) {
      const w = jaWord(gap.key);
      gaps.push({
        cardId: id,
        answer: gap.answer,
        accepted: acceptedForms(gap.answer, gap.kana),
        reading: gap.kana,
        ...(gap.alts ? { alts: gap.alts } : {}),
        ...((m?.level ?? 1) <= 2 && w ? { hint: w.meaningEn } : {}),
        skill: "recall",
        activity: "sentence_application",
      });
      printed[i] = "";
    } else printed[i] = gap.answer;
  });
  let n = 0;
  const merged: (string | number)[] = [];
  for (const part of passageSegments(x.text)) {
    const piece = typeof part === "number" ? (printed[part] ? printed[part] : n++) : part;
    const last = merged.at(-1);
    if (typeof piece === "string" && typeof last === "string") merged[merged.length - 1] = last + piece;
    else merged.push(piece);
  }
  return { segments: merged, gaps };
}

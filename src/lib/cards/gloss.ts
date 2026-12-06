import type { Vocabulary } from "@/types";
import { definitionOf } from "@/lib/cards/training";

const CJK = /[぀-ヿ㐀-鿿豈-﫿]/;

export const isEnglishCard = (card: Pick<Vocabulary, "languageId">) => card.languageId === "lang-en";

/**
 * The meaning line shown under a word. English is explained in English, never with a Chinese translation:
 * the game's own definition (theme and IELTS pool words), then the dictionary's (in the card's part of speech), then the card's own
 * meaning only when it is itself English. Other languages keep their translation.
 */
export function glossOf(card: Vocabulary): string | undefined {
  if (!isEnglishCard(card)) return card.translation;
  return definitionOf(card) ?? (card.translation && !CJK.test(card.translation) ? card.translation : undefined);
}

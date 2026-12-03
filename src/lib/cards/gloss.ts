import type { Vocabulary } from "@/types";
import { THEMES } from "@/data/realms";
import { definitionOf } from "@/lib/cards/training";

const CJK = /[぀-ヿ㐀-鿿豈-﫿]/;

/** Theme words carry their own short English definition; cards made from them did not store it. */
const THEME_DEFINITIONS = new Map(THEMES.filter((t) => t.languageCode === "en").flatMap((t) => t.words.map((w) => [w.word.toLowerCase(), w.definition] as const)));

export const isEnglishCard = (card: Pick<Vocabulary, "languageId">) => card.languageId === "lang-en";

/**
 * The meaning line shown under a word. English is explained in English, never with a Chinese translation:
 * the theme's own definition, then the dictionary's (in the card's part of speech), then the card's own
 * meaning only when it is itself English. Other languages keep their translation.
 */
export function glossOf(card: Vocabulary): string | undefined {
  if (!isEnglishCard(card)) return card.translation;
  return THEME_DEFINITIONS.get(card.word.trim().toLowerCase()) ?? definitionOf(card) ?? (card.translation && !CJK.test(card.translation) ? card.translation : undefined);
}

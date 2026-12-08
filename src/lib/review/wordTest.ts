import type { Vocabulary } from "@/types";
import { glossOf, isEnglishCard } from "@/lib/cards/gloss";
import { JA_WORDS, jaKeyOf } from "@/data/japaneseVocab";
import { acceptedForms, normalizeJa } from "@/lib/japanese/vocab";
import { synonymsOf } from "@/data/synonyms";

const CJK = /[㐀-鿿豈-﫿]/;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export interface WordTest {
  /** What the word means, in the language the quiz rules allow (English for both languages). */
  cue?: string;
  /** The card's example with the word blanked out. */
  sentence?: string;
}

/** The example with the word replaced by a gap, or nothing if the word isn't in it as written. */
function blank(card: Vocabulary): string | undefined {
  const ex = card.exampleSentence?.trim();
  if (!ex) return undefined;
  const w = card.word.trim();
  if (isEnglishCard(card)) {
    const re = new RegExp(`\\b${esc(w)}\\b`, "i");
    return re.test(ex) ? ex.replace(re, "_____") : undefined;
  }
  return ex.includes(w) ? ex.replace(w, "_____") : undefined;
}

/**
 * A review of a word card is a test, not a self-rating: the learner sees what the word means (and its
 * sentence with a gap) and types the word. English cues are English; Japanese cues are the workshop's
 * English meaning, never Chinese. Null when the card has nothing to test from.
 */
export function wordTest(card: Vocabulary): WordTest | null {
  let cue: string | undefined;
  if (isEnglishCard(card)) cue = glossOf(card);
  else {
    const key = jaKeyOf(card.id);
    cue = (key && JA_WORDS.find((w) => w.key === key)?.meaningEn) || (card.translation && !CJK.test(card.translation) ? card.translation : undefined);
  }
  const sentence = blank(card);
  if (!cue && !sentence) return null;
  return { cue, sentence };
}

const normEn = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").trim().replace(/^[\s.,;:!?"]+|[\s.,;:!?"]+$/g, "");

/** Another word that fits the card's meaning and sentence (data/synonyms.ts): right, but not the card's word. */
export function isSynonymAnswer(card: Vocabulary, input: string): boolean {
  if (!isEnglishCard(card)) return false;
  const v = normEn(input);
  return !!v && v !== normEn(card.word) && synonymsOf(card.word).includes(v);
}

export function checkWord(card: Vocabulary, input: string): boolean {
  if (isEnglishCard(card)) return !!normEn(input) && normEn(input) === normEn(card.word);
  const forms = new Set([...acceptedForms(card.word, card.pronunciation ?? card.word), normalizeJa(card.word)]);
  const v = normalizeJa(input);
  return !!v && forms.has(v);
}

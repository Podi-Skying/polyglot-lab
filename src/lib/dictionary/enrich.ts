import type { Vocabulary } from "@/types";
import { getDB } from "@/lib/db";
import { lookupWord } from "./index";

/** An English card the dictionary hasn't been asked about yet (or was asked before senses per part of speech were kept). */
export const needsLookup = (v: Vocabulary) => v.languageId === "lang-en" && (!v.dictionary || v.dictionary.senses === undefined);

/**
 * Look a card up once and keep what the dictionary knows on it: IPA (when the card has none), an English
 * definition, synonyms, antonyms and an example sentence. Offline or a network error leaves the card as it
 * was so it is tried again later; "found nothing" is kept, so the word isn't asked about again.
 */
export async function enrichCard(v: Vocabulary, signal?: AbortSignal): Promise<Vocabulary | null> {
  if (!needsLookup(v)) return null;
  const entry = await lookupWord(v.word, signal);
  if (signal?.aborted) return null;
  if (entry === null && typeof navigator !== "undefined" && !navigator.onLine) return null;
  const patch: Partial<Vocabulary> = {
    dictionary: {
      checkedAt: new Date().toISOString(),
      ...(entry?.definition ? { definition: entry.definition } : {}),
      ...(entry?.synonyms ? { synonyms: entry.synonyms } : {}),
      ...(entry?.antonyms ? { antonyms: entry.antonyms } : {}),
      ...(entry?.example ? { example: entry.example } : {}),
      senses: entry?.senses ?? [],
    },
    ...(v.pronunciation === undefined ? { pronunciation: entry?.phonetic ?? "" } : {}),
  };
  await getDB().vocabulary.update(v.id, patch);
  return { ...v, ...patch };
}

/** Enrich several cards, three at a time, quietly. */
export async function enrichCards(cards: Vocabulary[], signal?: AbortSignal): Promise<void> {
  const queue = cards.filter(needsLookup);
  const worker = async () => {
    for (let v = queue.shift(); v && !signal?.aborted; v = queue.shift()) await enrichCard(v, signal);
  };
  await Promise.all([worker(), worker(), worker()]);
}

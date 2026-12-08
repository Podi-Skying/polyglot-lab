import type { Vocabulary } from "@/types";
import { getDB } from "@/lib/db";
import type { CardMastery } from "@/lib/cards/mastery";
import { glossOf } from "@/lib/cards/gloss";
import { discoverItem } from "@/lib/db/cards";
import { saveVocabulary } from "@/lib/db/learning";
import { lookupWord } from "@/lib/dictionary";
import { findHeadword, wordCardFrom } from "@/lib/dictionary/headword";
import { isPhrase, judgeWord, loadPriority, savePriority, withPriority } from "@/lib/mailbox";
import { addSchemaCards } from "@/lib/schemas";
import { findSchemaPhrase, type Schema, type SchemaPhrase } from "@/data/schemas";
import type { DiscoveryItem } from "@/lib/cards/discovery";

/**
 * What an underlined word or phrase from the Reading Room becomes. Sorted like the word mailbox: a card the
 * learner already has, an IELTS pool word, a Schema Workshop phrase, or something new (looked up in the
 * dictionary; a phrase the dictionary doesn't know gets a meaning the learner writes).
 */
export type MarkFind =
  | { kind: "learned" | "waiting"; card: Vocabulary; definition?: string }
  | { kind: "bank"; item: DiscoveryItem; definition: string }
  | { kind: "schema"; schema: Schema; phrase: SchemaPhrase; definition: string }
  | { kind: "new"; text: string; phrase: boolean };

export function sortMark(text: string, vocabulary: Vocabulary[], mastery: Map<string, CardMastery>): MarkFind {
  const schema = findSchemaPhrase(text);
  const v = judgeWord(text, vocabulary, mastery);
  if (v.kind === "learned" || v.kind === "waiting") return { kind: v.kind, card: v.card, definition: glossOf(v.card) };
  if (schema) return { kind: "schema", schema: schema.schema, phrase: schema.phrase, definition: schema.phrase.definition };
  if (v.kind === "bank") return { kind: "bank", item: v.item, definition: v.item.word.definition };
  return { kind: "new", text, phrase: isPhrase(text) };
}

/** The dictionary's English meaning of a new word or phrase, and the form the card is made for. */
export async function lookUpNew(text: string, phrase: boolean) {
  if (phrase) {
    const e = await lookupWord(text).catch(() => null);
    return { head: text, entry: e };
  }
  return findHeadword(text).catch(() => ({ head: text, entry: null }));
}

async function sameWord(word: string, languageId: string): Promise<string | null> {
  const w = word.trim().toLowerCase();
  const hit = await getDB()
    .vocabulary.where("languageId")
    .equals(languageId)
    .filter((v) => v.word.trim().toLowerCase() === w)
    .first();
  return hit?.id ?? null;
}

/**
 * Make (or find) the card and put it first in the priority list. `meaning` is the definition shown to the
 * learner (the dictionary's, or their own for a phrase); `sentence` is the article's sentence.
 */
export async function addMark(
  find: MarkFind,
  opts: { languageId: string; today: string; sentence: string; source: string; meaning?: string; head?: string; entry?: Parameters<typeof wordCardFrom>[1] | null; mnemonic?: string },
): Promise<string | null> {
  let id: string | null = null;
  if (find.kind === "learned") return find.card.id;
  if (find.kind === "waiting") id = find.card.id;
  else if (find.kind === "bank") id = await discoverItem(find.item, opts.languageId, opts.today);
  else if (find.kind === "schema") id = (await addSchemaCards(find.schema, [find.phrase], opts.today))[0] ?? null;
  else if (find.kind !== "new") return null;
  else if ((id = await sameWord(opts.head ?? find.text, opts.languageId))) {
    /* already a card (another underline of the same word, or the same dictionary form) */
  }
  else if (!find.phrase && opts.entry?.definition) {
    id = await saveVocabulary(wordCardFrom(opts.head ?? find.text, opts.entry, opts.languageId, opts.source, { exampleSentence: opts.sentence, mnemonic: opts.mnemonic }), opts.today);
  } else if (opts.meaning?.trim()) {
    const meaning = opts.meaning.trim().slice(0, 300);
    id = await saveVocabulary(
      {
        languageId: opts.languageId,
        word: find.text,
        translation: meaning,
        partOfSpeech: find.phrase ? "phrase" : undefined,
        exampleSentence: opts.sentence,
        ...(opts.mnemonic ? { mnemonic: opts.mnemonic } : {}),
        category: find.phrase ? "collocation" : "everyday",
        source: opts.source,
        dictionary: { checkedAt: new Date().toISOString(), definition: meaning },
      },
      opts.today,
    );
  }
  if (id) savePriority(withPriority(loadPriority(), id));
  return id;
}

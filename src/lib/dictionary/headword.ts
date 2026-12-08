import { lookupWord, type DictionaryEntry } from "@/lib/dictionary";
import { cefrLevel, loadCefr } from "@/lib/cefr";
import { baseForms } from "@/lib/mailbox";
import type { Vocabulary } from "@/types";

/**
 * The dictionary form of a word met in a text, with its dictionary entry (schemes → scheme): the CEFR list
 * knows it for common words; otherwise the first shorter form the dictionary knows, else the word as given.
 * Null entry when the dictionary has nothing (or the learner is offline). Used by the word mailbox and the
 * Reading Room.
 */
export async function findHeadword(word: string): Promise<{ head: string; entry: DictionaryEntry | null }> {
  const table = await loadCefr();
  const m = table ? cefrLevel(table, word) : null;
  let head = m?.base ?? word;
  let entry = await lookupWord(head);
  if (!m) {
    for (const f of baseForms(word).slice(1)) {
      const fe = await lookupWord(f);
      if (fe?.definition) {
        head = f;
        entry = fe;
        break;
      }
    }
    if (head === word && !entry) entry = await lookupWord(word);
  }
  return { head, entry };
}

/** A new English word card from a dictionary entry, as the mailbox has always made them. */
export function wordCardFrom(
  head: string,
  e: DictionaryEntry & { definition: string },
  languageId: string,
  source: string,
  extra: Partial<Pick<Vocabulary, "exampleSentence" | "mnemonic">> = {},
): Omit<Vocabulary, "id" | "createdAt" | "updatedAt"> {
  return {
    languageId,
    word: head,
    translation: e.definition,
    definitionSource: "auto",
    partOfSpeech: e.partOfSpeech,
    pronunciation: e.phonetic ?? "",
    exampleSentence: extra.exampleSentence ?? e.example,
    ...(extra.mnemonic ? { mnemonic: extra.mnemonic } : {}),
    category: "everyday",
    source,
    dictionary: {
      checkedAt: new Date().toISOString(),
      definition: e.definition,
      ...(e.synonyms ? { synonyms: e.synonyms } : {}),
      ...(e.antonyms ? { antonyms: e.antonyms } : {}),
      ...(e.example ? { example: e.example } : {}),
      senses: e.senses ?? [],
    },
  };
}

/**
 * A free public dictionary (dictionaryapi.dev, Wiktionary data) looked up from
 * the learner's browser. Used for IPA, a UK recording when one exists, and an
 * English definition for imported words that came without one. No key, no
 * account; the word is the only thing sent. Recordings are CC BY-SA (credited
 * where they play).
 */

export interface DictionaryEntry {
  phonetic?: string;
  /** A UK recording, when Wiktionary has one. US/AU recordings are skipped: the en-GB voice reads those words. */
  audioUk?: string;
  definition?: string;
  partOfSpeech?: string;
}

interface ApiPhonetic {
  text?: string;
  audio?: string;
}
interface ApiEntry {
  phonetic?: string;
  phonetics?: ApiPhonetic[];
  meanings?: { partOfSpeech?: string; definitions?: { definition?: string }[] }[];
}

const ABBR: Record<string, string> = { noun: "n.", verb: "v.", adjective: "adj.", adverb: "adv.", preposition: "prep.", conjunction: "conj.", pronoun: "pron.", interjection: "int." };

/** Pick the useful bits out of an API response. Pure, so it can be tested without the network. */
export function parseEntries(entries: ApiEntry[]): DictionaryEntry {
  const phonetics = entries.flatMap((e) => e.phonetics ?? []);
  const uk = phonetics.find((p) => p.audio && /-uk\.mp3$/i.test(p.audio));
  const phonetic = uk?.text || phonetics.find((p) => p.text)?.text || entries.find((e) => e.phonetic)?.phonetic;
  const meaning = entries.flatMap((e) => e.meanings ?? []).find((m) => m.definitions?.some((d) => d.definition));
  const definition = meaning?.definitions?.find((d) => d.definition)?.definition;
  return {
    phonetic: phonetic || undefined,
    audioUk: uk?.audio ? (uk.audio.startsWith("//") ? `https:${uk.audio}` : uk.audio) : undefined,
    definition: definition || undefined,
    partOfSpeech: meaning?.partOfSpeech ? (ABBR[meaning.partOfSpeech] ?? meaning.partOfSpeech) : undefined,
  };
}

/** Look a word up. Resolves to null when the word isn't found or the network is unavailable. */
export async function lookupWord(word: string, signal?: AbortSignal): Promise<DictionaryEntry | null> {
  const w = word.trim().toLowerCase();
  if (!w || /[^a-z' -]/.test(w)) return null;
  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(w)}`, { signal });
    if (!res.ok) return null;
    const data = (await res.json()) as ApiEntry[];
    return Array.isArray(data) ? parseEntries(data) : null;
  } catch {
    return null;
  }
}

export const cambridgeUrl = (word: string) => `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(word.trim().toLowerCase().replace(/\s+/g, "-"))}`;

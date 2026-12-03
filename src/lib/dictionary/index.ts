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
  /** Synonyms and antonyms Wiktionary lists for the word (any sense), single words only. */
  synonyms?: string[];
  antonyms?: string[];
  /** An example sentence from the entry that contains the word itself. */
  example?: string;
  /** The first definition for each part of speech, so a question can use the sense that matches the card. */
  senses?: { pos: string; definition: string; example?: string }[];
}

interface ApiPhonetic {
  text?: string;
  audio?: string;
}
interface ApiDefinition {
  definition?: string;
  example?: string;
  synonyms?: string[];
  antonyms?: string[];
}
interface ApiEntry {
  phonetic?: string;
  phonetics?: ApiPhonetic[];
  meanings?: { partOfSpeech?: string; definitions?: ApiDefinition[]; synonyms?: string[]; antonyms?: string[] }[];
}

/** Single plain words, not the headword itself, no duplicates, at most `max`. */
function cleanList(list: string[], head: string, max = 6): string[] | undefined {
  const out: string[] = [];
  for (const w of list.map((x) => x.trim().toLowerCase())) {
    if (/^[a-z][a-z'-]*$/.test(w) && w !== head && !out.includes(w)) out.push(w);
    if (out.length >= max) break;
  }
  return out.length ? out : undefined;
}

const ABBR: Record<string, string> = { noun: "n.", verb: "v.", adjective: "adj.", adverb: "adv.", preposition: "prep.", conjunction: "conj.", pronoun: "pron.", interjection: "int." };

/** Pick the useful bits out of an API response. Pure, so it can be tested without the network. */
export function parseEntries(entries: ApiEntry[], word = ""): DictionaryEntry {
  const head = word.trim().toLowerCase();
  const phonetics = entries.flatMap((e) => e.phonetics ?? []);
  const uk = phonetics.find((p) => p.audio && /-uk\.mp3$/i.test(p.audio));
  const phonetic = uk?.text || phonetics.find((p) => p.text)?.text || entries.find((e) => e.phonetic)?.phonetic;
  const meaning = entries.flatMap((e) => e.meanings ?? []).find((m) => m.definitions?.some((d) => d.definition));
  const definition = meaning?.definitions?.find((d) => d.definition)?.definition;
  const meanings = entries.flatMap((e) => e.meanings ?? []);
  const defs = meanings.flatMap((m) => m.definitions ?? []);
  const synonyms = cleanList([...meanings.flatMap((m) => m.synonyms ?? []), ...defs.flatMap((d) => d.synonyms ?? [])], head);
  const antonyms = cleanList([...meanings.flatMap((m) => m.antonyms ?? []), ...defs.flatMap((d) => d.antonyms ?? [])], head);
  const stem = head.slice(0, Math.max(3, head.length - 2));
  const example = head ? defs.map((d) => d.example?.trim()).find((x) => !!x && x.length <= 200 && x.toLowerCase().includes(stem)) : undefined;
  const senses: NonNullable<DictionaryEntry["senses"]> = [];
  for (const m of meanings) {
    const d = m.definitions?.find((x) => x.definition);
    if (!m.partOfSpeech || !d?.definition || senses.some((x) => x.pos === m.partOfSpeech)) continue;
    const ex = (m.definitions ?? []).map((x) => x.example?.trim()).find((x) => !!x && x.length <= 200 && x.toLowerCase().includes(stem));
    senses.push({ pos: m.partOfSpeech, definition: d.definition, ...(ex ? { example: ex } : {}) });
  }
  return {
    senses,
    synonyms,
    antonyms,
    example,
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
    return Array.isArray(data) ? parseEntries(data, w) : null;
  } catch {
    return null;
  }
}

export const cambridgeUrl = (word: string) => `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(word.trim().toLowerCase().replace(/\s+/g, "-"))}`;

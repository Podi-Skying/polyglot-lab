/**
 * The word mailbox on the world map: post one English word and find out whether you've met it. A word
 * you have learned shows its card; a word that is new to you (in your collection but never practised,
 * waiting in the game's word bank, or not in the game at all) becomes a card and joins your priority
 * list, the words to learn first. Kai asked for it on 2026-12-06 ("I want to learn scheme but I can't
 * remember if I've learned it").
 *
 * The priority list lives in this browser (localStorage); the cards themselves are ordinary cards.
 */
import type { Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";
import { discoveryQueue, type DiscoveryItem } from "@/lib/cards/discovery";
import { localProgressChanged } from "@/lib/storage/localProgress";

export type MailVerdict =
  /** Already practised: here is your card. */
  | { kind: "learned"; card: Vocabulary }
  /** In your collection but never practised: moved to the front. */
  | { kind: "waiting"; card: Vocabulary }
  /** In the game's word bank, not found yet: dealt now. */
  | { kind: "bank"; item: DiscoveryItem }
  /** Not in the game: looked up in the dictionary. */
  | { kind: "new"; word: string }
  | { kind: "invalid" };

const norm = (w: string) => w.trim().toLowerCase().replace(/\s+/g, " ");

/** The forms a posted word might be of its dictionary form: schemes → scheme, studied → study. Pure. */
export function baseForms(word: string): string[] {
  const w = norm(word);
  if (isPhrase(w)) return [w];
  const out = [w];
  const add = (x: string) => x.length >= 2 && !out.includes(x) && out.push(x);
  if (w.endsWith("ies")) add(`${w.slice(0, -3)}y`);
  if (w.endsWith("ied")) add(`${w.slice(0, -3)}y`);
  if (w.endsWith("es")) add(w.slice(0, -2));
  if (w.endsWith("s") && !w.endsWith("ss")) add(w.slice(0, -1));
  if (w.endsWith("ed")) {
    add(w.slice(0, -2));
    add(w.slice(0, -1));
    if (/(.)\1ed$/.test(w)) add(w.slice(0, -3));
  }
  if (w.endsWith("ing")) {
    add(w.slice(0, -3));
    add(`${w.slice(0, -3)}e`);
    if (/(.)\1ing$/.test(w)) add(w.slice(0, -4));
  }
  return out;
}

export const validWord = (word: string) => /^[a-z][a-z' -]{0,60}$/i.test(word.trim()) && /[a-z]/i.test(word);

/** More than one word: a phrase, whose meaning the learner writes (the dictionary gives the words' plain one). */
export const isPhrase = (word: string) => norm(word).includes(" ");

/** What the mailbox says about a word. Pure: the caller acts on the verdict. */
export function judgeWord(word: string, vocabulary: Vocabulary[], mastery: Map<string, CardMastery>): MailVerdict {
  if (!validWord(word)) return { kind: "invalid" };
  const forms = baseForms(word);
  const english = vocabulary.filter((v) => v.languageId === "lang-en");
  for (const f of forms) {
    const card = english.find((v) => norm(v.word) === f);
    if (card) return (mastery.get(card.id)?.attempts ?? 0) > 0 ? { kind: "learned", card } : { kind: "waiting", card };
  }
  const queue = discoveryQueue(vocabulary);
  for (const f of forms) {
    const item = queue.find((i) => norm(i.word.word) === f);
    if (item) return { kind: "bank", item };
  }
  return { kind: "new", word: norm(word) };
}

/* ------------------------------ priority list ------------------------------ */

const KEY = "polyglot.mailbox.v1";

export function loadPriority(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const ids = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function savePriority(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
    localProgressChanged();
  } catch {}
}

/** Puts a card at the front of the list (once). Pure. */
export const withPriority = (ids: string[], id: string) => [id, ...ids.filter((x) => x !== id)];

/** The priority cards still to learn: never practised, newest first. Pure. */
export function pendingPriority(ids: string[], vocabulary: Vocabulary[], mastery: Map<string, CardMastery>): Vocabulary[] {
  const byId = new Map(vocabulary.map((v) => [v.id, v]));
  return ids.map((id) => byId.get(id)).filter((v): v is Vocabulary => !!v && !(mastery.get(v.id)?.attempts ?? 0));
}

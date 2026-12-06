"use client";

import { useEffect, useState } from "react";
import {
  MORPHEMES,
  shownParts,
  wordStudyOf,
  type ShownPart,
} from "@/data/wordStudy";
import { WORD_STUDY_EXAMPLES } from "@/data/wordStudyExamples";

/**
 * Word study for any English word: how it is built and what it goes with.
 *
 * Built-in words use the curated entries in src/data/wordStudy.ts. Other words (the learner's own
 * imports) are looked up from the learner's browser:
 * - word parts from the word's Wiktionary etymology (its affix templates, CC BY-SA);
 * - collocations from the Datamuse API (Google Books n-gram statistics): adjectives that describe a
 *   noun, nouns an adjective describes, and the nouns and prepositions that follow a verb;
 * - an example sentence for each collocation from Tatoeba (CC BY 2.0 FR). Curated words have their
 *   own examples (src/data/wordStudyExamples.ts).
 * Only the word or the collocation is sent. Results are cached for the session.
 */

export interface Collocation {
  text: string;
  /** A sentence that uses it. */
  ex?: string;
  /** Where the example came from, when it was looked up. */
  exSrc?: "tatoeba";
}

export interface WordStudy {
  parts?: ShownPart[];
  col: Collocation[];
  note?: [string, string];
  /** Where it came from: curated here, or looked up (credited under the panel). */
  source: "curated" | "lookup";
}

const cache = new Map<string, Promise<WordStudy | null>>();

const STOP = new Set([
  "the",
  "a",
  "an",
  "of",
  "and",
  "or",
  "to",
  "in",
  "on",
  "for",
  "with",
  "his",
  "her",
  "its",
  "their",
  "my",
  "your",
  "our",
  "this",
  "that",
  "these",
  "those",
  "it",
  "be",
  "is",
  "was",
  "are",
  "were",
  "not",
  "no",
  "any",
  "some",
  "all",
  "very",
  "more",
  "most",
  "such",
  "own",
  "other",
  "new",
  "same",
  "one",
  "two",
  "first",
]);
const VERB_PREPS = new Set([
  "to",
  "with",
  "from",
  "on",
  "about",
  "for",
  "in",
  "into",
  "of",
  "at",
  "by",
  "against",
  "over",
  "out",
  "up",
  "down",
  "off",
  "away",
  "back",
]);

/** Function words Datamuse sometimes tags as nouns. */
const FUNCTION = new Set(["such", "them", "him", "his", "her", "hers", "what", "which", "who", "whom", "another", "either", "neither", "more", "less", "each", "every", "both", "they", "you", "we", "us", "me", "she", "and", "but", "nor", "yet", "than", "then", "there", "here", "much", "many", "few", "several", "certain", "whatever", "whichever", "itself", "himself", "herself", "themselves", "yourself"]);

type Muse = { word: string; score: number; tags?: string[] }[];

async function muse(query: string): Promise<Muse> {
  try {
    const r = await fetch(`https://api.datamuse.com/words?${query}`);
    return r.ok ? ((await r.json()) as Muse) : [];
  } catch {
    return [];
  }
}

/* ------------------------------ example sentences ----------------------------- */

/** Words that keep a looked-up example out of an all-ages app. */
const UNSUITABLE =
  /\b(kill\w*|dead|death|die[sd]?|murder\w*|suicide|gun\w*|shoot\w*|blood\w*|bomb\w*|drunk|beer|wine|vodka|whisky|cigarettes?|drugs?|sex\w*|naked|hate[sd]?|stupid|idiot|damn\w*|hell|crap|sucks?|ugly|fat)\b/i;
/** Tatoeba contributors known for clean, natural English. */
const PREFERRED = new Set(["CK", "Hybrid", "Eldad", "Spamster", "AlanF_US"]);

type TatoebaHit = { text: string; owner?: string; license?: string };

/** The phrase to search for: placeholders and dots taken out. */
export function searchPhrase(collocation: string): string {
  return collocation
    .replace(/…|\.\.\./g, " ")
    .replace(/\b(someone|somebody|something|sb|sth|do)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Whether a sentence uses every word of the phrase in order (any ending on each word). Pure, for tests. */
export function usesPhrase(sentence: string, phrase: string): boolean {
  const words = searchPhrase(phrase).toLowerCase().split(" ").filter(Boolean);
  if (!words.length) return false;
  const stem = (w: string) => w.replace(/(e|y|ies|es|s|ed|ing)$/, "");
  const re = new RegExp(`\\b${words.map((w) => `${stem(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\w*`).join("\\W+(?:\\w+\\W+){0,2}")}`, "i");
  return re.test(sentence);
}

/** Picks the best example from search hits: suitable, a good length, uses the phrase. Pure, for tests. */
export function pickExample(hits: TatoebaHit[], phrase: string): string | undefined {
  const ok = hits
    .filter((h) => h.text.length >= 15 && h.text.length <= 90 && !UNSUITABLE.test(h.text) && usesPhrase(h.text, phrase))
    .sort((a, b) => a.text.length - b.text.length);
  const best = ok.find((h) => h.owner && PREFERRED.has(h.owner)) ?? ok[0];
  return best?.text;
}

async function tatoeba(query: string): Promise<TatoebaHit[]> {
  const r = await fetch(`https://api.tatoeba.org/unstable/sentences?lang=eng&q=${encodeURIComponent(query)}&sort=relevance&limit=30`);
  return r.ok ? (((await r.json()) as { data?: TatoebaHit[] }).data ?? []) : [];
}

const exCache = new Map<string, Promise<string | undefined>>();

/** An example sentence for a collocation, from Tatoeba. */
export function lookupExample(collocation: string): Promise<string | undefined> {
  const q = searchPhrase(collocation);
  if (!q.includes(" ") && q.length < 3) return Promise.resolve(undefined);
  if (!exCache.has(q))
    exCache.set(
      q,
      // The exact phrase first; then its words anywhere, close together (adopt a new policy).
      tatoeba(`"${q}"`)
        .then((hits) => pickExample(hits, q) ?? (q.includes(" ") ? tatoeba(q).then((more) => pickExample(more, q)) : undefined))
        .catch(() => undefined),
    );
  return exCache.get(q)!;
}

/**
 * Looks up an example for each collocation. The learner's own list is kept whole; a looked-up list
 * (`max` given) keeps only the ones with an example when at least two have one.
 */
async function withExamples(cols: string[], max?: number): Promise<Collocation[]> {
  const found = await Promise.all(cols.map(async (text) => ({ text, ex: await lookupExample(text) })));
  const withEx: Collocation[] = found.filter((c) => c.ex).map((c) => ({ ...c, exSrc: "tatoeba" }));
  if (max === undefined) return found.map((c) => (c.ex ? { ...c, exSrc: "tatoeba" } : { text: c.text }));
  return (withEx.length >= 2 ? withEx : [...withEx, ...found.filter((c) => !c.ex)]).slice(0, max);
}

/** Common combinations for a word by its part of speech. */
export async function lookupCollocations(
  word: string,
  pos?: string,
): Promise<string[]> {
  const w = encodeURIComponent(word);
  const p = (pos ?? "").toLowerCase();
  if (p.startsWith("adj")) {
    const nouns = await muse(`rel_jja=${w}&max=12`);
    return nouns
      .filter((x) => !STOP.has(x.word))
      .slice(0, 4)
      .map((x) => `${word} ${x.word}`);
  }
  if (p.startsWith("v")) {
    // Objects first (adopt children, adopt policies), then the prepositions that follow.
    const next = await muse(`lc=${w}&sp=*&md=p&max=80`);
    const nouns = next.filter((x) => x.tags?.[0] === "n" && /^[a-z]{3,}$/.test(x.word) && !STOP.has(x.word) && !FUNCTION.has(x.word) && !VERB_PREPS.has(x.word)).slice(0, 4);
    const preps = next.filter((x) => VERB_PREPS.has(x.word)).slice(0, 2);
    return [...nouns, ...preps].map((x) => `${word} ${x.word}`);
  }
  const adjs = await muse(`rel_jjb=${w}&max=12`);
  return adjs
    .filter((x) => !STOP.has(x.word))
    .slice(0, 4)
    .map((x) => `${x.word} ${word}`);
}

/** Pull the morphemes out of a Wiktionary etymology: {{af|en|re-|new|-able}} and its kin. Pure, for tests. */
export function partsFromWikitext(wikitext: string): string[] | undefined {
  const en = wikitext.split("==English==")[1]?.split(/\n==[^=]/)[0] ?? "";
  const ety =
    en.match(/===+\s*Etymology[^=]*===+\n([\s\S]*?)(?=\n===)/)?.[1] ?? "";
  const tpl = ety.match(
    /\{\{(?:af|affix|prefix|suffix|confix|compound|surf)\|en\|([^{}]*)\}\}/,
  );
  if (!tpl) return undefined;
  const name = ety.slice(tpl.index! + 2).split("|")[0];
  const args = tpl[1]
    .split("|")
    .filter((a) => a && !a.includes("="))
    .map((a) => a.trim());
  if (args.length < 2) return undefined;
  // {{prefix|en|un|happy}} and {{suffix|en|happy|ness}} leave the hyphens out.
  if (name === "prefix")
    args[0] = args[0].endsWith("-") ? args[0] : `${args[0]}-`;
  if (name === "suffix")
    args[args.length - 1] = args.at(-1)!.startsWith("-")
      ? args.at(-1)!
      : `-${args.at(-1)}`;
  if (name === "confix") {
    args[0] = args[0].endsWith("-") ? args[0] : `${args[0]}-`;
    args[args.length - 1] = args.at(-1)!.startsWith("-")
      ? args.at(-1)!
      : `-${args.at(-1)}`;
  }
  return args;
}

async function lookupParts(word: string): Promise<string[] | undefined> {
  try {
    const url = `https://en.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(word)}&prop=wikitext&format=json&formatversion=2&origin=*`;
    const r = await fetch(url);
    if (!r.ok) return undefined;
    const data = (await r.json()) as { parse?: { wikitext?: string } };
    return data.parse?.wikitext
      ? partsFromWikitext(data.parse.wikitext)
      : undefined;
  } catch {
    return undefined;
  }
}

/** Study info for a word: the curated entry, or a lookup. Null when there's nothing to show. */
export function getWordStudy(
  word: string,
  pos?: string,
  own?: string[],
): Promise<WordStudy | null> {
  const w = word.trim().toLowerCase();
  const curated = wordStudyOf(w);
  const key = `${w}|${pos ?? ""}|${own?.join("|") ?? ""}`;
  if (curated && !own?.length)
    return Promise.resolve({
      parts: curated.parts ? shownParts(curated.parts) : undefined,
      col: curated.col.map((text, i) => ({ text, ex: WORD_STUDY_EXAMPLES[w]?.[i] })),
      note: curated.note,
      source: "curated",
    });
  if (curated || !/^[a-z][a-z'-]*$/.test(w)) {
    // The learner's own collocations: examples looked up for each.
    if (!own?.length) return Promise.resolve(null);
    if (!cache.has(key))
      cache.set(
        key,
        withExamples(own).then((col) => ({
          parts: curated?.parts ? shownParts(curated.parts) : undefined,
          col,
          note: curated?.note,
          source: "curated",
        })),
      );
    return cache.get(key)!;
  }
  if (!cache.has(key))
    cache.set(
      key,
      Promise.all([
        lookupParts(w),
        own?.length ? withExamples(own) : lookupCollocations(w, pos).then((c) => withExamples(c, 4)),
      ]).then(([parts, col]) => {
        // A split into one piece, or pieces that don't spell the word, isn't worth showing.
        const ok =
          parts &&
          parts.length >= 2 &&
          parts.some(
            (p) => p.endsWith("-") || p.startsWith("-") || MORPHEMES[p],
          );
        if (!ok && !col.length) return null;
        return {
          parts: ok ? shownParts(parts!) : undefined,
          col,
          source: own?.length && !ok ? "curated" : "lookup",
        } satisfies WordStudy;
      }),
    );
  return cache.get(key)!;
}

/** React hook: the word's study info, loaded once per word. */
export function useWordStudy(
  word: string,
  pos?: string,
  own?: string[],
): WordStudy | null | undefined {
  const ownKey = own?.join("|") ?? "";
  const [state, setState] = useState<{
    key: string;
    value: WordStudy | null;
  } | null>(null);
  const key = `${word}|${pos ?? ""}|${ownKey}`;
  useEffect(() => {
    let live = true;
    void getWordStudy(word, pos, ownKey ? ownKey.split("|") : undefined).then(
      (value) => {
        if (live) setState({ key, value });
      },
    );
    return () => {
      live = false;
    };
  }, [key, word, pos, ownKey]);
  return state?.key === key ? state.value : undefined;
}

"use client";

import { useEffect, useState } from "react";
import {
  MORPHEMES,
  shownParts,
  wordStudyOf,
  type ShownPart,
} from "@/data/wordStudy";

/**
 * Word study for any English word: how it is built and what it goes with.
 *
 * Built-in words use the curated entries in src/data/wordStudy.ts. Other words (the learner's own
 * imports) are looked up from the learner's browser:
 * - word parts from the word's Wiktionary etymology (its affix templates, CC BY-SA);
 * - collocations from the Datamuse API (Google Books n-gram statistics): adjectives that describe a
 *   noun, nouns an adjective describes, and the prepositions that follow a verb.
 * Only the word itself is sent. Results are cached for the session.
 */

export interface WordStudy {
  parts?: ShownPart[];
  col: string[];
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

type Muse = { word: string; score: number; tags?: string[] }[];

async function muse(query: string): Promise<Muse> {
  try {
    const r = await fetch(`https://api.datamuse.com/words?${query}`);
    return r.ok ? ((await r.json()) as Muse) : [];
  } catch {
    return [];
  }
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
    const next = await muse(`lc=${w}&sp=*&max=60`);
    return next
      .filter((x) => VERB_PREPS.has(x.word))
      .slice(0, 3)
      .map((x) => `${word} ${x.word}`);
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
  if (curated)
    return Promise.resolve({
      parts: curated.parts ? shownParts(curated.parts) : undefined,
      col: own?.length ? own : curated.col,
      note: curated.note,
      source: "curated",
    });
  if (!/^[a-z][a-z'-]*$/.test(w))
    return Promise.resolve(
      own?.length ? { col: own, source: "curated" } : null,
    );
  const key = `${w}|${pos ?? ""}`;
  if (!cache.has(key))
    cache.set(
      key,
      Promise.all([
        lookupParts(w),
        own?.length ? Promise.resolve(own) : lookupCollocations(w, pos),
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

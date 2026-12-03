"use client";

import { useEffect, useState } from "react";
import { BASE_PATH } from "@/lib/basePath";

/**
 * CEFR levels for English words, from two open lists (public/data/CEFR-SOURCES.md): the CEFR-J Wordlist
 * (A1–B2) and the Octanove C1/C2 profile. A word is matched as listed, or through a regular inflection
 * (plural, -ed, -ing, -ly) of a listed word. Anything else is "not listed": no level is guessed.
 */

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];
export type CefrTable = Record<string, CefrLevel | Partial<Record<"*" | Pos, CefrLevel>>>;
type Pos = "noun" | "verb" | "adjective" | "adverb";

/** "adj.", "Adjective", "v" … → the list's part-of-speech names. */
export function normalisePos(pos?: string): Pos | undefined {
  const p = pos?.trim().toLowerCase().replace(/\.$/, "");
  if (!p) return undefined;
  if (/^(n|noun)$/.test(p)) return "noun";
  if (/^(v|vt|vi|verb)$/.test(p)) return "verb";
  if (/^(adj|a|adjective)$/.test(p)) return "adjective";
  if (/^(adv|adverb)$/.test(p)) return "adverb";
  return undefined;
}

function levelOf(entry: CefrTable[string] | undefined, pos?: Pos): CefrLevel | undefined {
  if (!entry) return undefined;
  if (typeof entry === "string") return entry;
  return (pos && entry[pos]) || entry["*"];
}

/** Regular inflections only: a derived word (arrogance ← arrogant) is a different word with its own level. */
const INFLECTIONS: [string, string, Pos | undefined][] = [
  ["ies", "y", undefined],
  ["es", "", undefined],
  ["s", "", undefined],
  ["ied", "y", "verb"],
  ["ed", "", "verb"],
  ["ed", "e", "verb"],
  ["d", "", "verb"],
  ["ing", "", "verb"],
  ["ing", "e", "verb"],
];

export type CefrMatch = { level: CefrLevel; via: "list" | "form"; base: string };

export function cefrLevel(table: CefrTable, word: string, partOfSpeech?: string): CefrMatch | null {
  const w = word.trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ");
  if (!w) return null;
  const pos = normalisePos(partOfSpeech);
  const direct = levelOf(table[w], pos);
  if (direct) return { level: direct, via: "list", base: w };
  if (w.includes(" ")) return null;
  for (const [suffix, add, basePos] of INFLECTIONS) {
    if (!w.endsWith(suffix) || w.length - suffix.length < 3) continue;
    const base = w.slice(0, w.length - suffix.length) + add;
    const level = levelOf(table[base], basePos ?? pos);
    if (level) return { level, via: "form", base };
  }
  return null;
}

let loaded: CefrTable | null = null;
let loading: Promise<CefrTable | null> | null = null;

export function loadCefr(): Promise<CefrTable | null> {
  if (loaded) return Promise.resolve(loaded);
  loading ??= fetch(`${BASE_PATH}/data/cefr-en.json`)
    .then((r) => (r.ok ? (r.json() as Promise<CefrTable>) : null))
    .then((t) => (loaded = t))
    .catch(() => {
      loading = null;
      return null;
    });
  return loading;
}

/** The level lookup once the list has loaded (about 150 KB, cached by the browser); null until then. */
export function useCefr(): ((word: string, partOfSpeech?: string) => CefrMatch | null) | null {
  const [table, setTable] = useState<CefrTable | null>(loaded);
  useEffect(() => {
    if (!table) void loadCefr().then((t) => t && setTable(t));
  }, [table]);
  return table ? (word, pos) => cefrLevel(table, word, pos) : null;
}

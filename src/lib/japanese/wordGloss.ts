"use client";

/**
 * A short English meaning for a Japanese word in dictionary form, from Wiktionary's public definition API
 * (the same public dictionary the English cards use). Looked up once per word and kept in this browser.
 */
const KEY = "pl-jagloss:";

const strip = (html: string) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;|&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export async function jaGloss(word: string): Promise<string | null> {
  const w = word.trim();
  if (!w) return null;
  try {
    const cached = localStorage.getItem(KEY + w);
    if (cached !== null) return cached || null;
  } catch {
    // storage blocked: look it up each time
  }
  let gloss = "";
  try {
    const r = await fetch(`https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(w)}`);
    if (r.ok) {
      const d = (await r.json()) as Record<string, { partOfSpeech: string; definitions: { definition: string }[] }[]>;
      const defs = (d.ja ?? []).flatMap((e) => e.definitions.map((x) => strip(x.definition))).filter((x) => x && !/^(alternative|romanization|kanji|hiragana|katakana)\b/i.test(x));
      gloss = defs.slice(0, 2).join("; ").slice(0, 120);
    } else if (r.status !== 404) return null;
  } catch {
    return null;
  }
  try {
    localStorage.setItem(KEY + w, gloss);
  } catch {
    // not kept
  }
  return gloss || null;
}

import { describe, expect, it } from "vitest";
import { FALSE_FRIENDS, PATTERNS, PATTERN_ZH, filledClue, patternById, patternCardId } from "@/data/patterns";

const CJK = /[぀-ヿ㐀-鿿]/;
const norm = (s: string) => s.toLowerCase().trim();

describe("pattern workshop content", () => {
  it("has unique pattern ids and at least three examples per rule", () => {
    const ids = PATTERNS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PATTERNS) {
      expect(p.examples.length, p.id).toBeGreaterThanOrEqual(3);
      expect(patternById(p.id)).toBe(p);
    }
  });

  it("never teaches the same pair twice", () => {
    const pairs = PATTERNS.flatMap((p) => p.examples.map((e) => `${norm(e.from)}>${norm(e.to)}`));
    expect(new Set(pairs).size).toBe(pairs.length);
  });

  it("gives every clue exactly one blank and exactly one right answer", () => {
    for (const p of PATTERNS) {
      for (const e of p.examples) {
        expect(e.clue.split("___").length - 1, e.clue).toBe(1);
        const options = [e.answer, ...e.distractors].map(norm);
        expect(new Set(options).size, e.clue).toBe(3);
        // A word-family question asks for the known word; a word-building question asks for the new word.
        expect(norm(e.answer), e.clue).toBe(p.layer === "word-family" && !p.id.startsWith("vowel-") ? norm(e.from) : norm(e.to));
      }
    }
  });

  it("does not give the answer away inside the clue", () => {
    for (const p of PATTERNS) {
      for (const e of p.examples) {
        const words = e.clue.toLowerCase().split(/[^a-z']+/);
        expect(words, e.clue).not.toContain(norm(e.answer));
      }
    }
  });

  it("keeps everything a quiz shows in English", () => {
    for (const p of PATTERNS) {
      for (const text of [p.title, p.rule, ...p.examples.flatMap((e) => [e.from, e.to, e.gloss, e.clue, e.answer, ...e.distractors])]) {
        expect(CJK.test(text), text).toBe(false);
      }
    }
    for (const f of FALSE_FRIENDS) expect(CJK.test(f.a + f.b + f.truth)).toBe(false);
  });

  it("never lists a false friend as a real pair", () => {
    const real = new Set(PATTERNS.flatMap((p) => p.examples.map((e) => [norm(e.from), norm(e.to)].sort().join("|"))));
    for (const f of FALSE_FRIENDS) expect(real.has([f.a, f.b].sort().join("|")), `${f.a}/${f.b}`).toBe(false);
  });
});

describe("pattern cards", () => {
  it("has a Chinese meaning for every new word and no spare ones", () => {
    const words = PATTERNS.flatMap((p) => p.examples.map((e) => e.to));
    for (const w of words) expect(PATTERN_ZH[w], w).toBeTruthy();
    expect(Object.keys(PATTERN_ZH).sort()).toEqual([...new Set(words)].sort());
  });

  it("keeps the new word in the card's example sentence, so training can cut it out", () => {
    for (const p of PATTERNS) for (const e of p.examples) expect(filledClue(e).toLowerCase(), e.clue).toContain(e.to.toLowerCase());
  });

  it("gives every card a unique id", () => {
    const ids = PATTERNS.flatMap((p) => p.examples.map((e) => patternCardId(p, e)));
    expect(new Set(ids).size).toBe(ids.length);
  });
});

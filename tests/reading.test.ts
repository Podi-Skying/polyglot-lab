import { describe, expect, it } from "vitest";
import { READING_ARTICLES, wordCount } from "@/data/reading";
import { READING_1 } from "@/data/mockTests/reading1";
import { addPhrase, markText, minReadMs, sentencesOf, tokenize, toggleWord, totalWordsRead, withAdded, withRead } from "@/lib/reading";
import { sortMark } from "@/lib/readingCards";

const CJK = /[぀-ヿ㐀-鿿]/;

describe("reading room articles", () => {
  it("are English-only IELTS-length passages, easier first, none repeating the baseline test", () => {
    const ids = READING_ARTICLES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(READING_ARTICLES.length).toBeGreaterThanOrEqual(6);
    const order = { "B1+": 0, B2: 1, C1: 2 };
    for (let i = 1; i < READING_ARTICLES.length; i++) expect(order[READING_ARTICLES[i].level]).toBeGreaterThanOrEqual(order[READING_ARTICLES[i - 1].level]);
    const baseline = READING_1.passages.map((p) => p.title.toLowerCase());
    for (const a of READING_ARTICLES) {
      const n = wordCount(a);
      expect(n, a.id).toBeGreaterThanOrEqual(550);
      expect(n, a.id).toBeLessThanOrEqual(850);
      for (const p of a.paragraphs) expect(p, a.id).not.toMatch(CJK);
      expect(baseline).not.toContain(a.title.toLowerCase());
    }
  });

  it("splits into sentences and words without losing text", () => {
    for (const a of READING_ARTICLES)
      for (const p of a.paragraphs) {
        const ss = sentencesOf(p);
        expect(ss.map((s) => s.text).join(" ")).toBe(p);
        for (const s of ss) expect(s.tokens.map((t) => t.text).join("")).toBe(s.text);
      }
    expect(tokenize("Twenty-four-hour, teenagers' clock.").filter((t) => t.word).map((t) => t.text)).toEqual(["Twenty-four-hour", "teenagers", "clock"]);
  });
});

describe("underlines", () => {
  const [s] = sentencesOf("Lamps can be fitted with shields so that they shine only downwards.");
  const idx = (w: string) => s.tokens.findIndex((t) => t.text === w);

  it("toggles words and joins a phrase, replacing what it overlaps", () => {
    let marks = toggleWord([], 0, 0, idx("fitted"));
    expect(markText(s, marks[0])).toBe("fitted");
    marks = toggleWord(marks, 0, 0, idx("fitted"));
    expect(marks).toEqual([]);
    marks = toggleWord(marks, 0, 0, idx("shields"));
    marks = addPhrase(marks, { p: 0, s: 0, from: idx("fitted") }, idx("shields"));
    expect(marks).toHaveLength(1);
    expect(markText(s, marks[0])).toBe("fitted with shields");
    expect(toggleWord(marks, 0, 0, idx("with"))).toEqual([]);
  });

  it("counts an article once, and only after a believable reading time", () => {
    const a = READING_ARTICLES[0];
    expect(minReadMs(a)).toBe(Math.round((wordCount(a) / 400) * 60_000));
    let p = withRead({ read: {}, marks: {}, added: {}, listens: {} }, a);
    p = withRead(p, a);
    expect(totalWordsRead(p)).toBe(wordCount(a));
    p = withAdded({ ...p, marks: { [a.id]: [{ p: 0, s: 0, from: 0, to: 0 }] } }, a.id, ["x", "y", "x"]);
    expect(p.added[a.id]).toEqual(["x", "y"]);
    expect(p.marks[a.id]).toEqual([]);
  });

  it("sorts an underline like the word mailbox: schema phrase, IELTS word, new", () => {
    expect(sortMark("put together", [], new Map()).kind).toBe("schema");
    expect(sortMark("significant", [], new Map()).kind).toBe("bank");
    expect(sortMark("insulation", [], new Map())).toMatchObject({ kind: "new", phrase: false });
    expect(sortMark("traffic evaporation", [], new Map())).toMatchObject({ kind: "new", phrase: true });
  });
});

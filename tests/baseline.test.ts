import { describe, expect, it } from "vitest";
import { CUE_CARDS, bandFor, speechStats } from "@/lib/baseline";

describe("baseline test", () => {
  it("gives an approximate band only for a full 40-question section", () => {
    expect(bandFor("listening", 30, 40)).toBe(7);
    expect(bandFor("reading", 30, 40, "academic")).toBe(7);
    expect(bandFor("reading", 30, 40, "general")).toBe(6);
    expect(bandFor("listening", 40, 40)).toBe(9);
    expect(bandFor("listening", 8, 10)).toBeNull();
    expect(bandFor("listening", 41, 40)).toBeNull();
  });

  it("measures a transcript: words, pace, range and fillers", () => {
    const s = speechStats("Um I went to the beach and um you know it was really nice", 60);
    expect(s.words).toBe(14);
    expect(s.wpm).toBe(14);
    expect(s.fillers).toBe(3);
    expect(s.unique).toBe(13);
    expect(speechStats("", 120)).toEqual({ words: 0, wpm: 0, unique: 0, fillers: 0 });
  });

  it("has cue cards with three points each", () => {
    for (const c of CUE_CARDS) expect(c.points).toHaveLength(3);
  });
});

import { LISTENING_TESTS, READING_TESTS } from "@/data/mockTests";
import { groupNumbers, isRight, normAnswer, scoreMock } from "@/lib/mockTest";

describe("mock tests", () => {
  it("marks answers the way an IELTS marker reads them", () => {
    expect(normAnswer("The Lighthouse.")).toBe("lighthouse");
    expect(normAnswer("0412 558 309")).toBe("0412558309");
    expect(normAnswer("9:15")).toBe("9.15");
    expect(normAnswer("£52")).toBe("52");
    expect(isRight({ n: 1, accept: ["licence", "license"] }, "License")).toBe(true);
    expect(isRight({ n: 1, accept: ["fenwick"] }, "fenwik")).toBe(false);
    expect(isRight({ n: 1, accept: ["a"] }, "")).toBe(false);
    expect(scoreMock([{ n: 1, accept: ["b"] }, { n: 2, accept: ["c"] }], { 1: "B" })).toEqual({ correct: 1, total: 2, missed: [2] });
  });

  it("every test asks 1 to 40 once, and every question has an answer", () => {
    for (const t of [...LISTENING_TESTS.map((l) => l.parts), ...READING_TESTS.map((r) => r.passages)]) {
      const asked = t.flatMap((p) => p.groups.flatMap(groupNumbers));
      const answered = t.flatMap((p) => p.answers.map((a) => a.n));
      expect(asked).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
      expect(answered).toEqual(asked);
      for (const p of t)
        for (const g of p.groups) {
          if (g.kind === "choice") for (const it of g.items) expect(it.options.map((o) => o[0].toLowerCase())).toContain(p.answers.find((a) => a.n === it.n)!.accept[0]);
          if (g.kind === "match") for (const it of g.items) expect(g.options.map((o) => o[0].toLowerCase())).toContain(p.answers.find((a) => a.n === it.n)!.accept[0]);
        }
    }
  });

  it("every listening gap answer is actually said in the recording", () => {
    for (const t of LISTENING_TESTS)
      for (const p of t.parts) {
        const said = p.script.map((s) => s.text.toLowerCase()).join(" ");
        for (const g of p.groups) if (g.kind === "gap") for (const n of groupNumbers(g)) {
          const a = p.answers.find((x) => x.n === n)!;
          if (/^\d/.test(a.accept[0])) continue; // numbers are spoken as words
          expect(a.accept.some((x) => said.includes(x)), `${t.id} Q${n}`).toBe(true);
        }
      }
  });
});

describe("reading mock tests", () => {
  it("every gap answer is a word from its passage", () => {
    for (const t of READING_TESTS)
      for (const p of t.passages) {
        const words = new Set(p.paragraphs.join(" ").toLowerCase().match(/[a-z']+/g));
        for (const g of p.groups) if (g.kind === "gap") for (const n of groupNumbers(g)) {
          const a = p.answers.find((x) => x.n === n)!;
          expect(words.has(a.accept[0]), `${t.id} Q${n}`).toBe(true);
        }
      }
  });
});

import { retestDate } from "@/lib/baseline";
import { addDays } from "@/lib/dates";

describe("retest date", () => {
  it("is four weeks after the first result", () => {
    expect(retestDate([], addDays)).toBeNull();
    expect(retestDate([{ date: "2026-12-09" }, { date: "2026-12-07" }], addDays)).toBe("2027-01-04");
  });
});

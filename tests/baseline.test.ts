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

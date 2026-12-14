import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { PolyglotDB } from "@/lib/db";
import { FALSE_FRIENDS, PATTERN_PER_SESSION, patternById } from "@/data/patterns";
import { addPatternCards, planPatternSession, patternStats, type PatternProgress } from "@/lib/patterns";
import { definitionOf, trainingQuestion } from "@/lib/cards/training";
import { needsLookup } from "@/lib/dictionary/enrich";
import type { Vocabulary } from "@/types";

const CJK = /[぀-ヿ㐀-鿿]/;
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const none: PatternProgress = { guesses: [] };

describe("pattern workshop sessions", () => {
  it("starts with two worked examples, keeps to four new words, then sorts a real pair and a false friend", () => {
    const p = patternById("grimm-k-h")!;
    const s = planPatternSession(p, [], none, false);
    expect(s.first).toBe(true);
    expect(s.worked.map((e) => e.to)).toEqual(["cardiac", "century"]);
    expect(s.worked.length + s.predict.length).toBe(PATTERN_PER_SESSION);
    expect(s.left).toBe(p.examples.length - PATTERN_PER_SESSION);
    expect(s.family.map((q) => q.answer)).toEqual(["family", FALSE_FRIENDS[0]!.kind]);
    // The real pair is one not met yet, so it is judged with the rule rather than remembered.
    expect([...s.worked, ...s.predict].map((e) => e.to)).not.toContain(s.family[0]!.b);
  });

  it("shows a different false friend next time, and no worked examples once started", () => {
    const p = patternById("grimm-k-h")!;
    const first = planPatternSession(p, [], none, false);
    const progress: PatternProgress = { guesses: first.family.map((q) => ({ id: q.id, correct: true, at: "" })) };
    const cards = [...first.worked, ...first.predict].map((e) => ({ id: e.to, languageId: "lang-en", word: e.to }) as Vocabulary);
    const next = planPatternSession(p, cards, progress, false);
    expect(next.first).toBe(false);
    expect(next.worked).toEqual([]);
    expect(next.family.at(-1)!.a).toBe(FALSE_FRIENDS[1]!.a);
    expect(patternStats(progress)).toMatchObject({ total: 0, familyTotal: 2, familyRate: 100 });
  });

  it("word-building rules ask only about spelling, with no real-pair question", () => {
    const s = planPatternSession(patternById("latin-assimilation")!, [], none, false);
    expect(s.family).toHaveLength(1);
  });

  it("makes cards whose training questions stay English, and reuses a card the learner already has", async () => {
    const db = new PolyglotDB("patterns-test");
    const p = patternById("grimm-d-t")!;
    await db.vocabulary.add({ id: "mine", languageId: "lang-en", word: "Decimal", translation: "小數", category: "academic", createdAt: "", updatedAt: "" });
    const ids = await addPatternCards(p, p.examples, "2026-12-14", db);
    expect(ids).toContain("mine");
    expect(new Set(ids).size).toBe(p.examples.length);
    const cards = await db.vocabulary.toArray();
    expect(cards.find((c) => c.id === "mine")!.themeIds).toContain("pattern-grimm-d-t");
    await addPatternCards(p, p.examples, "2026-12-14", db);
    expect(await db.vocabulary.count()).toBe(p.examples.length);
    const card = cards.find((c) => c.word === "edible")!;
    expect(card.mnemonic).toContain("eat");
    // The dictionary must not replace the workshop's definition.
    expect(needsLookup(card)).toBe(false);
    expect(definitionOf(card)).toBe("safe to eat");
    for (let k = 0; k < 30; k++) expect(JSON.stringify(trainingQuestion(card, undefined, cards, { rand }))).not.toMatch(CJK);
  });
});

import { existsSync } from "node:fs";
import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { PolyglotDB } from "@/lib/db";
import { FALSE_FRIENDS, PATTERNS, PATTERN_PER_SESSION, kidPairs, levelTwo, patternById } from "@/data/patterns";
import { addPatternCards, planKidSession, planPatternSession, patternStats, type PatternProgress } from "@/lib/patterns";
import { segments, zhPieces } from "@/components/patterns/narrate";
import { definitionOf, trainingQuestion } from "@/lib/cards/training";
import { needsLookup } from "@/lib/dictionary/enrich";
import type { Vocabulary } from "@/types";

const CJK = /[぀-ヿ㐀-鿿]/;
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const none: PatternProgress = { guesses: [] };

describe("pattern workshop sessions", () => {
  it("starts with two worked examples, keeps to four new words, then sorts a real pair and a false friend", () => {
    const p = patternById("grimm-p-f")!;
    const s = planPatternSession(p, [], none, false);
    expect(s.first).toBe(true);
    expect(s.worked.map((e) => e.to)).toEqual(["paternal", "piscivore"]);
    expect(s.worked.length + s.predict.length).toBe(PATTERN_PER_SESSION);
    expect(s.left).toBe(levelTwo(p).length - PATTERN_PER_SESSION);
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

describe("picture level (level 1)", () => {
  it("gives every sound rule two or three picture pairs, kept out of level 2", () => {
    const withKid = PATTERNS.filter((p) => p.kid);
    expect(withKid.map((p) => p.id)).toEqual(["grimm-p-f", "grimm-t-th", "grimm-k-h", "grimm-d-t", "grimm-g-k", "grimm-f-b", "latin-v-w", "vowel-ablaut", "vowel-umlaut"]);
    for (const p of withKid) {
      expect(kidPairs(p).length, p.id).toBeGreaterThanOrEqual(2);
      expect(kidPairs(p).length, p.id).toBeLessThanOrEqual(3);
      expect(levelTwo(p).some((e) => e.kid)).toBe(false);
    }
    const pics = PATTERNS.flatMap((p) => kidPairs(p).map((e) => e.kid!.pic));
    expect(new Set(pics).size).toBe(pics.length);
    expect(pics.filter((pic) => !existsSync(`public/art/${pic}.webp`))).toEqual([]);
  });

  it("asks each picture question with exactly one family word among three", () => {
    for (let k = 0; k < 20; k++) {
      for (const p of PATTERNS.filter((x) => x.kid)) {
        const s = planKidSession(p, { guesses: [] });
        s.pairs.forEach((e, i) => {
          const opts = s.options[i]!;
          expect(new Set(opts).size).toBe(3);
          expect(opts).toContain(e.from.toLowerCase());
          // A wrong option is never a second real relative (centipede also holds "hundred").
          if (e.to === "centipede") expect(opts).not.toContain("hundred");
          if (e.to === "tripod") expect(opts).not.toContain("foot");
        });
        expect(s.family.map((q) => q.answer).sort()).toEqual(["family", "lookalike"]);
      }
    }
  });

  it("cuts a narrator line into Chinese pieces and English words", () => {
    expect(segments("pede 就是 foot，腳。")).toEqual([
      { lang: "en", text: "pede" },
      { lang: "zh", text: "就是" },
      { lang: "en", text: "foot" },
      { lang: "zh", text: "，腳。" },
    ]);
    expect(segments("foot。pedal。")).toEqual([{ lang: "en", text: "foot" }, { lang: "en", text: "pedal" }]);
    expect(zhPieces(["答對了！", "答對了！"])).toEqual(["答對了！"]);
  });
});

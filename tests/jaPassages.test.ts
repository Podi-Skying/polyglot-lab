import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { JA_PASSAGES } from "@/data/jaPassages";
import { JA_WORDS, jaCardId } from "@/data/japaneseVocab";
import { passageSegments } from "@/data/clozePassages";
import { jaPassage } from "@/lib/japanese/passage";
import { gradePassage, passageResults } from "@/lib/cards/training";
import { masteryFor } from "@/lib/cards/mastery";

const card = (key: string) => ({ id: jaCardId(key), languageId: "lang-ja", word: key, translation: "", createdAt: "", updatedAt: "" }) as unknown as Vocabulary;
const met = (id: string) => masteryFor([{ id: `${id}-a`, cardId: id, languageId: "lang-ja", date: "2026-11-01", activityType: "recall", skill: "recall", isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: "2026-11-01T09:00:00.000Z" }]);

describe("Japanese passages", () => {
  it("are three sentences with three to five gaps in reading order, and never print a gap's word", () => {
    for (const x of JA_PASSAGES) {
      const nums = passageSegments(x.text).filter((s) => typeof s === "number");
      expect(nums, x.id).toEqual(x.gaps.map((_, i) => i));
      expect(x.gaps.length, x.id).toBeGreaterThanOrEqual(3);
      expect(x.gaps.length, x.id).toBeLessThanOrEqual(5);
      expect(x.text.split("。").filter((s) => s.trim()), x.id).toHaveLength(3);
      const printed = x.text.replace(/\{\d\}/g, "");
      for (const g of x.gaps) expect(printed.includes(g.answer), `${x.id}: ${g.answer}`).toBe(false);
      // No Chinese gloss or brackets in a question.
      expect(x.text).not.toMatch(/[（）()]/);
    }
  });

  it("cover every workshop word exactly once", () => {
    const keys = JA_PASSAGES.flatMap((x) => x.gaps.map((g) => g.key));
    expect(new Set(keys)).toEqual(new Set(JA_WORDS.map((w) => w.key)));
    expect(keys).toHaveLength(JA_WORDS.length);
  });

  it("asks the card and the words met before; kana and romaji count, another fitting word is 'also right'", () => {
    const cards = ["eki", "haha", "matsu", "densha", "kaeru"].map(card);
    const mastery = new Map([[jaCardId("densha"), met(jaCardId("densha"))]]);
    const p = jaPassage(jaCardId("eki"), cards, mastery, () => 0)!;
    expect(p.gaps.map((g) => g.answer)).toEqual(["駅", "電車"]);
    // Not met yet: printed.
    expect(p.segments.filter((s) => typeof s === "string").join("")).toContain("待ちます");
    expect(p.gaps[0].hint).toBe(JA_WORDS.find((w) => w.key === "eki")!.meaningEn);
    expect(gradePassage(p, ["えき", "densha"], false)).toEqual(["correct", "correct"]);
    expect(gradePassage(p, ["駅", "ちかてつ"], false)).toEqual(["correct", "synonym"]);
    expect(passageResults(p, gradePassage(p, ["バス", "電車"], false))).toEqual([
      { cardId: jaCardId("eki"), index: 0, verdict: "wrong" },
      { cardId: jaCardId("densha"), index: 1, verdict: "correct" },
    ]);
  });
});

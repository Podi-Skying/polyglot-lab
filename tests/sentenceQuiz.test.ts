import { describe, expect, it } from "vitest";
import { distractors, keyWordPart, orderIsRight, sentenceQuiz, shapeOf, wordParts, type ChooseQuiz, type JudgeQuiz, type OrderQuiz } from "@/lib/english/sentenceQuiz";

const S = "It would be dangerous to drink two bottles of juice and ride a bike.";
const OTHERS = [
  "The museum was famous for its beautiful paintings.",
  "She was nervous before the important interview.",
  "This soup is delicious but a little expensive.",
  "We stayed in a comfortable hotel near the river.",
  "The children were curious about the old castle.",
  "He gave a generous gift to his neighbour.",
];

describe("word shapes and the key word", () => {
  it("joins back to the sentence", () => {
    expect(wordParts(S).join("")).toBe(S);
  });
  it("finds the word the meaning hangs on", () => {
    const parts = wordParts(S);
    expect(parts[keyWordPart(parts)!]).toBe("dangerous");
  });
  it("classes words by ending", () => {
    expect(shapeOf("dangerous")).toBe("adj");
    expect(shapeOf("quickly")).toBe("ly");
    expect(shapeOf("bottles")).toBe("s");
  });
});

describe("distractors", () => {
  it("are other words of the same shape, never the sentence's own", () => {
    const d = distractors("dangerous", S, OTHERS, "x");
    expect(d).toHaveLength(3);
    for (const w of d) {
      expect(shapeOf(w)).toBe("adj");
      expect(S.toLowerCase()).not.toContain(` ${w} `);
    }
  });
});

describe("sentenceQuiz", () => {
  it("rotates choose, judge, choose, judge, order", () => {
    const kinds = [0, 1, 2, 3, 4].map((n) => sentenceQuiz(S, OTHERS, n, `u:${n}`)?.kind);
    expect(kinds).toEqual(["choose", "judge", "choose", "judge", "order"]);
  });
  it("choose: four options, the answer among them, the blank in place", () => {
    const q = sentenceQuiz(S, OTHERS, 0, "u") as ChooseQuiz;
    expect(q.options).toHaveLength(4);
    expect(q.options).toContain("dangerous");
    expect(q.before + q.answer + q.after).toBe(S);
  });
  it("judge: either the real sentence, or one word swapped with the fix among the options", () => {
    let real = 0;
    let swapped = 0;
    for (let i = 0; i < 30; i++) {
      const q = sentenceQuiz(S, OTHERS, 1, `seed${i}`) as JudgeQuiz;
      if (q.makesSense) {
        real++;
        expect(q.parts.join("")).toBe(S);
      } else {
        swapped++;
        expect(q.parts[q.wrongPart!]).not.toBe("dangerous");
        expect(q.fixOptions).toContain("dangerous");
        expect(q.fixOptions).toHaveLength(3);
      }
    }
    expect(real).toBeGreaterThan(0);
    expect(swapped).toBeGreaterThan(real);
  });
  it("order: shuffled, and right only in the original order", () => {
    const q = sentenceQuiz(S, OTHERS, 4, "u") as OrderQuiz;
    expect(q.shuffled).not.toEqual(q.chunks);
    expect(q.chunks.join(" ")).toBe(S);
    expect(orderIsRight(q, q.chunks)).toBe(true);
    expect(orderIsRight(q, q.shuffled)).toBe(false);
  });
  it("falls back to ordering when the book has too few other words", () => {
    expect(sentenceQuiz(S, [], 0, "u")?.kind).toBe("order");
  });
});

import { describe, expect, it } from "vitest";
import { mergeAnswerLines, pairedAnswers, parsePairedBlocks } from "@/lib/import/units";
import { itemsToText } from "@/lib/import/pdf-text";

// Synthetic sample in the "numbered prompts, then answers" drill-book layout.
const SAMPLE = `
1. 今日は雨が降っている
2. 私は毎朝コーヒーを飲む
It is raining today.
I drink coffee every
morning.
3. 彼はまだ来ていない
4. 夏は暑いが好きだ
5. 駅はここから遠い
He has not come yet.
Summer is hot.
However , I like it.
The station is far
from here.
２
６. 犬が庭で寝ている
The dog is sleeping in the garden.
`;

describe("parsePairedBlocks", () => {
  it("pairs numbered prompts with the answers that follow each block", () => {
    const parsed = parsePairedBlocks(SAMPLE);
    expect([...parsed.prompts.keys()]).toEqual([1, 2, 3, 4, 5, 6]);
    expect(parsed.blocks.map((b) => b.numbers)).toEqual([[1, 2], [3, 4, 5], [6]]);
    const { answers, mismatched } = pairedAnswers(parsed.blocks);
    expect(mismatched).toEqual([]);
    expect(answers.get(2)).toBe("I drink coffee every morning.");
    expect(answers.get(4)).toBe("Summer is hot. However, I like it.");
    expect(answers.get(5)).toBe("The station is far from here.");
    expect(answers.get(6)).toBe("The dog is sleeping in the garden.");
  });

  it("leaves mismatched blocks out instead of shifting answers, and merging fixes them", () => {
    const parsed = parsePairedBlocks("1. 一つ目\n2. 二つ目\nFirst answer that wraps\nOnto a capital line.\nSecond answer.\n");
    const before = pairedAnswers(parsed.blocks);
    expect(before.answers.size).toBe(0);
    expect(before.mismatched).toHaveLength(1);

    const fixed = mergeAnswerLines(parsed.blocks[0], 1);
    expect(fixed.answers).toEqual(["First answer that wraps Onto a capital line.", "Second answer."]);
    expect(pairedAnswers([fixed]).answers.get(2)).toBe("Second answer.");
  });

  it("ignores out-of-range merges", () => {
    const block = { numbers: [1], answers: ["A."] };
    expect(mergeAnswerLines(block, 0)).toBe(block);
    expect(mergeAnswerLines(block, 5)).toBe(block);
  });
});

describe("itemsToText", () => {
  const at = (str: string, x: number, y: number, width: number, hasEOL = false) => ({ str, x, y, width, hasEOL, transform: [10, 0, 0, 10, x, y] });

  it("keeps pdf.js space items, splits lines on baseline change and EOL", () => {
    const text = itemsToText([at("1.", 0, 100, 8), at(" ", 8, 100, 4), at("一つ目", 12, 100, 30), at("", 0, 80, 0, true), at("Hello", 0, 80, 25), at("world.", 40, 80, 30), at("Next", 0, 60, 20)]);
    expect(text).toBe("1. 一つ目\nHello world.\nNext");
  });

  it("does not split digits that touch", () => {
    expect(itemsToText([at("1", 0, 100, 5), at("0.", 5, 100, 8)])).toBe("10.");
  });
});

import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { checkWord, wordTest } from "@/lib/review/wordTest";

const v = (over: Partial<Vocabulary>): Vocabulary => ({ id: "x", languageId: "lang-en", word: "relieved", translation: "鬆了一口氣的", category: "everyday", exampleSentence: "I was relieved to hear that everyone was safe.", createdAt: "", updatedAt: "", ...over });

describe("word review is a test", () => {
  it("cues English in English and blanks the sentence", () => {
    const t = wordTest(v({}))!;
    expect(t.cue).toBe("happy because a worry or problem has ended");
    expect(t.sentence).toBe("I was _____ to hear that everyone was safe.");
  });
  it("never cues with Chinese; nothing to test from gives null", () => {
    expect(wordTest(v({ word: "lamp", exampleSentence: undefined }))).toBeNull();
    expect(wordTest(v({ languageId: "lang-ja", id: "n1", word: "猫", pronunciation: "ねこ", translation: "貓", exampleSentence: undefined }))).toBeNull();
  });
  it("checks the word, ignoring case and edge punctuation; Japanese accepts kana and romaji", () => {
    expect(checkWord(v({}), " Relieved. ")).toBe(true);
    expect(checkWord(v({}), "relief")).toBe(false);
    const ja = v({ languageId: "lang-ja", word: "猫", pronunciation: "ねこ" });
    expect(checkWord(ja, "ねこ")).toBe(true);
    expect(checkWord(ja, "neko")).toBe(true);
    expect(checkWord(ja, "いぬ")).toBe(false);
  });
});

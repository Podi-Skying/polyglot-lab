import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { glossOf } from "@/lib/cards/gloss";

const card = (over: Partial<Vocabulary>): Vocabulary => ({ id: "x", languageId: "lang-en", word: "calm", translation: "平靜的", category: "everyday", createdAt: "", updatedAt: "", ...over });

describe("meaning line under a word", () => {
  it("explains English in English: theme definition first", () => {
    expect(glossOf(card({}))).toBe("peaceful and quiet, not upset or excited");
  });
  it("uses the dictionary, or the card's own English meaning, never Chinese", () => {
    expect(glossOf(card({ word: "lamp", dictionary: { checkedAt: "", definition: "a device that gives light" } }))).toBe("a device that gives light");
    expect(glossOf(card({ word: "address", translation: "to speak or write to sb" }))).toBe("to speak or write to sb");
    expect(glossOf(card({ word: "lamp", translation: "燈" }))).toBeUndefined();
  });
  it("keeps the translation for other languages", () => {
    expect(glossOf(card({ languageId: "lang-ja", word: "猫", translation: "貓" }))).toBe("貓");
  });
});

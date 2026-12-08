import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";
import { discoveryQueue } from "@/lib/cards/discovery";
import { baseForms, isPhrase, judgeWord, pendingPriority, withPriority } from "@/lib/mailbox";
import { trainingQuestion } from "@/lib/cards/training";
import { glossOf } from "@/lib/cards/gloss";

const card = (id: string, word: string): Vocabulary => ({ id, languageId: "lang-en", word, translation: "x", category: "everyday", createdAt: "", updatedAt: "" });
const practised = (n: number) => ({ attempts: n }) as CardMastery;

describe("word mailbox", () => {
  it("finds the dictionary form of an inflected word", () => {
    expect(baseForms("Schemes")).toContain("scheme");
    expect(baseForms("studied")).toContain("study");
    expect(baseForms("planning")).toContain("plan");
    expect(baseForms("hoped")).toContain("hope");
  });

  it("tells learned, waiting, word-bank and brand-new words apart", () => {
    const vocab = [card("a", "scheme"), card("b", "harbour")];
    const mastery = new Map([["a", practised(3)]]);
    expect(judgeWord("schemes", vocab, mastery)).toMatchObject({ kind: "learned", card: { id: "a" } });
    expect(judgeWord("Harbour", vocab, mastery)).toMatchObject({ kind: "waiting", card: { id: "b" } });
    const bankWord = discoveryQueue([])[0].word.word;
    expect(judgeWord(bankWord, [], new Map())).toMatchObject({ kind: "bank" });
    expect(judgeWord("zyzzyva", vocab, mastery)).toEqual({ kind: "new", word: "zyzzyva" });
    expect(judgeWord("", vocab, mastery).kind).toBe("invalid");
    expect(judgeWord("你好", vocab, mastery).kind).toBe("invalid");
  });

  it("keeps the priority list newest first, without practised words", () => {
    expect(withPriority(["a", "b"], "b")).toEqual(["b", "a"]);
    const vocab = [card("a", "scheme"), card("b", "harbour")];
    expect(pendingPriority(["a", "b", "gone"], vocab, new Map([["a", practised(1)]])).map((v) => v.id)).toEqual(["b"]);
  });

  it("takes a phrase as it is and trains it like a word, in English", () => {
    expect(isPhrase("Nature  calls")).toBe(true);
    expect(isPhrase("scheme")).toBe(false);
    expect(baseForms("nature calls")).toEqual(["nature calls"]);
    expect(judgeWord("Number Two", [card("p", "number two")], new Map())).toMatchObject({ kind: "waiting", card: { id: "p" } });
    expect(judgeWord("nature calls", [], new Map())).toEqual({ kind: "new", word: "nature calls" });
    const phrase: Vocabulary = {
      ...card("n", "nature calls"),
      translation: "要去上廁所",
      partOfSpeech: "phrase",
      category: "collocation",
      exampleSentence: "Hang on, nature calls. Back in a minute.",
      dictionary: { checkedAt: "2026-12-08", definition: "said when you need to go to the toilet" },
    };
    expect(glossOf(phrase)).toBe("said when you need to go to the toilet");
    const pool = ["scheme", "harbour", "resilient", "number two", "anchor"].map((w, i) => ({ ...card(`c${i}`, w), dictionary: { checkedAt: "x", definition: `meaning of ${w}` } }));
    let seed = 3;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 30; k++) {
      const q = trainingQuestion(phrase, undefined, [phrase, ...pool], { rand });
      expect(JSON.stringify(q)).not.toMatch(/上廁所/);
    }
  });
});

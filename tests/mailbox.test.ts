import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";
import { discoveryQueue } from "@/lib/cards/discovery";
import { baseForms, judgeWord, pendingPriority, withPriority } from "@/lib/mailbox";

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
});

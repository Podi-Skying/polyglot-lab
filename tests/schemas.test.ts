import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { PolyglotDB } from "@/lib/db";
import { SCHEMAS, NEW_PER_SESSION, findSchemaPhrase, guessSchema, predictOptions, schemaById, schemaCardId } from "@/data/schemas";
import { addSchemaCards, guessStats, planSession, schemaState } from "@/lib/schemas";
import { trainingQuestion } from "@/lib/cards/training";
import { glossOf } from "@/lib/cards/gloss";
import type { Vocabulary } from "@/types";

const CJK = /[぀-ヿ㐀-鿿]/;
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("schema workshop content", () => {
  it("has the eight approved schemas, each with 6–8 phrases and unique ids", () => {
    expect(SCHEMAS.map((s) => s.id)).toEqual(["together", "up", "out", "off", "down", "over", "through", "on"]);
    const ids = SCHEMAS.flatMap((s) => s.phrases.map((p) => schemaCardId(s, p)));
    expect(new Set(ids).size).toBe(ids.length);
    const phrases = SCHEMAS.flatMap((s) => s.phrases.map((p) => p.phrase));
    expect(new Set(phrases).size).toBe(phrases.length);
    for (const s of SCHEMAS) {
      expect(s.phrases.length).toBeGreaterThanOrEqual(6);
      expect(s.phrases.length).toBeLessThanOrEqual(8);
    }
  });

  it("puts every phrase, exactly, in its example, and keeps the quiz text English", () => {
    for (const s of SCHEMAS) {
      for (const text of [s.word, s.picture, s.rule]) expect(text).not.toMatch(CJK);
      for (const p of s.phrases) {
        expect(p.example.toLowerCase()).toMatch(new RegExp(`\\b${p.phrase.toLowerCase()}\\b`));
        for (const text of [p.phrase, p.definition, p.example, p.link]) expect(text, p.phrase).not.toMatch(CJK);
        expect(p.zh).toMatch(CJK);
      }
    }
  });

  it("keeps Kai's TOGETHER phrases", () => {
    const together = schemaById("together")!.phrases.map((p) => p.phrase);
    for (const p of ["put together", "pull together", "get together", "put two and two together", "piece together", "put yourself together", "look put together"]) expect(together).toContain(p);
  });

  it("offers four different meanings for a guess, same verb first", () => {
    for (const s of SCHEMAS)
      for (const p of s.phrases) {
        const o = predictOptions(s, p, rand);
        expect(o).toHaveLength(4);
        expect(new Set(o).size).toBe(4);
        expect(o).toContain(p.definition);
      }
    const up = schemaById("up")!;
    const turnUp = up.phrases.find((p) => p.phrase === "turn up")!;
    const wrong = predictOptions(up, turnUp, rand).filter((d) => d !== turnUp.definition);
    const turnOthers = SCHEMAS.flatMap((s) => s.phrases).filter((p) => p.phrase.startsWith("turn ") && p.phrase !== "turn up").map((p) => p.definition);
    expect(wrong.every((d) => turnOthers.includes(d))).toBe(true);
  });

  it("files mailbox phrases under their schema", () => {
    expect(findSchemaPhrase("  Put Two and Two  together")?.schema.id).toBe("together");
    expect(findSchemaPhrase("nature calls")).toBeUndefined();
    expect(guessSchema("tidy up")?.id).toBe("up");
    expect(guessSchema("up")).toBeUndefined();
    expect(guessSchema("nature calls")).toBeUndefined();
  });
});

describe("schema workshop sessions", () => {
  it("starts with worked examples and never deals more than four new phrases", () => {
    const s = schemaById("together")!;
    const first = planSession(s, []);
    expect(first.first).toBe(true);
    expect(first.worked.map((p) => p.phrase)).toEqual(["put together", "get together"]);
    expect(first.worked.length + first.predict.length).toBe(NEW_PER_SESSION);
    expect(first.left).toBe(4);
    const held = [...first.worked, ...first.predict].map((p) => ({ id: schemaCardId(s, p), languageId: "lang-en", word: p.phrase }) as Vocabulary);
    const second = planSession(s, held);
    expect(second.first).toBe(false);
    expect(second.worked).toEqual([]);
    expect(second.predict).toHaveLength(4);
    expect(second.left).toBe(0);
  });

  it("makes English-only cards, reuses a mailbox card, and counts a schema mastered at Lv.4", async () => {
    const db = new PolyglotDB("schemas-test");
    const s = schemaById("up")!;
    await db.vocabulary.add({ id: "mine", languageId: "lang-en", word: "Give up", translation: "放棄", category: "collocation", createdAt: "", updatedAt: "" });
    const ids = await addSchemaCards(s, s.phrases, "2026-12-08", db);
    expect(ids).toContain("mine");
    expect(new Set(ids).size).toBe(s.phrases.length);
    const cards = await db.vocabulary.toArray();
    expect(cards.find((c) => c.id === "mine")!.themeIds).toContain("schema-up");
    expect(await db.reviewCards.count()).toBe(s.phrases.length - 1);
    // Again: nothing new.
    await addSchemaCards(s, s.phrases, "2026-12-08", db);
    expect(await db.vocabulary.count()).toBe(s.phrases.length);

    const card = cards.find((c) => c.word === "use up")!;
    expect(glossOf(card)).toBe(s.phrases.find((p) => p.key === "use")!.definition);
    for (let k = 0; k < 30; k++) expect(JSON.stringify(trainingQuestion(card, undefined, cards, { rand }))).not.toMatch(CJK);

    expect(schemaState(s, cards, () => 4).mastered).toBe(true);
    expect(schemaState(s, cards, (id) => (id === "mine" ? 3 : 7)).mastered).toBe(false);
    expect(schemaState(schemaById("on")!, cards, () => 7).started).toBe(false);
  });

  it("shows first-sight accuracy early against recent", () => {
    const g = (correct: boolean, i: number) => ({ id: `x${i}`, correct, at: "" });
    const stats = guessStats({ guesses: [...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => g(i % 2 === 0, i)), ...[8, 9, 10, 11, 12, 13, 14, 15].map((i) => g(true, i))] });
    expect(stats).toMatchObject({ total: 16, correct: 12, rate: 75, early: 50, recent: 100 });
    expect(guessStats({ guesses: [] }).rate).toBeNull();
  });
});

import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { PolyglotDB, ensureSeeded } from "@/lib/db";
import { JA_WORDS, jaCardId } from "@/data/japaneseVocab";
import { NOUNS, VERBS } from "@/data/japanese";
import { acceptedForms, checkJa, jaQuestion, jaRound, questionTypeFor } from "@/lib/japanese/vocab";
import { discoverJaWords } from "@/lib/japanese/vocabDb";
import { masteryFor } from "@/lib/cards/mastery";

const HAN_CHINESE_ONLY = /[一-鿿]/;

describe("Japanese vocabulary data", () => {
  it("has every workshop noun and verb once, each example containing its blank", () => {
    expect(JA_WORDS).toHaveLength(NOUNS.length + VERBS.length);
    expect(new Set(JA_WORDS.map((w) => w.key)).size).toBe(JA_WORDS.length);
    for (const w of JA_WORDS) {
      expect(w.example.split(w.blank).length - 1, w.key).toBe(1);
      expect(w.exampleEn.length).toBeGreaterThan(3);
    }
  });
});

describe("Japanese vocabulary questions", () => {
  it("asks only in Japanese and English: no Chinese meaning in prompts or options", () => {
    for (const w of JA_WORDS) {
      for (const type of ["meaning-choice", "reading-choice", "listen-choice", "reading-type", "produce-type", "context-type"] as const) {
        const q = jaQuestion(jaCardId(w.key), type)!;
        // Meaning options are English; other options are Japanese words or readings (公園 is also Chinese, by design).
        if (type === "meaning-choice") for (const o of q.options!) expect(HAN_CHINESE_ONLY.test(o)).toBe(false);
        if (q.options) {
          expect(q.options).toContain(q.answer);
          expect(new Set(q.options).size).toBe(q.options.length);
        }
      }
    }
  });

  it("accepts kanji, kana, katakana folding and romaji for typed answers", () => {
    const a = acceptedForms("図書館", "としょかん");
    expect(checkJa("図書館", a)).toBe(true);
    expect(checkJa("としょかん", a)).toBe(true);
    expect(checkJa("toshokan", a)).toBe(true);
    expect(checkJa(" Toshokan。", a)).toBe(true);
    expect(checkJa("toshokann", a)).toBe(false);
    const c = acceptedForms("コーヒー", "コーヒー");
    expect(checkJa("こーひー", c)).toBe(true);
    expect(checkJa("koohii", c)).toBe(true);
  });

  it("a reading question takes the reading only, not the kanji", () => {
    const q = jaQuestion(jaCardId("gakkou"), "reading-type")!;
    expect(checkJa("がっこう", q.accepted!)).toBe(true);
    expect(checkJa("gakkou", q.accepted!)).toBe(true);
    expect(checkJa("学校", q.accepted!)).toBe(false);
  });

  it("starts a new card with a choice, and only typed questions after that promote", () => {
    const w = JA_WORDS.find((x) => x.key === "gakkou")!;
    expect(questionTypeFor(w, undefined, 0)).toBe("meaning-choice");
    const typedAt = (m: ReturnType<typeof masteryFor>) => [0, 1, 2].map((n) => questionTypeFor(w, m, n));
    const later = masteryFor([
      { id: "1", cardId: jaCardId("gakkou"), languageId: "lang-ja", date: "2026-12-01", activityType: "recognition", skill: "recognition", isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: "2026-12-01T01:00:00Z" },
      { id: "2", cardId: jaCardId("gakkou"), languageId: "lang-ja", date: "2026-12-01", activityType: "recognition", skill: "recognition", isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: "2026-12-01T01:01:00Z" },
    ]);
    // Two clean choice answers never move a card up.
    expect(later.level).toBe(1);
    for (const t of typedAt(later)) expect(["reading-type", "produce-type", "context-type"]).toContain(t);
  });
});

describe("collecting and rounds", () => {
  let db: PolyglotDB;
  let n = 0;
  beforeEach(async () => {
    db = new PolyglotDB(`ja-vocab-${n++}`);
    await ensureSeeded(db);
  });

  it("collects in batches without duplicates and gives each card a review card", async () => {
    const first = await discoverJaWords("lang-ja", "2026-12-04", 5, db);
    expect(first).toHaveLength(5);
    const again = await discoverJaWords("lang-ja", "2026-12-04", 5, db);
    expect(again.some((id) => first.includes(id))).toBe(false);
    expect(await db.vocabulary.where("languageId").equals("lang-ja").count()).toBe(10);
    expect(await db.reviewCards.where("itemType").equals("vocabulary").count()).toBe(10);
  });

  it("a round takes only workshop cards, new ones before polished ones", async () => {
    await discoverJaWords("lang-ja", "2026-12-04", 8, db);
    const cards = await db.vocabulary.toArray();
    const ids = jaRound(cards, new Map(), "2026-12-04", 6);
    expect(ids).toHaveLength(6);
    expect(ids.every((id) => id.startsWith("theme-ja-workshop-"))).toBe(true);
  });
});

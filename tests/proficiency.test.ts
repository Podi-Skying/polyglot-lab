import { describe, expect, it } from "vitest";
import type { CardAttempt, Vocabulary } from "@/types";
import { placementEstimate, PLACEMENT_MIN_WORDS } from "@/lib/game/proficiency";
import { cefrLevel, type CefrTable } from "@/lib/cefr";
import { defaultProficiency } from "@/data/seed/defaults";

const table: CefrTable = {};
const words: Vocabulary[] = [];
const attempts: CardAttempt[] = [];
const add = (word: string, level: "B1" | "B2" | "C1", right: boolean, hint = false) => {
  table[word] = level;
  const id = `v-${word}`;
  words.push({ id, languageId: "lang-en", word, translation: "", category: "academic", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-01T00:00:00.000Z", legacy: { level: 4, importedAt: "2026-12-01T00:00:00.000Z" } } as Vocabulary);
  attempts.push({ id: `a-${word}`, cardId: id, languageId: "lang-en", date: "2026-12-02", activityType: "recall", skill: "recall", isCorrect: right, hintUsed: hint, answerRevealed: false, attemptedAt: "2026-12-02T09:00:00.000Z" });
};
for (let i = 0; i < PLACEMENT_MIN_WORDS; i++) add(`bone${i}`, "B1", true);
for (let i = 0; i < PLACEMENT_MIN_WORDS; i++) add(`btwo${i}`, "B2", i < 4);
for (let i = 0; i < PLACEMENT_MIN_WORDS; i++) add(`cone${i}`, "C1", i < 2);
const lookup = (w: string, p?: string) => cefrLevel(table, w, p);

describe("placement estimate", () => {
  it("is the highest band with enough re-tested words answered right", () => {
    const e = placementEstimate(words, attempts, lookup);
    expect(e.level).toBe("B2");
    expect(e.words).toBe(15);
    expect(e.lastDate).toBe("2026-12-02");
  });

  it("gives no level without the CEFR list or enough words", () => {
    expect(placementEstimate(words, attempts, null).level).toBeNull();
    expect(placementEstimate(words.slice(0, 3), attempts, lookup).level).toBeNull();
  });

  it("a right answer with a hint doesn't place a card; a wrong one does", () => {
    const hinted = attempts.map((a) => ({ ...a, hintUsed: true }));
    const e = placementEstimate(words, hinted, lookup);
    expect(e.words).toBe(attempts.filter((a) => !a.isCorrect).length);
    expect(e.bands.every((b) => b.right === 0)).toBe(true);
  });
});

describe("starting levels", () => {
  it("keep self-assessment and exam result as separate records", () => {
    const r = defaultProficiency("2026-12-03T00:00:00.000Z");
    expect(r.filter((x) => x.languageId === "lang-en").map((x) => x.source).sort()).toEqual(["official", "self"]);
    expect(r.find((x) => x.languageId === "lang-ja")?.source).toBe("self");
    expect(new Set(r.map((x) => x.id)).size).toBe(r.length);
  });
});

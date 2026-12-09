import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { CLOZE_PASSAGES, fillPassage, passageSegments } from "@/data/clozePassages";
import { IELTS_POOL } from "@/data/ieltsPool";
import { READING_ARTICLES } from "@/data/reading";
import { THEMES } from "@/data/realms";
import { SCHEMAS } from "@/data/schemas";
import { gapSentence, gradePassage, passageQuestion, passageResults, reviewPassage, trainingQuestion } from "@/lib/cards/training";
import { masteryFor, type CardMastery } from "@/lib/cards/mastery";

const EMOTIONS = THEMES.find((t) => t.id === "emotions")!.words.map((w) => w.key);
const PHRASES = SCHEMAS.flatMap((x) => x.phrases.map((ph) => ph.phrase.toLowerCase()));
const ALL_KEYS = [...IELTS_POOL.map((w) => w.key), ...EMOTIONS, ...PHRASES];
const card = (word: string, extra: Partial<Vocabulary> = {}): Vocabulary => ({
  id: `ielts-${word}`,
  languageId: "lang-en",
  word,
  translation: word,
  partOfSpeech: "n.",
  category: "academic",
  definition: undefined,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  dictionary: { checkedAt: "2026-12-01T00:00:00.000Z", definition: `the meaning of ${word}` },
  ...extra,
} as Vocabulary);
const tried = (id: string, n = 1) =>
  masteryFor(
    Array.from({ length: n }, (_, i) => ({ id: `${id}-${i}`, cardId: id, languageId: "lang-en", date: `2026-11-0${i + 1}`, activityType: "recall" as const, skill: "recall" as const, isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: `2026-11-0${i + 1}T09:00:00.000Z` })),
  );
// Asked at the Recall stage (a card met once), where the typed cloze is.
const recallStage = (id: string): CardMastery => ({ ...tried(id), level: 2 as CardMastery["level"] });

describe("summary completion passages", () => {
  it("each passage is three sentences with three to five gaps, each used once, for different pool, emotions or phrase cards", () => {
    const keys = new Set(ALL_KEYS);
    for (const x of CLOZE_PASSAGES) {
      const nums = passageSegments(x.text).filter((s) => typeof s === "number");
      expect(nums.sort()).toEqual(x.gaps.map((_, i) => i));
      expect(x.gaps.length, x.id).toBeGreaterThanOrEqual(3);
      expect(x.gaps.length, x.id).toBeLessThanOrEqual(5);
      expect(new Set(x.gaps.map((g) => g.key)).size, x.id).toBe(x.gaps.length);
      expect(fillPassage(x).split(/(?<=[.!?])\s+(?=[A-Z])/), x.id).toHaveLength(3);
      // Gaps are numbered in reading order.
      expect(passageSegments(x.text).filter((s) => typeof s === "number"), x.id).toEqual(x.gaps.map((_, i) => i));
      for (const g of x.gaps) {
        expect(keys.has(g.key), g.key).toBe(true);
        // The answer is a form of the word, not another word.
        // A phrase keeps its last word ("come up with" → "came up with"); a word keeps its start.
        if (/\s/.test(g.key)) expect(g.answer.toLowerCase().split(" ").at(-1), `${g.key} → ${g.answer}`).toBe(g.key.split(" ").at(-1));
        else expect(g.answer.toLowerCase().startsWith(g.key.slice(0, 4)), `${g.key} → ${g.answer}`).toBe(true);
        expect((g.alts ?? []).map((a) => a.toLowerCase())).not.toContain(g.answer.toLowerCase());
      }
      expect(fillPassage(x)).not.toMatch(/[{}]/);
      expect(x.text).not.toMatch(/[㐀-鿿]/);
    }
  });

  it("covers every IELTS pool word, emotions word and schema phrase in one or two passages", () => {
    const all = CLOZE_PASSAGES.flatMap((x) => x.gaps.map((g) => g.key));
    expect(new Set(all)).toEqual(new Set(ALL_KEYS));
    for (const k of new Set(all)) expect(all.filter((x) => x === k).length, k).toBeLessThanOrEqual(2);
    expect(CLOZE_PASSAGES).toHaveLength(54);
  });

  it("asks a pool word in its passage; words not met yet stay printed", () => {
    const theory = card("theory");
    const assume = card("assume", { partOfSpeech: "v." });
    const mastery = new Map([[theory.id, recallStage(theory.id)]]);
    const q = trainingQuestion(theory, mastery.get(theory.id), [theory, assume], { rand: () => 0, mastery });
    expect(q.type).toBe("summary-completion");
    expect(q.passage!.gaps.map((g) => g.cardId)).toEqual([theory.id]);
    const text = q.passage!.segments.filter((s) => typeof s === "string").join("");
    expect(text).toContain("assumed");
    expect(text).not.toContain("theory");
    expect(q.passage!.gaps[0].alts).toContain("hypothesis");
    // Level 1–2: the definition is listed as a hint.
    expect(q.passage!.gaps[0].hint).toMatch(/explain why something happens/);
  });

  it("makes a gap of every word in the passage the learner has met", () => {
    const theory = card("theory");
    const assume = card("assume", { partOfSpeech: "v." });
    const mastery = new Map([
      [theory.id, recallStage(theory.id)],
      [assume.id, tried(assume.id, 3)],
    ]);
    const q = trainingQuestion(theory, mastery.get(theory.id), [theory, assume], { rand: () => 0, mastery });
    expect(q.passage!.gaps.map((g) => g.answer)).toEqual(["assumed", "theory"]);
    expect(gapSentence(q, 1)).toMatch(/^For centuries, scholars simply assumed .* test this theory\.$/);
  });

  it("ends a round with a written passage when two of its words share one", () => {
    const cards = ["assume", "theory", "evident", "policy"].map((w) => card(w));
    const q = passageQuestion(cards, () => 0.4)!;
    expect(q.type).toBe("passage-cloze");
    expect(new Set(q.passage!.gaps.map((g) => g.answer))).toEqual(new Set(["assumed", "theory", "evident"]));
    expect(new Set(q.bank)).toEqual(new Set(["assumed", "theory", "evident"]));
  });

  it("asks a Reading Room word with the sentences around it in its article", () => {
    const article = READING_ARTICLES[0];
    const sentence = article.paragraphs[1].split(/(?<=[.!?])\s+(?=[A-Z])/)[1];
    const word = sentence.split(/\s+/).find((w) => /^[a-z]{7,}$/.test(w))!;
    const c = card(word, { id: "v-read", source: `Reading Room · ${article.title}`, exampleSentence: sentence });
    const mastery = new Map([[c.id, recallStage(c.id)]]);
    const q = trainingQuestion(c, mastery.get(c.id), [c], { rand: () => 0, mastery });
    expect(q.type).toBe("summary-completion");
    const [before, gap, after] = q.passage!.segments;
    expect(gap).toBe(0);
    expect(String(before).length + String(after).length).toBeGreaterThan(sentence.length);
    expect(`${before}${word}${after}`).toContain(sentence);
  });

  it("tests a word in the daily review in its passage, as typed recall", () => {
    const theory = card("theory");
    const assume = card("assume", { partOfSpeech: "v." });
    const mastery = new Map([
      [theory.id, tried(theory.id, 3)],
      [assume.id, tried(assume.id, 2)],
    ]);
    const q = reviewPassage(theory, [theory, assume], mastery, () => 0)!;
    expect(q.type).toBe("summary-completion");
    expect(q.passage!.gaps.map((g) => g.answer)).toEqual(["assumed", "theory"]);
    expect(q.passage!.gaps.find((g) => g.cardId === theory.id)!.skill).toBe("recall");
    // Graded per gap: the card's word, another word that fits, a wrong one.
    expect(gradePassage(q.passage!, ["assumed", "hypothesis"], false)).toEqual(["correct", "synonym"]);
    expect(gradePassage(q.passage!, ["knew", "theory"], false)).toEqual(["wrong", "correct"]);
    expect(gradePassage(q.passage!, ["assumed", "theory"], false, true)).toEqual(["wrong", "wrong"]);
    // A word with no passage keeps the one-sentence test.
    expect(reviewPassage(card("temporary"), [card("temporary")], new Map())).toBeNull();
  });

  it("asks a word with no passage in two or three of its own sentences, counted as one answer", () => {
    const c = card("scheme", {
      id: "v-scheme",
      exampleSentence: "The council started a scheme to plant more trees.",
      dictionary: { checkedAt: "", definition: "an official plan for doing something", example: "A new recycling scheme begins next month.", senses: [{ definition: "a clever plan", example: "Their schemes to get rich never worked.", pos: "noun" }] },
    });
    const q = reviewPassage(c, [c], new Map([[c.id, tried(c.id)]]), () => 0)!;
    expect(q.type).toBe("summary-completion");
    expect(q.passage!.gaps.map((g) => g.answer)).toEqual(["scheme", "scheme", "schemes"]);
    expect(new Set(q.passage!.gaps.map((g) => g.cardId))).toEqual(new Set([c.id]));
    // The definition is listed once.
    expect(q.passage!.gaps.filter((g) => g.hint)).toHaveLength(1);
    // One answer for the card: right only if every gap is.
    const v = gradePassage(q.passage!, ["scheme", "plan", "schemes"], false);
    expect(passageResults(q.passage!, v)).toEqual([{ cardId: c.id, index: 0, verdict: "wrong" }]);
    expect(passageResults(q.passage!, gradePassage(q.passage!, ["scheme", "scheme", "schemes"], false))[0].verdict).toBe("correct");
    // One sentence only: nothing to build, so the one-sentence test stays.
    expect(reviewPassage({ ...c, dictionary: undefined }, [c], new Map())).toBeNull();
  });
});

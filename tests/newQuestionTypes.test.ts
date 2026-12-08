import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { CLOSE_GROUPS, DIALOGUES, GRADATIONS, HYPERNYMS } from "@/data/questionData";
import { IELTS_POOL } from "@/data/ieltsPool";
import { THEMES } from "@/data/realms";
import { trainingQuestion, type TrainingQuestion } from "@/lib/cards/training";
import { masteryFor, type CardMastery } from "@/lib/cards/mastery";

const known = new Map([...THEMES.flatMap((t) => t.words), ...IELTS_POOL].map((w) => [w.word.toLowerCase(), w]));
const card = (word: string): Vocabulary => {
  const w = known.get(word)!;
  return { id: `v-${word}`, languageId: "lang-en", word, translation: word, partOfSpeech: w.partOfSpeech, category: "academic", createdAt: "", updatedAt: "", exampleSentence: w.example, dictionary: { checkedAt: "", definition: w.definition } } as Vocabulary;
};
const recall = (id: string): CardMastery => ({
  ...masteryFor([{ id: "x", cardId: id, languageId: "lang-en", date: "2026-11-01", activityType: "recognition", skill: "recognition", isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: "2026-11-01T09:00:00.000Z" }]),
});
/** Every question the generators can make for a card at first meeting, over many random picks. */
function kinds(c: Vocabulary, pool: Vocabulary[], m?: CardMastery): TrainingQuestion[] {
  return Array.from({ length: 80 }, (_, i) => trainingQuestion(c, m, pool, { rand: () => (i * 0.0123) % 1 }));
}

describe("dialogue completion, semantic gradation and word groups", () => {
  it("each dialogue has one gap and its word is a theme or pool word", () => {
    for (const dl of DIALOGUES) {
      expect(known.has(dl.word), dl.word).toBe(true);
      expect(dl.lines.map((l) => l[1]).join(" ").match(/\{0\}/g)).toHaveLength(1);
      expect(dl.lines.map((l) => l[1]).join(" ")).not.toMatch(/[㐀-鿿]/);
    }
    expect(new Set(DIALOGUES.map((x) => x.word)).size).toBe(DIALOGUES.length);
  });

  it("each scale has three or more different words and no word on two scales", () => {
    const all = GRADATIONS.flatMap((g) => g.words);
    expect(new Set(all).size).toBe(all.length);
    for (const g of GRADATIONS) expect(g.words.length).toBeGreaterThanOrEqual(3);
  });

  it("groups are for pool words, with enough groups for wrong options", () => {
    for (const w of Object.keys(HYPERNYMS)) expect(known.has(w), w).toBe(true);
    expect(new Set(Object.values(HYPERNYMS)).size).toBeGreaterThanOrEqual(6);
    for (const pair of CLOSE_GROUPS) for (const g of pair) expect(Object.values(HYPERNYMS)).toContain(g);
  });

  it("asks a dialogue with options at first meeting, and typed later", () => {
    const pool = ["anxious", "calm", "relieved", "confident", "grateful"].map(card);
    const first = kinds(pool[0], pool).find((q) => q.type === "dialogue-completion")!;
    expect(first.kind).toBe("choose");
    expect(first.options).toHaveLength(4);
    expect(first.options!.map((o) => o.label)).not.toContain("nervous");
    expect(first.dialogue!.some((l) => l.text.includes("______"))).toBe(true);
    const later = kinds(pool[0], pool, recall(pool[0].id)).find((q) => q.type === "dialogue-completion")!;
    expect(later.kind).toBe("type");
    expect(later.synonyms).toContain("nervous");
  });

  it("asks a gradation in shuffled order, with the scale as the prompt", () => {
    const c = card("exhausted");
    const q = kinds(c, [c]).find((x) => x.type === "semantic-gradation")!;
    expect(q.kind).toBe("order");
    expect(q.order).toEqual(["rested", "tired", "exhausted"]);
    expect(q.options!.map((o) => o.label).join()).not.toBe("rested,tired,exhausted");
    expect(q.answerKey).toBe("rested < tired < exhausted");
  });

  it("asks the word's group with three other groups, never a close one", () => {
    const c = card("protest");
    const asked = kinds(c, [c]).filter((x) => x.type === "hypernym");
    expect(asked.length).toBeGreaterThan(0);
    for (const q of asked) {
      expect(q.answerKey).toBe("public action");
      expect(q.options!.map((o) => o.key)).not.toContain("disagreement");
      expect(q.options).toHaveLength(4);
    }
  });

  it("gives a phrase card phrases as wrong options, and a word card words", () => {
    const phrase = { ...card("calm"), id: "v-piece", word: "piece together", partOfSpeech: "phrasal verb", exampleSentence: "Detectives tried to piece together what had happened that night.", dictionary: { checkedAt: "", definition: "to work out the whole story from separate bits of information" } } as Vocabulary;
    const words = ["anxious", "calm", "relieved", "confident", "grateful", "assess", "assume"].map(card);
    // Types whose options are words or phrases (not definitions).
    const wordOptions = new Set(["sentence-completion", "definition-match", "dialogue-completion", "audio-word"]);
    let phraseQs = 0;
    for (let i = 0; i < 60; i++) {
      const q = trainingQuestion(phrase, undefined, [phrase, ...words], { rand: () => (i * 0.0171) % 1 });
      const labels = (q.options ?? []).map((o) => o.label);
      if (wordOptions.has(q.type)) {
        phraseQs++;
        for (const l of labels) expect(l, `${q.type}: ${labels.join(" | ")}`).toMatch(/\s/);
      }
    }
    expect(phraseQs).toBeGreaterThan(0);
    for (let i = 0; i < 40; i++) {
      const q = trainingQuestion(words[0], undefined, [phrase, ...words], { rand: () => (i * 0.0171) % 1 });
      if (wordOptions.has(q.type)) for (const o of q.options ?? []) expect(o.label).not.toMatch(/\s/);
    }
  });
});

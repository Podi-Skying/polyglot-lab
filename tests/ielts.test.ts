import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { spellingPattern, trainingQuestion } from "@/lib/cards/training";
import { masteryFor } from "@/lib/cards/mastery";
import { parseEntries } from "@/lib/dictionary";

const card = (word: string, extra: Partial<Vocabulary> = {}): Vocabulary => ({
  id: `v-${word}`,
  languageId: "lang-en",
  word,
  translation: `${word}（中文）`,
  partOfSpeech: "adj.",
  category: "academic",
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...extra,
});

const target = card("significant", {
  dictionary: { checkedAt: "2026-12-03T00:00:00.000Z", definition: "Having noticeable effect or importance.", synonyms: ["important", "notable"], antonyms: ["insignificant"] },
});
const pool = [target, card("temporary"), card("accidental"), card("minor"), card("fragile")];
// A fixed sequence of "random" numbers picks each variant in turn.
const seq = (v: number) => () => v;

describe("IELTS question types", () => {
  it("first meeting: meaning, definition or synonym, each with one right option", () => {
    const seen = new Set<string>();
    for (const r of [0, 0.4, 0.8]) {
      const q = trainingQuestion(target, undefined, pool, { rand: seq(r) });
      seen.add(q.variant);
      expect(q.kind).toBe("choose");
      expect(q.options).toHaveLength(4);
      expect(q.options!.filter((o) => o.cardId === target.id)).toHaveLength(1);
      if (q.variant === "synonym") expect(q.options!.find((o) => o.cardId === target.id)!.label).toBe("important");
      if (q.variant === "definition") expect(q.prompt).toMatch(/noticeable/);
    }
    expect(seen).toEqual(new Set(["meaning", "definition", "synonym"]));
  });

  it("a definition that gives the word away isn't used", () => {
    const leaky = card("pollution", { dictionary: { checkedAt: "x", definition: "The act of polluting the air." } });
    for (const r of [0, 0.5, 0.9]) expect(trainingQuestion(leaky, undefined, [leaky, ...pool], { rand: seq(r) }).variant).toBe("meaning");
  });

  it("Levels 1–2 can spell with letters shown; from Level 3 the English definition is a cue", () => {
    const D = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
    const at = (d: string) => ({ id: d, cardId: target.id, languageId: "lang-en", date: d, activityType: "recall" as const, skill: "recall" as const, isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: `${d}T09:00:00.000Z` });
    const l1 = masteryFor([at(D(1))]);
    expect(trainingQuestion(target, l1, pool, { rand: seq(0.9) })).toMatchObject({ variant: "spelling", kind: "type", pattern: "s_g_i_i_a_t" });
    const l3 = masteryFor([at(D(1)), at(D(2)), at(D(4))]);
    expect(l3.level).toBe(3);
    expect(trainingQuestion(target, l3, pool, { rand: seq(0.9) })).toMatchObject({ variant: "definition", kind: "type", accepted: ["significant"] });
  });

  it("spelling patterns keep the first letter and spaces", () => {
    expect(spellingPattern("policy")).toBe("p_l_c_");
    expect(spellingPattern("best man")).toBe("b_s_ m_n");
  });

  it("reads synonyms, antonyms and an example from a dictionary entry", () => {
    const e = parseEntries(
      [
        {
          meanings: [
            {
              partOfSpeech: "adjective",
              synonyms: ["Important", "notable", "significant", "of note"],
              antonyms: ["insignificant"],
              definitions: [{ definition: "Having noticeable effect.", example: "A significant change in the weather." }],
            },
          ],
        },
      ],
      "significant",
    );
    expect(e.synonyms).toEqual(["important", "notable"]);
    expect(e.antonyms).toEqual(["insignificant"]);
    expect(e.example).toMatch(/significant change/);
  });
});

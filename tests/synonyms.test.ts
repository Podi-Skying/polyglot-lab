import { describe, expect, it } from "vitest";
import { SYNONYMS, areSynonyms, synonymsOf } from "@/data/synonyms";
import { IELTS_POOL } from "@/data/ieltsPool";
import { BOSSES, THEMES } from "@/data/realms";
import { checkAnswer } from "@/lib/cards/answer";
import { judge } from "@/lib/cards/battle";
import { passageQuestion, trainingQuestion } from "@/lib/cards/training";
import { isSynonymAnswer } from "@/lib/review/wordTest";
import type { Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";

/** A card past its first meeting: asked to recall it. */
const recalling = { needsPlacement: false, level: 3, attempts: 4, applicationContexts: 0, scores: { recognition: 80, recall: 50, listening: 80, application: 0, spelling: 50, retention: 50 } } as unknown as CardMastery;

const words = [...IELTS_POOL, ...THEMES.filter((t) => t.languageCode === "en").flatMap((t) => t.words)];
const card = (id: string, word: string, example?: string): Vocabulary => ({
  id,
  languageId: "lang-en",
  word,
  translation: "x",
  partOfSpeech: "adj.",
  exampleSentence: example,
  category: "everyday",
  createdAt: "",
  updatedAt: "",
  dictionary: { checkedAt: "x", definition: `meaning of ${word}` },
});
let seed = 11;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("synonym list", () => {
  it("lists only IELTS pool and English theme words, in plain English, never the word itself", () => {
    const known = new Set(words.map((w) => w.word.toLowerCase()));
    for (const [k, list] of Object.entries(SYNONYMS)) {
      expect(known.has(k), k).toBe(true);
      expect(list.length, k).toBeGreaterThan(0);
      for (const s of list) {
        expect(s, k).toMatch(/^[a-z][a-z' -]*$/);
        expect(s, k).not.toBe(k);
      }
      expect(new Set(list).size, k).toBe(list.length);
    }
  });

  it("never leaves two right answers in a boss's choice question", () => {
    for (const b of BOSSES) {
      const t = THEMES.find((x) => x.id === b.themeId)!;
      const w = (k: string) => t.words.find((x) => x.key === k)?.word ?? k;
      for (const q of b.questions) for (const d of q.distractors ?? []) expect(areSynonyms(w(q.answer), w(d)), `${q.id}: ${d}`).toBe(false);
    }
  });
});

describe("synonym answers", () => {
  it("counts a listed synonym as right but not as the card's word", () => {
    expect(checkAnswer("significant", ["major"], synonymsOf("major"))).toBe("synonym");
    expect(checkAnswer("Major", ["major"], synonymsOf("major"))).toBe("correct");
    expect(checkAnswer("majr", ["major"], synonymsOf("major"))).toBe("typo");
    expect(checkAnswer("tiny", ["major"], synonymsOf("major"))).toBe("wrong");
    expect(checkAnswer("significant", ["major"])).toBe("wrong");
    expect(isSynonymAnswer(card("m", "major"), " Significant ")).toBe(true);
    expect(isSynonymAnswer(card("m", "major"), "major")).toBe(false);
  });

  it("gives typed meaning questions the synonyms, and spelling questions none", () => {
    const major = card("m", "major", "Traffic is a major problem in the city centre.");
    const others = ["calm", "anxious", "similar", "legal", "evident"].map((w, i) => card(`o${i}`, w, `It was ${w} today, they said.`));
    let saw = false;
    for (let k = 0; k < 200; k++) {
      const q = trainingQuestion(major, k % 2 ? recalling : undefined, [major, ...others], { rand });
      if (q.type === "definition-recall" || q.type === "vocab-cloze") {
        expect(q.synonyms).toContain("significant");
        saw = true;
      } else expect(q.synonyms ?? []).toEqual([]);
    }
    expect(saw).toBe(true);
  });

  it("keeps a synonym out of the options", () => {
    const major = card("m", "major", "Traffic is a major problem in the city centre.");
    const pool = [card("s", "significant", "There was a significant drop in crime."), ...["calm", "anxious", "similar", "legal", "evident", "grateful"].map((w, i) => card(`o${i}`, w, `It was ${w} today, they said.`))];
    for (let k = 0; k < 200; k++) {
      const q = trainingQuestion(major, undefined, [major, ...pool], { rand });
      expect(q.options?.map((o) => o.label) ?? []).not.toContain("significant");
    }
    for (let k = 0; k < 30; k++) {
      const p = passageQuestion([major, ...pool], rand);
      const answers = p?.passage?.gaps.map((b) => b.answer) ?? [];
      expect(answers.includes("major") && answers.includes("significant")).toBe(false);
    }
  });

  it("lets a boss's typed question take a synonym", () => {
    const b = BOSSES.find((x) => x.questions.some((q) => q.type !== "context_selection" && synonymsOf(THEMES.find((t) => t.id === x.themeId)!.words.find((w) => w.key === q.answer)!.word).length))!;
    const t = THEMES.find((x) => x.id === b.themeId)!;
    const q = b.questions.find((x) => x.type !== "context_selection" && synonymsOf(t.words.find((w) => w.key === x.answer)!.word).length)!;
    const word = t.words.find((w) => w.key === q.answer)!.word;
    const own = new Set([word, ...(t.words.find((w) => w.key === q.answer)!.forms ?? []), ...(q.accepted ?? [])].map((x) => x.toLowerCase()));
    expect(judge(t, q, synonymsOf(word).find((x) => !own.has(x))!)).toBe("synonym");
    expect(judge(t, q, word)).toBe("correct");
  });
});

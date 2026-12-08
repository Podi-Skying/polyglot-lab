import { describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { definitionOf, dictionaryExampleOf, passageQuestion, QUESTION_TYPES, spellingPattern, trainingQuestion, typeOfQuestionId, type TrainingQuestion } from "@/lib/cards/training";
import { masteryFor } from "@/lib/cards/mastery";
import { parseEntries } from "@/lib/dictionary";
import { adverbOf, misspellings, posOf, suffixOf, verbForms } from "@/lib/cards/wordForms";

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
const dict = (definition: string, extra: Partial<NonNullable<Vocabulary["dictionary"]>> = {}) => ({ checkedAt: "2026-12-03T00:00:00.000Z", definition, ...extra });

const target = card("significant", {
  exampleSentence: "Tourism plays a significant role in the local economy.",
  collocations: ["play a significant role"],
  dictionary: dict("Having noticeable effect or importance.", { synonyms: ["important", "notable"], antonyms: ["insignificant"] }),
});
const pool = [
  target,
  card("temporary", { exampleSentence: "The road closure is only temporary, so please be patient.", collocations: ["a temporary solution"], dictionary: dict("Lasting for a short time only.") }),
  card("accidental", { exampleSentence: "The discovery of the cure was entirely accidental in the end.", collocations: ["accidental death"], dictionary: dict("Happening by chance.") }),
  card("minor", { exampleSentence: "There were only minor changes to the original plan.", collocations: ["a minor injury"], dictionary: dict("Lesser in importance or size.") }),
  card("fragile", { exampleSentence: "The peace between the two countries remains fragile today.", collocations: ["fragile economy"], dictionary: dict("Easily broken or damaged.") }),
  card("implement", { partOfSpeech: "v.", exampleSentence: "The council will implement the new policy next year.", dictionary: dict("To put a plan into effect.") }),
];
const seq = (v: number) => () => v;
const D = (n: number) => `2026-11-${String(n).padStart(2, "0")}`;
const at = (d: string, cardId = target.id) => ({ id: d, cardId, languageId: "lang-en", date: d, activityType: "recall" as const, skill: "recall" as const, isCorrect: true, hintUsed: false, answerRevealed: false, attemptedAt: `${d}T09:00:00.000Z` });

/** Everything a learner sees in a question, as one string. */
const visible = (q: TrainingQuestion) => [q.prompt, q.sentence, q.word, q.pattern, q.instruction, QUESTION_TYPES[q.type].instruction, ...(q.options ?? []).map((o) => o.label), ...(q.passage?.segments ?? []).filter((x) => typeof x === "string")].join(" ");

describe("English training questions", () => {
  const states = [undefined, masteryFor([at(D(1))]), masteryFor([at(D(1)), at(D(2)), at(D(4))])];

  it("never shows Chinese, at any stage, for any random pick", () => {
    for (const m of states)
      for (const r of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.99])
        for (const c of pool) {
          const q = trainingQuestion(c, m, pool, { rand: seq(r), canSpeak: true });
          expect(visible(q)).not.toMatch(/[㐀-鿿]/);
        }
  });

  it("option questions have one right answer and no repeated options", () => {
    for (const r of [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9])
      for (const c of pool) {
        const q = trainingQuestion(c, undefined, pool, { rand: seq(r) });
        if (q.kind !== "choose") continue;
        const labels = q.options!.map((o) => o.label.toLowerCase());
        expect(new Set(labels).size).toBe(labels.length);
        expect(q.options!.filter((o) => o.key === q.answerKey)).toHaveLength(1);
      }
  });

  it("the first meeting uses several kinds of option questions, not just definitions", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) seen.add(trainingQuestion(target, undefined, pool, { rand: seq(i / 40) }).type);
    expect(seen.size).toBeGreaterThanOrEqual(4);
    expect(seen.has("definition-match")).toBe(false);
  });

  it("recall and placement questions are typed, so a right answer can move the card up", () => {
    const l1 = masteryFor([at(D(1))]);
    for (let i = 0; i < 20; i++) {
      const q = trainingQuestion(target, l1, pool, { rand: seq(i / 20) });
      // Typed: one answer box, or a passage with a box per gap (no word box).
      expect(q.kind === "type" || (q.kind === "passage" && !q.bank)).toBe(true);
      expect(["recall", "application"]).toContain(q.skill);
    }
  });

  it("a cloze blanks the word and keeps the old sentence ids", () => {
    // A word without a written passage ("significant" has one: see clozePassages.test.ts).
    const temporary = pool[1];
    const q = trainingQuestion(temporary, masteryFor([at(D(1), temporary.id)]), pool, { rand: seq(0) });
    expect(q.type).toBe("vocab-cloze");
    expect(q.sentence).toContain("______");
    expect(q.sentence).not.toMatch(/temporary/i);
    expect(q.id).toBe(`train-${temporary.id}-a`);
    expect(typeOfQuestionId(q.id, temporary.id)).toBe("vocab-cloze");
  });

  it("a pool word's typed cloze is its written passage", () => {
    const q = trainingQuestion(target, masteryFor([at(D(1))]), pool, { rand: seq(0) });
    expect(q.type).toBe("summary-completion");
    expect(q.passage!.gaps.map((g) => g.answer)).toEqual(["significant"]);
    expect(typeOfQuestionId(q.id, target.id)).toBe("summary-completion");
  });

  it("doesn't ask the same way twice in a row when another way exists", () => {
    const l1 = masteryFor([at(D(1))]);
    for (let i = 0; i < 10; i++) expect(trainingQuestion(target, l1, pool, { rand: seq(i / 10), avoid: "vocab-cloze" }).type).not.toBe("vocab-cloze");
  });

  it("a definition that gives the word away isn't used", () => {
    const leaky = card("pollution", { partOfSpeech: "n.", dictionary: dict("The act of polluting the air.") });
    for (const r of [0, 0.5, 0.9]) expect(visible(trainingQuestion(leaky, masteryFor([at(D(1), leaky.id)]), [leaky, ...pool], { rand: seq(r) }))).not.toMatch(/polluting/);
  });

  it("a card with nothing English to go on still gets an English question", () => {
    const bare = card("serendipity", { partOfSpeech: "n." });
    const q = trainingQuestion(bare, undefined, [bare], { rand: seq(0) });
    expect(visible(q)).not.toMatch(/[㐀-鿿]/);
    expect(q.accepted).toEqual(["serendipity"]);
  });

  it("passage cloze without a written passage numbers one sentence per card, with a word box of their words", () => {
    const q = passageQuestion(pool.slice(0, 4), seq(0.3))!;
    expect(q.passage!.gaps).toHaveLength(4);
    expect(new Set(q.bank)).toEqual(new Set(q.passage!.gaps.map((b) => b.answer)));
    expect(q.passage!.segments.filter((x) => typeof x === "number")).toEqual([0, 1, 2, 3]);
    expect(q.passage!.segments[0]).toMatch(/^1\. /);
    expect(passageQuestion(pool.slice(0, 2))).toBeNull();
  });

  it("uses the dictionary sense that matches the card's part of speech", () => {
    // Words outside the game's own lists, so the dictionary is the only source.
    const calm = card("tranquil", {
      dictionary: dict("The state of being calm.", {
        example: "to calm a crying baby",
        senses: [
          { pos: "noun", definition: "The state of being calm." },
          { pos: "verb", definition: "To make quiet.", example: "to calm a crying baby" },
          { pos: "adjective", definition: "Free from anxiety or strong emotion." },
        ],
      }),
    });
    expect(definitionOf(calm)).toBe("Free from anxiety or strong emotion.");
    expect(dictionaryExampleOf(calm)).toBeUndefined();
    const onlyVerb = card("soothed", { dictionary: dict("To ease.", { senses: [{ pos: "verb", definition: "To ease." }] }) });
    expect(definitionOf(onlyVerb)).toBeUndefined();
  });

  it("spelling patterns keep the first letter and spaces", () => {
    expect(spellingPattern("policy")).toBe("p_l_c_");
    expect(spellingPattern("best man")).toBe("b_s_ m_n");
  });
});

describe("word forms", () => {
  it("verb forms: regular, irregular, compounds and phrasal verbs", () => {
    expect(verbForms("decide")).toEqual({ past: ["decided"], participle: ["decided"] });
    expect(verbForms("study")!.past).toEqual(["studied"]);
    expect(verbForms("stop")!.past).toEqual(["stopped"]);
    expect(verbForms("visit")!.past).toContain("visited");
    expect(verbForms("understand")).toEqual({ past: ["understood"], participle: ["understood"] });
    expect(verbForms("give up")).toEqual({ past: ["gave up"], participle: ["given up"] });
  });

  it("suffixes are only named when the card's part of speech agrees", () => {
    expect(suffixOf("awareness", "n.")?.makes).toBe("noun");
    expect(suffixOf("hopeless", "adj.")?.meaning).toBe("without");
    expect(suffixOf("friendly", "adj.")).toBeNull();
    expect(suffixOf("ness", "n.")).toBeNull();
  });

  it("misspellings are never the word itself", () => {
    const m = misspellings("necessary");
    expect(m.length).toBeGreaterThan(2);
    expect(m).not.toContain("necessary");
  });

  it("adverbs and parts of speech", () => {
    expect(adverbOf("anxious")).toBe("anxiously");
    expect(adverbOf("happy")).toBe("happily");
    expect(adverbOf("gentle")).toBe("gently");
    expect(posOf("Adj.")).toBe("adjective");
    expect(posOf("v")).toBe("verb");
  });
});

describe("dictionary", () => {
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
    expect(e.senses).toEqual([{ pos: "adjective", definition: "Having noticeable effect.", example: "A significant change in the weather." }]);
  });
});

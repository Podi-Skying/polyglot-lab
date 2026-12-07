import { describe, expect, it } from "vitest";
import { EG_POINTS } from "@/data/englishGrammar";
import { EG_PATTERNS } from "@/data/englishGrammarPatterns";
import { NOUNS, VERBS, article, defaultFill, fillItem, itemProblems, plural, substitute, verbForm } from "@/lib/english/slots";

const items = EG_POINTS.flatMap((p) => p.items);

describe("grammar sentence patterns", () => {
  it("name real items and read exactly like them with their own words", () => {
    for (const [id, pattern] of Object.entries(EG_PATTERNS)) {
      const item = items.find((i) => i.id === id);
      expect(item, id).toBeDefined();
      const d = defaultFill(item!, pattern);
      expect({ ...d }, id).toEqual({ ...item });
    }
  });

  it("have each default word in the lexicon (unless it's a phrase)", () => {
    for (const [id, p] of Object.entries(EG_PATTERNS))
      for (const s of Object.values(p.slots)) {
        if (s.pos === "v") expect(VERBS.has(s.def), `${id}: ${s.def}`).toBe(true);
        else if (!s.raw) expect(NOUNS.has(s.def), `${id}: ${s.def}`).toBe(true);
      }
  });

  it("fill every slot with any fitting word and still make a sound question", () => {
    // Every listed word counts as learned: many random fillings of every pattern must all pass the checks.
    const all = new Set([...NOUNS.keys(), ...VERBS.keys()]);
    let seed = 1;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [id, pattern] of Object.entries(EG_PATTERNS)) {
      const item = items.find((i) => i.id === id)!;
      let swapped = 0;
      for (let k = 0; k < 40; k++) {
        const f = fillItem(item, pattern, all, random);
        expect(itemProblems(f), `${id}: ${f.prompt}`).toEqual([]);
        if (f.uses?.length) swapped++;
      }
      expect(swapped, id).toBeGreaterThan(0);
    }
  });

  it("uses only the learner's words, and keeps the item's own words when none fit", () => {
    const item = items.find((i) => i.id === "zero-article-1")!;
    expect(fillItem(item, EG_PATTERNS["zero-article-1"], new Set(["analyse"]))).toEqual(item);
    const f = fillItem(item, EG_PATTERNS["zero-article-1"], new Set(["empathy"]));
    expect(f.prompt).toBe("___ empathy is important in friendship.");
    expect(f.explain).toBe("Empathy in general, and it is uncountable: no article.");
    expect(f.uses).toEqual(["empathy"]);
  });

  it("changes a verb and its object together", () => {
    const item = items.find((i) => i.id === "past-vs-perfect-1")!;
    const f = fillItem(item, EG_PATTERNS["past-vs-perfect-1"], new Set(["analyse", "data"]));
    expect(f.prompt).toBe("I ___ this data last weekend.");
    expect(f.options).toEqual(["analysed", "have analysed", "analyse", "analyses"]);
    expect(f.answer).toBe("analysed");
    const g = fillItem(items.find((i) => i.id === "gerund-infinitive-4")!, EG_PATTERNS["gerund-infinitive-4"], new Set(["policy"]));
    expect(g.prompt).toBe("Would you mind to open the window?");
  });

  it("forms words by rule", () => {
    expect(["travel", "study", "write", "run", "fix"].map((w) => VERBS.get(w) ?? { w }).map((v) => [verbForm(v, "past"), verbForm(v, "ing"), verbForm(v, "s")])).toEqual([
      ["travelled", "travelling", "travels"],
      ["studied", "studying", "studies"],
      ["wrote", "writing", "writes"],
      ["ran", "running", "runs"],
      ["fixed", "fixing", "fixes"],
    ]);
    expect([article("hour"), article("university"), article("owl"), article("engineer"), article("cat")]).toEqual(["an", "a", "an", "an", "a"]);
    expect(plural(NOUNS.get("study")!)).toBe("studies");
    expect(plural(NOUNS.get("person")!)).toBe("people");
    expect(substitute("I saw this film. He sawed.", [["saw", "{v:past}"]])).toBe("I {v:past} this film. He sawed.");
  });
});

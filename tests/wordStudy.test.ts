import { describe, expect, it } from "vitest";
import { MORPHEMES, WORD_STUDY, shownParts, wordStudyOf } from "@/data/wordStudy";
import { partsFromWikitext } from "@/lib/wordStudy";

describe("word study data", () => {
  it("every part of every built-in word is a known morpheme, a linking letter or a plain base", () => {
    for (const [word, e] of Object.entries(WORD_STUDY)) {
      expect(e.col.length, word).toBeGreaterThan(0);
      for (const p of e.parts ?? []) {
        const key = p.split("=")[1] ?? p;
        const linking = key.length === 1 || key === "-a" || key === "-e";
        if (!linking && !MORPHEMES[key]) throw new Error(`${word}: unknown part ${p}`);
      }
      if (!e.parts) expect(e.note, word).toBeDefined();
    }
  });

  it("shows a changed prefix with its hyphen and the original meaning", () => {
    expect(shownParts(["as=ad-", "sess"])).toEqual([
      { text: "as-", kind: "prefix", en: "to, toward", zh: "朝向" },
      { text: "sess", kind: "root", en: "sit", zh: "坐" },
    ]);
  });

  it("finds a word by its plural", () => {
    expect(wordStudyOf("Theories")?.col).toContain("in theory");
  });
});

describe("Wiktionary affix templates", () => {
  const page = (ety: string) => `==English==\n\n===Etymology===\n${ety}\n\n===Adjective===\n...`;
  it("reads {{af}}", () => {
    expect(partsFromWikitext(page("From {{af|en|re-|new|-able}}."))).toEqual(["re-", "new", "-able"]);
  });
  it("adds the hyphens {{prefix}} and {{suffix}} leave out", () => {
    expect(partsFromWikitext(page("{{prefix|en|un|happy}}"))).toEqual(["un-", "happy"]);
    expect(partsFromWikitext(page("{{suffix|en|kind|ness}}"))).toEqual(["kind", "-ness"]);
  });
  it("ignores named arguments and pages without a template", () => {
    expect(partsFromWikitext(page("{{af|en|in-|credible|t2=believable}}"))).toEqual(["in-", "credible"]);
    expect(partsFromWikitext(page("From Latin."))).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import { castleIsRight, form, GUIDE_CHECKS, GUIDE_SECTIONS, GUIDE_VERBS, slide, U_ENDINGS } from "@/lib/japanese/verbGuide";

describe("verb guide forms (built by the engine)", () => {
  it("builds the forms the guide teaches", () => {
    expect(form("taberu", "polite-nonpast-positive").text).toBe("食べます");
    expect(form("taberu", "polite-past-positive").text).toBe("食べました");
    expect(form("taberu", "polite-nonpast-negative").text).toBe("食べません");
    expect(form("taberu", "plain-nonpast-negative").text).toBe("食べない");
    expect(form("nomu", "polite-nonpast-positive").text).toBe("飲みます");
    expect(form("oyogu", "polite-nonpast-positive").text).toBe("泳ぎます");
    expect(form("kiru-wear", "polite-nonpast-positive").text).toBe("着ます");
    expect(form("kiru-cut", "polite-nonpast-positive").text).toBe("切ります");
    expect(form("deru", "polite-nonpast-positive").text).toBe("出ます");
    expect(form("hairu", "polite-nonpast-positive").text).toBe("入ります");
    expect(form("suru", "plain-nonpast-negative").text).toBe("しない");
    expect(form("kuru", "plain-nonpast-negative")).toMatchObject({ text: "来ない", kana: "こない" });
    expect(form("kuru", "polite-nonpast-positive")).toMatchObject({ text: "来ます", kana: "きます" });
  });
  it("slides a godan verb along its row", () => {
    expect(["a", "i", "u", "e", "o"].map((v) => slide("aruku", v as "a").text)).toEqual(["歩か", "歩き", "歩く", "歩け", "歩こ"]);
    expect(slide("nomu", "a")).toEqual({ text: "飲ま", kana: "のま" });
    expect(() => slide("taberu", "a")).toThrow();
  });
  it("every guide verb ends on the う row", () => {
    for (const v of GUIDE_VERBS) expect(U_ENDINGS).toContain(v.kana.slice(-1));
  });
});

describe("verb guide checks", () => {
  it("each check has its answer among distinct options and no Chinese-only text", () => {
    for (const s of GUIDE_SECTIONS)
      for (const c of GUIDE_CHECKS[s]) {
        expect(c.options[c.answer]).toBeDefined();
        // Options may share their writing when the reading is the point (来ない: きない or こない).
        expect(new Set(c.options.map((o) => `${o.text}/${o.kana ?? ""}`)).size).toBe(c.options.length);
        // Prompts and explanations are English (Japanese may appear inside them).
        expect(c.prompt).toMatch(/[A-Za-z]/);
        expect(c.why).toMatch(/[A-Za-z]/);
      }
  });
  it("the sentence castle accepts either middle order, verb last", () => {
    expect(castleIsRight(["太郎は", "先生に", "のりこの本を", "あげました"])).toBe(true);
    expect(castleIsRight(["太郎は", "のりこの本を", "先生に", "あげました"])).toBe(true);
    expect(castleIsRight(["太郎は", "あげました", "先生に", "のりこの本を"])).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { castleIsRight, extra, form, GUIDE_CHECKS, GUIDE_SECTIONS, GUIDE_VERBS, line, lineKana, lineText, slide, TE_GROUPS, U_ENDINGS, EXAMPLES } from "@/lib/japanese/verbGuide";
import { rubySegments } from "@/lib/japanese/romaji";

describe("verb guide forms (built by the engine)", () => {
  it("builds the forms the guide teaches", () => {
    expect(form("taberu", "polite-nonpast-positive").text).toBe("食べます");
    expect(form("taberu", "polite-past-positive").text).toBe("食べました");
    expect(form("taberu", "polite-nonpast-negative").text).toBe("食べません");
    expect(form("taberu", "plain-nonpast-negative").text).toBe("食べない");
    expect(form("taberu", "te").text).toBe("食べて");
    expect(form("nomu", "polite-nonpast-positive").text).toBe("飲みます");
    expect(form("nomu", "plain-past-positive").text).toBe("飲んだ");
    expect(form("nomu", "plain-past-negative").text).toBe("飲まなかった");
    expect(form("nomu", "polite-past-negative").text).toBe("飲みませんでした");
    expect(form("kaku", "te").text).toBe("書いて");
    expect(form("kau", "plain-nonpast-negative").text).toBe("買わない");
    expect(form("iku", "te").text).toBe("行って");
    expect(form("iku", "plain-past-positive").text).toBe("行った");
    expect(form("kaeru", "plain-nonpast-negative").text).toBe("帰らない");
    expect(form("oyogu", "te").text).toBe("泳いで");
    expect(form("hanasu", "plain-past-positive").text).toBe("話した");
    expect(form("matsu", "te").text).toBe("待って");
    expect(form("kiru-wear", "polite-nonpast-positive").text).toBe("着ます");
    expect(form("kiru-cut", "polite-nonpast-positive").text).toBe("切ります");
    expect(form("benkyou", "te").text).toBe("勉強して");
    expect(form("kuru", "plain-nonpast-negative")).toMatchObject({ text: "来ない", kana: "こない" });
    expect(form("kuru", "te")).toMatchObject({ text: "来て", kana: "きて" });
  });
  it("slides a godan verb along its row", () => {
    expect(["a", "i", "u", "e", "o"].map((v) => slide("aruku", v as "a").text)).toEqual(["歩か", "歩き", "歩く", "歩け", "歩こ"]);
    expect(["a", "i", "u", "e", "o"].map((v) => slide("kau", v as "a").text)).toEqual(["買わ", "買い", "買う", "買え", "買お"]);
    expect(slide("nomu", "a")).toEqual({ text: "飲ま", kana: "のま" });
    expect(() => slide("taberu", "a")).toThrow();
  });
  it("builds want-to, let's, can and the て patterns", () => {
    expect(extra("taberu", "tai").text).toBe("食べたい");
    expect(extra("iku", "taiPolite").text).toBe("行きたいです");
    expect(extra("nomu", "mashou").text).toBe("飲みましょう");
    expect(["taberu", "nomu", "iku", "kau", "suru", "kuru"].map((id) => extra(id, "volitional").kana)).toEqual(["たべよう", "のもう", "いこう", "かおう", "しよう", "こよう"]);
    expect(["taberu", "nomu", "kaku", "hanasu", "iku", "suru", "kuru"].map((id) => extra(id, "potential").kana)).toEqual(["たべられる", "のめる", "かける", "はなせる", "いける", "できる", "こられる"]);
    expect(extra("hanasu", "potentialPolite").text).toBe("話せます");
    expect(extra("benkyou", "potential").text).toBe("勉強できる");
    expect(extra("matsu", "teKudasai").text).toBe("待ってください");
    expect(extra("nomu", "teImasu").text).toBe("飲んでいます");
    expect(extra("benkyou", "teImashita").text).toBe("勉強していました");
  });
  it("every guide verb ends on the う row", () => {
    for (const v of GUIDE_VERBS) expect(U_ENDINGS).toContain(v.kana.slice(-1));
  });
  it("the て/た groups match the engine", () => {
    for (const g of TE_GROUPS)
      for (const id of g.verbs) {
        const v = GUIDE_VERBS.find((x) => x.id === id)!;
        expect(g.ends).toContain(v.dict.slice(-1) as never);
        expect(form(id, "te").text.endsWith(g.te)).toBe(true);
        expect(form(id, "plain-past-positive").text.endsWith(g.ta)).toBe(true);
      }
  });
});

describe("example lines", () => {
  it("splits a line so each piece has at most one kanji run", () => {
    const l = line("今日|きょう 、コーヒーを 飲みます|のみます 。");
    expect(lineText(l)).toBe("今日、コーヒーを飲みます。");
    expect(lineKana(l)).toBe("きょう、コーヒーをのみます。");
    const all = [...EXAMPLES.five, EXAMPLES.tomorrow, ...EXAMPLES.coffee, ...EXAMPLES.more, ...EXAMPLES.te];
    for (const e of all)
      for (const p of e.ja) {
        // At most one segment with a reading: the furigana sits on the right characters.
        expect(rubySegments(p.text, p.kana ?? p.text).filter((s) => s.kana !== undefined).length).toBeLessThanOrEqual(1);
        if (/[一-鿿]/.test(p.text)) expect(p.kana).toBeTruthy();
      }
  });
});

describe("verb guide checks", () => {
  it("each check has its answer among distinct options and no Chinese-only text", () => {
    for (const s of GUIDE_SECTIONS)
      for (const c of GUIDE_CHECKS[s]) {
        expect(c.options[c.answer]).toBeDefined();
        // Options may share their writing when the reading is the point (来ない: きない or こない).
        expect(new Set(c.options.map((o) => `${lineText(o)}/${lineKana(o)}`)).size).toBe(c.options.length);
        // Prompts and explanations are English (Japanese may appear inside them).
        expect(c.prompt).toMatch(/[A-Za-z]/);
        expect(c.why).toMatch(/[A-Za-z]/);
      }
  });
  it("every section but the sentence one has a check", () => {
    for (const s of GUIDE_SECTIONS) if (s !== "sentence") expect(GUIDE_CHECKS[s].length).toBeGreaterThan(0);
  });
  it("the sentence castle accepts either middle order, verb last", () => {
    expect(castleIsRight(["太郎は", "先生に", "のりこの本を", "あげました"])).toBe(true);
    expect(castleIsRight(["太郎は", "のりこの本を", "先生に", "あげました"])).toBe(true);
    expect(castleIsRight(["太郎は", "あげました", "先生に", "のりこの本を"])).toBe(false);
  });
});

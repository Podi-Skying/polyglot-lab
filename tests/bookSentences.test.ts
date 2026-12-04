import { describe, expect, it } from "vitest";
import type { LearningUnit } from "@/types";
import {
  chunksOf,
  clozeOf,
  isJapanesePromptUnit,
  rubyParts,
  sentenceOptions,
  shuffledChunks,
  stagesOf,
  type JaToken,
} from "@/lib/japanese/bookSentences";

const tok = (surface: string, reading: string, pos: string, detail = "*", basic = surface): JaToken => ({ surface, reading, basic, pos, detail });

describe("isJapanesePromptUnit", () => {
  it("is true only for English units with a kana prompt and content", () => {
    expect(isJapanesePromptUnit({ prompt: "窓を開けて", content: "Open the window." }, "en")).toBe(true);
    expect(isJapanesePromptUnit({ prompt: "窓を開けて", content: "Open the window." }, "ja")).toBe(false);
    expect(isJapanesePromptUnit({ prompt: "Say it in English", content: "Open the window." }, "en")).toBe(false);
    expect(isJapanesePromptUnit({ prompt: "窓を開けて", content: "" }, "en")).toBe(false);
  });
});

describe("clozeOf", () => {
  it("hides every other content word and keeps its first letter", () => {
    expect(clozeOf("Could you open the window, please?")).toBe("Could you o___ the window, p_____?");
  });
  it("keeps short words and stop words", () => {
    expect(clozeOf("It is on me.")).toBe("It is on me.");
  });
});

describe("chunksOf", () => {
  it("groups a content word with its particles and endings", () => {
    const tokens = [
      tok("車", "くるま", "名詞", "一般"),
      tok("を", "を", "助詞", "格助詞"),
      tok("運転", "うんてん", "名詞", "サ変接続"),
      tok("する", "する", "動詞", "自立"),
    ];
    expect(chunksOf(tokens).map((c) => c.text)).toEqual(["車を", "運転する"]);
    expect(chunksOf(tokens)[0].head).toBe("車");
  });
  it("keeps dependent words with the previous chunk", () => {
    const tokens = [tok("食べ", "たべ", "動詞", "自立", "食べる"), tok("て", "て", "助詞"), tok("いる", "いる", "動詞", "非自立")];
    expect(chunksOf(tokens).map((c) => c.text)).toEqual(["食べている"]);
    expect(chunksOf(tokens)[0].head).toBe("食べる");
  });
});

describe("rubyParts", () => {
  it("puts the reading over the kanji only", () => {
    expect(rubyParts({ surface: "空けて", reading: "アケテ" })).toEqual([{ text: "空", ruby: "あ" }, { text: "けて" }]);
  });
  it("leaves kana words plain", () => {
    expect(rubyParts({ surface: "する", reading: "スル" })).toEqual([{ text: "する" }]);
  });
  it("covers a whole kanji word", () => {
    expect(rubyParts({ surface: "危険", reading: "キケン" })).toEqual([{ text: "危険", ruby: "きけん" }]);
  });
});

describe("shuffledChunks", () => {
  it("never returns the right order", () => {
    const chunks = ["車を", "運転するのは", "危険だ"];
    for (const seed of ["a", "b", "c", "d"]) {
      const s = shuffledChunks(chunks, seed);
      expect([...s].sort()).toEqual([...chunks].sort());
      expect(s).not.toEqual(chunks);
    }
  });
});

describe("sentenceOptions", () => {
  const unit = (id: string, content: string) => ({ id, content }) as LearningUnit;
  it("gives the right sentence and two others closest in length", () => {
    const all = [unit("1", "あいうえお"), unit("2", "あいうえ"), unit("3", "あいうえおか"), unit("4", "あいうえおかきくけこさしすせそ")];
    const opts = sentenceOptions(all[0], all);
    expect(opts).toHaveLength(3);
    expect([...opts].sort()).toEqual(["あいうえ", "あいうえお", "あいうえおか"].sort());
  });
});

describe("stagesOf", () => {
  it("reads the stages from activities", () => {
    expect(stagesOf([])).toEqual({ understood: false, chose: false, ordered: false });
    expect(
      stagesOf([
        { activityType: "understand" },
        { activityType: "assess", notes: "choose", autoScore: 1 },
        { activityType: "assess", notes: "order", autoScore: 0 },
      ]),
    ).toEqual({ understood: true, chose: true, ordered: false });
  });
});

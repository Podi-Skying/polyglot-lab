import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { JA_AUDIO_LINES } from "@/data/japaneseAudio";
import { audioKey } from "@/lib/japanese/audio";
import { STORIES } from "@/data/stories";
import { GRAMMAR_POINTS, gid } from "@/data/japanese";
import { blankIndex, glossWords, lineSpoken, lineText, parseLine } from "@/lib/japanese/story";

describe("picture stories", () => {
  it("splits a line into words, readings, particles and punctuation", () => {
    const t = parseLine("「町|まち _で 笠|かさ _を 売ります|うります。」");
    expect(lineText(t)).toBe("「町で笠を売ります。」");
    expect(lineSpoken(t)).toBe("「まちでかさおうります。」");
    expect(t.map((x) => x.particle)).toEqual([false, true, false, true, false]);
  });

  for (const s of STORIES)
    describe(s.id, () => {
      it("every word has an English meaning, and the glossary has no strays", () => {
        const words = glossWords(s);
        expect(words.filter((w) => !s.glossary[w])).toEqual([]);
        expect(Object.keys(s.glossary).filter((w) => !words.includes(w))).toEqual([]);
      });
      it("every scene's strike blanks a particle that is in the line, with the answer among three options", () => {
        for (const sc of s.scenes) {
          const q = sc.quiz;
          if (!q) continue;
          expect(blankIndex(parseLine(sc.lines[q.line][0]), q.particle), sc.titleEn).toBeGreaterThanOrEqual(0);
          expect(q.options).toContain(q.particle);
          expect(new Set(q.options).size).toBe(3);
          if (q.point) expect(GRAMMAR_POINTS.some((g) => g.id === gid(q.point!))).toBe(true);
        }
      });
      it("every line with a read-aloud button has a recorded clip", () => {
        const lines = [...s.scenes.flatMap((sc) => sc.lines.map(([ja]) => ja)), ...s.recall.map((r) => r.qJa)].map((l) => lineText(parseLine(l)));
        for (const l of lines) {
          expect(JA_AUDIO_LINES.has(l), l).toBe(true);
          expect(existsSync(`public/audio/ja/${audioKey(l)}.mp3`), l).toBe(true);
        }
      });
      it("every scene is short (one or two lines) with its own picture, and every line has a known speaker", () => {
        expect(new Set(s.scenes.map((sc) => sc.art)).size).toBe(s.scenes.length);
        for (const sc of s.scenes) {
          expect(sc.lines.length, sc.titleEn).toBeGreaterThanOrEqual(1);
          expect(sc.lines.length, sc.titleEn).toBeLessThanOrEqual(2);
          for (const l of sc.lines) expect(s.speakers[l[2]], l[0]).toBeDefined();
        }
      });
      it("every scene picture exists", () => {
        for (const sc of s.scenes) expect(existsSync(`public/art/${sc.art}.webp`), sc.art).toBe(true);
      });
      it("recall answers point at an option", () => {
        for (const r of s.recall) expect(r.options[r.answer]).toBeDefined();
      });
      it("no Chinese in the English text", () => {
        const chinese = /[的是這們個裡麼說還沒對學讀寫]/;
        const en = [s.titleEn, s.summaryEn, ...s.scenes.flatMap((sc) => [sc.titleEn, sc.quiz?.whyEn ?? "x", ...sc.lines.map((l) => l[1])]), ...s.recall.map((r) => r.qEn), ...Object.values(s.glossary)];
        expect(en.filter((x) => chinese.test(x))).toEqual([]);
      });
    });
});

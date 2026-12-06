import { describe, expect, it } from "vitest";
import { CORE30, corePicture } from "@/data/core30";
import { CORE_IMAGE_IDS } from "@/components/learning/CoreImage";
import { EMPTY, INTRO_ORDER, MAX_LEVEL, NEW_PER_DAY, buildQuestion, checkTyped, recordAnswer, todaysQueue, todaysWords, typeFor, type QType } from "@/lib/core30";

const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe("Core 30 data", () => {
  it("has 10 space words and 20 verbs, each with a picture", () => {
    expect(CORE30).toHaveLength(30);
    expect(new Set(CORE30.map((w) => w.id)).size).toBe(30);
    expect(CORE30.filter((w) => w.kind === "space")).toHaveLength(10);
    for (const w of CORE30) expect(CORE_IMAGE_IDS, w.id).toContain(w.id);
    expect([...INTRO_ORDER].sort()).toEqual(CORE30.map((w) => w.id).sort());
  });

  it("every word has a full ladder, chunks, a trap and gaps", () => {
    for (const w of CORE30) {
      expect(w.ladder.length, w.id).toBeGreaterThanOrEqual(4);
      expect(w.chunks.length, w.id).toBeGreaterThanOrEqual(4);
      expect(w.traps.length, w.id).toBeGreaterThanOrEqual(1);
      expect(w.gaps.length, w.id).toBeGreaterThanOrEqual(2);
      for (const p of w.pair) expect(CORE30.some((x) => x.id === p), `${w.id} pair ${p}`).toBe(true);
    }
  });

  it("gap answers are the word itself (or a form of it) and never among the wrong options", () => {
    for (const w of CORE30)
      for (const g of w.gaps) {
        expect(g.s, w.id).toContain("___");
        expect(g.d, `${w.id}: ${g.s}`).toHaveLength(3);
        expect(g.d.map((x) => x.toLowerCase()), `${w.id}: ${g.s}`).not.toContain(g.a.toLowerCase());
        expect(g.a.toLowerCase().startsWith(w.id.slice(0, 2)) || ["went", "came", "made", "said"].includes(g.a.toLowerCase()), `${w.id}: ${g.a}`).toBe(true);
      }
  });

  it("traps have one right answer", () => {
    for (const w of CORE30)
      for (const t of w.traps) {
        if (t.kind === "natural") expect(t.bad).not.toBe(t.good);
        else expect(t.d).not.toContain(t.a);
      }
  });

  it("the bare pictures are distinct and don't name their own word", () => {
    const pics = CORE30.map(corePicture);
    expect(new Set(pics).size).toBe(30);
    for (const w of CORE30) expect(new RegExp(`\\b${w.id}\\b`, "i").test(corePicture(w)), `${w.id}: ${corePicture(w)}`).toBe(false);
  });
});

describe("Core 30 practice", () => {
  const today = "2026-12-07";

  it("starts with ten words, verbs and space words mixed", () => {
    const q = todaysQueue(EMPTY, today);
    expect(q).toHaveLength(NEW_PER_DAY);
    expect(q.slice(0, 2).map((id) => CORE30.find((w) => w.id === id)!.kind).sort()).toEqual(["space", "verb"]);
  });

  it("adds ten new words a day until all 30 are met, and asks each once a day", () => {
    let p = EMPTY;
    const day = 7;
    for (let i = 0; i < 3; i++) {
      const d = `2026-12-${String(day + i).padStart(2, "0")}`;
      for (const id of todaysQueue(p, d)) p = recordAnswer(p, id, true, d);
      expect(todaysQueue(p, d)).toHaveLength(0);
    }
    expect(p.met).toHaveLength(30);
    expect(todaysWords(p, "2026-12-10").ids).toHaveLength(30);
  });

  it("climbs one level per right answer, drops one per wrong answer", () => {
    let p = recordAnswer(EMPTY, "in", true, today);
    p = recordAnswer(p, "in", true, today);
    expect(p.words.in.level).toBe(2);
    p = recordAnswer(p, "in", false, today);
    expect(p.words.in.level).toBe(1);
    expect(typeFor(1, 0)).toBe("gap");
    expect(typeFor(MAX_LEVEL, 3)).not.toBe("picture");
  });

  it("every question type can be built for every word, with the answer among the options", () => {
    const types: QType[] = ["picture", "gap", "logic", "trap", "type"];
    for (const w of CORE30)
      for (const t of types)
        for (let s = 1; s < 6; s++) {
          const q = buildQuestion(w.id, t, seeded(s * 31 + w.id.length));
          if (t === "type") expect(checkTyped(q, ` ${q.answer.toUpperCase()} `)).toBe(true);
          else {
            expect(q.options, `${w.id} ${t}`).toContain(q.answer);
            expect(new Set(q.options).size, `${w.id} ${t}`).toBe(q.options.length);
          }
        }
  });
});

describe("Core 30 highlighting", () => {
  it("finds the word in every ladder sentence used by logic questions", async () => {
    const { wordPattern } = await import("@/data/core30");
    for (const w of CORE30) for (const r of w.ladder.slice(2)) expect(wordPattern(w).test(r.en), `${w.id}: ${r.en}`).toBe(true);
  });
});

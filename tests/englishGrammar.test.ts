import { describe, expect, it } from "vitest";
import type { CardAttempt } from "@/types";
import { EG_CHAPTERS, EG_POINTS } from "@/data/englishGrammar";
import { chapterRound, checkEgItem, dueEnglishGrammar, egMastery, itemFor, itemQuestionId, nextOpenChapter, normalizeEn, reviewRound, roundReport, fixUpItems } from "@/lib/english/grammar";

const CJK = /[぀-ヿ一-鿿]/;

describe("English grammar content", () => {
  it("has 16 points over 5 halls, each with a choice, two typed gaps or corrections, all English", () => {
    expect(EG_CHAPTERS).toHaveLength(5);
    expect(EG_POINTS).toHaveLength(16);
    for (const p of EG_POINTS) {
      expect(p.items.filter((i) => i.kind === "choose")).toHaveLength(1);
      expect(p.items.filter((i) => i.kind !== "choose").length).toBeGreaterThanOrEqual(2);
      expect(CJK.test(p.ruleEn + p.titleEn + p.example), p.id).toBe(false);
      for (const it of p.items) {
        // Questions are English only.
        expect(CJK.test([it.prompt, it.answer, it.explain, ...(it.options ?? []), ...(it.accepted ?? [])].join(" ")), it.id).toBe(false);
        if (it.kind === "fix") expect(it.prompt.split(it.wrong!).length - 1, it.id).toBe(1);
        else expect(it.prompt.split("___").length - 1, it.id).toBe(1);
        if (it.kind === "choose") {
          expect(it.options).toContain(it.answer);
          expect(new Set(it.options).size).toBe(it.options!.length);
        }
      }
    }
    expect(new Set(EG_POINTS.flatMap((p) => p.items.map((i) => i.id))).size).toBe(EG_POINTS.length * 4);
  });
});

describe("checking typed answers", () => {
  const find = (id: string) => EG_POINTS.flatMap((p) => p.items).find((i) => i.id === id)!;
  it("ignores case, spaces, curly quotes and final punctuation", () => {
    expect(normalizeEn("  Has   Lost. ")).toBe("has lost");
    expect(checkEgItem(find("past-vs-perfect-2"), "has lost")).toBe(true);
    expect(checkEgItem(find("past-vs-perfect-2"), "She’s lost")).toBe(true);
    expect(checkEgItem(find("past-vs-perfect-2"), "’s lost")).toBe(true);
    expect(checkEgItem(find("past-vs-perfect-2"), "lost")).toBe(false);
  });
  it("accepts a contraction with the subject the learner added", () => {
    expect(checkEgItem(find("future-forms-2"), "I'll answer")).toBe(true);
    expect(checkEgItem(find("future-forms-2"), "will answer")).toBe(true);
    expect(checkEgItem(find("future-forms-2"), "am answering")).toBe(false);
  });
  it("accepts every listed alternative", () => {
    expect(checkEgItem(find("relative-defining-2"), "which")).toBe(true);
    expect(checkEgItem(find("contrast-4"), "Even though")).toBe(true);
  });
});

const at = (cardId: string, item: string, ok: boolean, skill: CardAttempt["skill"], date: string, i: number): CardAttempt => ({
  id: `${i}`,
  cardId,
  languageId: "lang-en",
  date,
  activityType: "recall",
  skill,
  isCorrect: ok,
  hintUsed: false,
  answerRevealed: false,
  questionId: `eh:${item}`,
  attemptedAt: `${date}T0${i}:00:00.000Z`,
});

describe("Leitner progress for grammar points", () => {
  const p = EG_POINTS[0];
  it("a new point starts with its choice; then typed items, ones not yet answered cleanly first", () => {
    expect(itemFor(p, undefined, []).kind).toBe("choose");
    const rows = [at(p.id, p.items[0].id, true, "recognition", "2026-12-01", 1), at(p.id, p.items[1].id, true, "application", "2026-12-01", 2)];
    const m = egMastery(rows).get(p.id)!;
    const next = itemFor(p, m, rows);
    expect(next.kind).not.toBe("choose");
    expect(itemQuestionId(next)).not.toBe(`eh:${p.items[1].id}`);
  });

  it("a choice never promotes; a typed answer does; a miss drops a level", () => {
    const choice = egMastery([at(p.id, p.items[0].id, true, "recognition", "2026-12-01", 1)]).get(p.id)!;
    expect(choice.level).toBe(1);
    const choices = egMastery([at(p.id, p.items[0].id, true, "recognition", "2026-12-01", 1), at(p.id, p.items[0].id, true, "recognition", "2026-12-02", 2)]).get(p.id)!;
    expect(choices.level).toBe(1);
    const typedRows = [at(p.id, p.items[1].id, true, "application", "2026-12-01", 1), at(p.id, p.items[2].id, true, "recall", "2026-12-02", 2)];
    const typed = egMastery(typedRows).get(p.id)!;
    expect(typed.level).toBeGreaterThan(1);
    const missed = egMastery([...typedRows, at(p.id, p.items[3].id, false, "recall", "2026-12-05", 3)]).get(p.id)!;
    expect(missed.level).toBe(typed.level - 1);
  });

  it("due points make the review round; a chapter round fills to six without repeats", () => {
    const rows = [at(p.id, p.items[1].id, true, "application", "2026-12-01", 1)];
    expect(dueEnglishGrammar(rows, "2026-12-01")).toEqual([]);
    expect(dueEnglishGrammar(rows, "2026-12-03")).toEqual([p.id]);
    expect(reviewRound(rows, "2026-12-03").map((r) => r.point.id)).toEqual([p.id]);
    const round = chapterRound("time", rows, "2026-12-03");
    expect(round).toHaveLength(6);
    expect(new Set(round.map((r) => r.item.id)).size).toBe(6);
    expect(round[0].point.id).toBe(p.id);
  });
});

describe("round report", () => {
  const time = EG_POINTS.filter((p) => p.chapter === EG_CHAPTERS[0].id);
  it("shows what each point missed this round and when it can level up next", () => {
    const [a, b] = time;
    const before = [at(a.id, a.items[0].id, true, "recognition", "2026-01-01", 1)];
    const round = [
      at(a.id, a.items[1].id, true, "application", "2026-01-02", 2),
      at(b.id, b.items[0].id, false, "recognition", "2026-01-02", 3),
    ];
    const items = [a, b].map((point, i) => ({ point, item: point.items[i] }));
    const report = roundReport(items, [...before, ...round], "2026-01-02T00:00:00.000Z", new Map([[a.id, 1]]));
    expect(report.map((r) => [r.point.id, r.clean, r.total, r.missed.map((m) => m.id)])).toEqual([
      [a.id, 1, 1, []],
      [b.id, 0, 1, [b.items[0].id]],
    ]);
    // a was due on 01-02 and answered in a typed item: it climbs.
    expect(report[0].after).toBe(2);
    expect(report[0].nextDue > "2026-01-02").toBe(true);
  });
  it("points to the next hall that is not cleared yet", () => {
    const clean = time.map((p, i) => at(p.id, p.items[0].id, true, "recognition", "2026-01-01", i));
    expect(nextOpenChapter(clean, EG_CHAPTERS[0].id)).toBe(EG_CHAPTERS[1].id);
    const all = EG_POINTS.map((p, i) => at(p.id, p.items[0].id, true, "recognition", "2026-01-01", i % 10));
    expect(nextOpenChapter(all, EG_CHAPTERS[0].id)).toBeNull();
  });
});

describe("fix-up pass", () => {
  const [a, b] = EG_POINTS;
  it("asks each missed point once more with a typed item the round didn't use", () => {
    const round = [
      { point: a, item: a.items[0] },
      { point: b, item: b.items[1] },
    ];
    const fix = fixUpItems(round, [a.id, a.id, b.id]);
    expect(fix.map((f) => f.point.id)).toEqual([a.id, b.id]);
    for (const f of fix) {
      expect(f.item.kind).not.toBe("choose");
      expect(round.some((r) => r.item.id === f.item.id)).toBe(false);
    }
  });
  it("never moves the level: a right fix-up doesn't climb, a wrong one costs no second level", () => {
    const due = at(a.id, a.items[1].id, true, "application", "2026-01-01", 1);
    const miss = at(a.id, a.items[2].id, false, "application", "2026-01-02", 2);
    const fixWrong = { ...at(a.id, a.items[1].id, false, "application", "2026-01-02", 3), fixUp: true };
    const lvl = (rows: CardAttempt[]) => egMastery(rows).get(a.id)!.level;
    expect(lvl([due, miss, fixWrong])).toBe(lvl([due, miss]));
    // Climb to Lv.3, miss (Lv.2): a wrong fix-up keeps Lv.2, where a plain second miss would drop to Lv.1.
    const climb = [
      at(a.id, a.items[1].id, true, "application", "2026-01-01", 1),
      at(a.id, a.items[2].id, true, "application", "2026-01-02", 2),
      at(a.id, a.items[1].id, true, "application", "2026-01-04", 3),
      at(a.id, a.items[2].id, false, "application", "2026-01-08", 4),
    ];
    expect(lvl(climb)).toBe(2);
    const again = at(a.id, a.items[1].id, false, "application", "2026-01-08", 5);
    expect(lvl([...climb, again])).toBe(1);
    expect(lvl([...climb, { ...again, fixUp: true }])).toBe(2);
    const fixRight = { ...fixWrong, isCorrect: true };
    expect(lvl([due, fixRight])).toBe(lvl([due]));
    const report = roundReport([{ point: a, item: a.items[2] }], [due, miss, fixRight], "2026-01-02T00:00:00.000Z", new Map());
    expect(report[0]).toMatchObject({ clean: 0, total: 1, fix: "fixed" });
  });
});

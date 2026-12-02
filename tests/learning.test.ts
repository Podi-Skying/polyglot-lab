import { describe, expect, it } from "vitest";
import { applyReview, intervalForStep, nextStep, previewIntervals } from "@/lib/scheduling/srs";
import { deriveUnitStatus, formatUnitRange, newUnitsForToday, pickNewUnits } from "@/lib/scheduling/units";
import { parseNumberedLines } from "@/lib/import/units";
import { coursePlan } from "@/lib/review/plan";
import type { LearningActivity, LearningUnit, ReviewCard } from "@/types";

const NOW = "2026-12-02T00:00:00.000Z";
const card = (over: Partial<ReviewCard> = {}): ReviewCard => ({
  id: "c",
  itemType: "unit",
  itemId: "u",
  languageId: "lang-en",
  step: 0,
  intervalDays: 0,
  dueDate: "2026-12-02",
  reviewCount: 0,
  lapses: 0,
  createdAt: NOW,
  ...over,
});
const unit = (n: number, over: Partial<LearningUnit> = {}): LearningUnit => ({
  id: `u${n}`,
  materialId: "m",
  languageId: "lang-en",
  unitNumber: n,
  title: `#${n}`,
  prompt: `prompt ${n}`,
  content: `answer ${n}`,
  status: "new",
  createdAt: NOW,
  updatedAt: NOW,
  ...over,
});

describe("spaced repetition ladder", () => {
  it("follows the PRD intervals: same day, 1, 3, 7, 14, 30 days", () => {
    expect([0, 1, 2, 3, 4, 5].map((s) => intervalForStep(s))).toEqual([0, 1, 3, 7, 14, 30]);
    expect(intervalForStep(6)).toBe(60);
    expect(intervalForStep(20)).toBe(365);
  });
  it("moves steps by grade", () => {
    expect(nextStep(3, "again")).toBe(0);
    expect(nextStep(0, "hard")).toBe(1);
    expect(nextStep(3, "hard")).toBe(3);
    expect(nextStep(3, "good")).toBe(4);
    expect(nextStep(3, "easy")).toBe(5);
  });
  it("schedules the next due date and counts lapses only after the first review", () => {
    const first = applyReview(card(), "good", "2026-12-02");
    expect(first).toMatchObject({ step: 1, intervalDays: 1, dueDate: "2026-12-03", reviewCount: 1, lapses: 0, lastGrade: "good" });
    const lapse = applyReview(card({ step: 4, reviewCount: 5 }), "again", "2026-12-02");
    expect(lapse).toMatchObject({ step: 0, dueDate: "2026-12-02", lapses: 1 });
    expect(applyReview(card(), "again", "2026-12-02").lapses).toBe(0);
  });
  it("respects a custom ladder", () => {
    expect(applyReview(card({ step: 1 }), "good", "2026-12-02", [0, 2, 5]).dueDate).toBe("2026-12-07");
    expect(previewIntervals({ step: 0 }, [0, 2, 5])).toEqual({ again: 0, hard: 2, good: 2, easy: 5 });
  });
});

describe("unit status", () => {
  const act = (activityType: LearningActivity["activityType"], extra: Partial<LearningActivity> = {}): LearningActivity => ({
    id: Math.random().toString(),
    learningUnitId: "u",
    materialId: "m",
    languageId: "lang-en",
    date: "2026-12-02",
    activityType,
    completedAt: NOW,
    ...extra,
  });
  it("is new until something happens, then learning", () => {
    expect(deriveUnitStatus(undefined, [])).toBe("new");
    expect(deriveUnitStatus(card(), [act("understand")])).toBe("learning");
  });
  it("progresses with the review step", () => {
    expect(deriveUnitStatus(card({ step: 1, reviewCount: 1 }), [])).toBe("practising");
    expect(deriveUnitStatus(card({ step: 3, reviewCount: 3 }), [])).toBe("reviewing");
  });
  it("needs stable recall AND application to be mastered", () => {
    const stable = card({ step: 5, reviewCount: 5, lastGrade: "good" });
    expect(deriveUnitStatus(stable, [])).toBe("reviewing");
    expect(deriveUnitStatus(stable, [act("apply", { text: "x" })])).toBe("mastered");
    expect(deriveUnitStatus(stable, [act("assess", { scores: { application: 4 } })])).toBe("mastered");
    expect(deriveUnitStatus(stable, [act("assess", { scores: { application: 3 } })])).toBe("reviewing");
  });
});

describe("daily new units", () => {
  it("backs off when reviews pile up", () => {
    expect(newUnitsForToday(3, 0)).toBe(3);
    expect(newUnitsForToday(3, 12)).toBe(1);
    expect(newUnitsForToday(3, 25)).toBe(0);
  });
  it("picks ready units in book order and skips empty ones", () => {
    const units = [unit(3), unit(1), unit(2, { content: undefined }), unit(4, { status: "learning" })];
    expect(pickNewUnits(units, 2).map((u) => u.unitNumber)).toEqual([1, 3]);
  });
  it("formats ranges", () => {
    expect(formatUnitRange([13, 12])).toBe("#12–13");
    expect(formatUnitRange([12, 15])).toBe("#12, #15");
    expect(formatUnitRange([7])).toBe("#7");
  });
  it("plans due units first, then new ones", () => {
    const units = [unit(1, { status: "practising" }), unit(2), unit(3), unit(4)];
    const cards = new Map([["u1", card({ itemId: "u1", dueDate: "2026-12-01", reviewCount: 2, step: 1, createdAt: "2026-11-25T00:00:00.000Z" })]]);
    const plan = coursePlan(units, cards, "2026-12-02", 2, 1);
    expect(plan.dueUnits.map((u) => u.unitNumber)).toEqual([1]);
    expect(plan.label).toEqual({ due: 1, range: "#2–3" });
  });
});

describe("parseNumberedLines", () => {
  it("parses common numbering styles", () => {
    const m = parseNumberedLines("1. First sentence.\n2) Second one\n3、第三句\n(4) Fourth\n５．Fifth");
    expect([...m.entries()]).toEqual([
      [1, "First sentence."],
      [2, "Second one"],
      [3, "第三句"],
      [4, "Fourth"],
      [5, "Fifth"],
    ]);
  });
  it("joins wrapped lines and ignores page numbers and number-led wraps", () => {
    const raw = ["1. 駅まで歩くと", "10 分ぐらいかかる", "", "2", "2. It takes about", "ten minutes to walk.", "3. 三つ目"].join("\n");
    const m = parseNumberedLines(raw);
    expect(m.get(1)).toBe("駅まで歩くと10 分ぐらいかかる");
    expect(m.get(2)).toBe("It takes about ten minutes to walk.");
    expect(m.get(3)).toBe("三つ目");
    expect(m.size).toBe(3);
  });
  it("falls back to line order when nothing is numbered", () => {
    expect([...parseNumberedLines("alpha\nbeta").entries()]).toEqual([
      [1, "alpha"],
      [2, "beta"],
    ]);
  });
});

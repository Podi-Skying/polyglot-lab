import { describe, expect, it } from "vitest";
import type { LearningActivity, ReviewLog, StudySession } from "@/types";
import { activeDays, computeExp, levelFor, playerProgress, rankFor, streakFor } from "@/lib/game/progress";

const log = (date: string, grade: ReviewLog["grade"], prev = 0, languageId = "lang-en"): ReviewLog => ({
  id: `${date}-${Math.random()}`,
  cardId: "c",
  itemType: "unit",
  itemId: "u",
  languageId,
  grade,
  date,
  prevIntervalDays: prev,
  nextIntervalDays: 1,
  reviewedAt: `${date}T00:00:00.000Z`,
});
const session = (date: string, s: Partial<StudySession>): StudySession =>
  ({ id: `${date}-${Math.random()}`, date, languageId: "lang-en", method: "chunks", durationMinutes: 10, ...s }) as StudySession;
const act = (date: string, a: Partial<LearningActivity>): LearningActivity =>
  ({
    id: Math.random().toString(),
    learningUnitId: "u",
    materialId: "m",
    languageId: "lang-en",
    date,
    activityType: "read",
    completedAt: "",
    ...a,
  }) as LearningActivity;

describe("EXP", () => {
  it("rewards practice, retention and timed minutes, never self-reports", () => {
    const b = computeExp({
      reviewLogs: [log("2026-12-01", "again"), log("2026-12-02", "good"), log("2026-12-02", "good", 1)],
      activities: [
        act("2026-12-02", { activityType: "apply", text: "I think so." }),
        act("2026-12-02", { activityType: "retrieve", autoVerdict: "correct" }),
        act("2026-12-02", { activityType: "apply", text: "  " }),
      ],
      sessions: [
        session("2026-12-02", { source: "timer", activeSeconds: 330 }),
        session("2026-12-02", { source: "manual", durationMinutes: 60 }),
        session("2026-12-02", { source: "task" }),
      ],
    });
    expect(b).toMatchObject({ answers: 6, remembered: 6, delayed: 5, apply: 5, autoCorrect: 3, minutes: 5 });
    expect(b.total).toBe(30);
  });

  it("filters by day and language", () => {
    const input = { reviewLogs: [log("2026-12-01", "good"), log("2026-12-02", "good", 0, "lang-ja")], activities: [], sessions: [] };
    expect(computeExp(input, { date: "2026-12-02" }).total).toBe(5);
    expect(computeExp(input, { languageId: "lang-en" }).total).toBe(5);
  });
});

describe("levels", () => {
  it("levels up on a gentle curve", () => {
    expect(levelFor(0)).toEqual({ level: 1, into: 0, need: 100, total: 0 });
    expect(levelFor(99).level).toBe(1);
    expect(levelFor(100)).toMatchObject({ level: 2, into: 0, need: 150 });
    expect(levelFor(620)).toMatchObject({ level: 4, into: 170, need: 250 });
    expect(rankFor(1)).toBe("novice");
    expect(rankFor(3)).toBe("explorer");
    expect(rankFor(15)).toBe("master");
  });
});

describe("streak", () => {
  const days = (...d: string[]) => new Set(d);
  it("counts today and earlier days", () => {
    expect(streakFor(days("2026-11-30", "2026-12-01", "2026-12-02"), "2026-12-02")).toEqual({ days: 3, state: "active", totalDays: 3 });
    expect(streakFor(days("2026-11-30", "2026-12-01"), "2026-12-02")).toMatchObject({ days: 2, state: "waiting" });
  });
  it("one missed day does not reset it", () => {
    expect(streakFor(days("2026-11-29", "2026-11-30"), "2026-12-02")).toMatchObject({ days: 2, state: "recover" });
    expect(streakFor(days("2026-11-28", "2026-11-29", "2026-12-01", "2026-12-02"), "2026-12-02")).toMatchObject({ days: 4, state: "active" });
  });
  it("a longer break starts fresh but keeps total days", () => {
    expect(streakFor(days("2026-11-20", "2026-11-21"), "2026-12-02")).toEqual({ days: 0, state: "new", totalDays: 2 });
  });
  it("only real practice makes a day active", () => {
    const d = activeDays({
      sessions: [session("2026-12-01", { source: "manual" }), session("2026-12-02", { source: "timer", activeSeconds: 20 })],
      reviewLogs: [],
      activities: [act("2026-11-30", { activityType: "read" })],
    });
    expect(d.size).toBe(0);
  });
});

describe("player", () => {
  it("summarises level, today and skills per language", () => {
    const p = playerProgress(
      { reviewLogs: [log("2026-12-02", "good", 3), log("2026-12-02", "good", 0, "lang-ja")], activities: [], sessions: [] },
      ["lang-en", "lang-ja"],
      "2026-12-02",
    );
    expect(p.exp.total).toBe(15);
    expect(p.today.total).toBe(15);
    expect(p.skills.map((s) => s.exp)).toEqual([10, 5]);
    expect(p.delayedTotal).toBe(1);
    expect(p.streak.state).toBe("active");
  });
});

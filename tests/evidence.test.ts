import { describe, expect, it } from "vitest";
import type { DailyTask, LearningActivity, ReviewLog, StudySession } from "@/types";
import { scoreRecall, tokenize } from "@/lib/evidence/recall";
import { IDLE_AFTER_MS, MAX_STEP_MS, activeMinutes, input, setPaused, startTimer, tick, timerStatus } from "@/lib/evidence/timer";
import { countEvidence, requirementFor, taskEvidence } from "@/lib/evidence/tasks";
import { nextStep, quickHref } from "@/lib/evidence/start";
import type { TaskHint } from "@/lib/review/hints";

describe("scoreRecall", () => {
  it("treats contractions, case and punctuation as equal", () => {
    expect(tokenize("I'm sure it won't rain.")).toEqual(tokenize("i am sure it will not rain"));
    const s = scoreRecall("i am sure it will not rain", "I'm sure it won't rain.");
    expect(s.verdict).toBe("correct");
    expect(s.score).toBe(1);
  });

  it("marks a near miss as almost and lists the missing words", () => {
    const s = scoreRecall("She has lived in Tokyo for years", "She has lived in Tokyo for ten years.");
    expect(s.verdict).toBe("almost");
    expect(s.missing).toEqual(["ten"]);
    expect(s.extra).toEqual([]);
  });

  it("scores unrelated or empty answers as incorrect", () => {
    expect(scoreRecall("I like apples", "The station is far from here.").verdict).toBe("incorrect");
    expect(scoreRecall("   ", "Hello there.").verdict).toBe("incorrect");
  });

  it("compares CJK text character by character", () => {
    expect(scoreRecall("駅はここから遠い", "駅はここから遠い。").verdict).toBe("correct");
    expect(scoreRecall("駅は遠い", "駅はここから遠い").verdict).not.toBe("correct");
  });
});

describe("study timer", () => {
  const idle = IDLE_AFTER_MS.recall;

  it("counts visible, recently-active time only", () => {
    let s = startTimer(0);
    for (let t = 1000; t <= 60_000; t += 1000) s = tick(s, t, true, idle);
    expect(s.activeMs).toBe(60_000);
    // Hidden tab: nothing counted.
    for (let t = 61_000; t <= 120_000; t += 1000) s = tick(s, t, false, idle);
    expect(s.activeMs).toBe(60_000);
    expect(s.idleMs).toBe(0);
  });

  it("stops counting after the idle allowance and resumes on input", () => {
    let s = startTimer(0);
    for (let t = 1000; t <= idle + 60_000; t += 1000) s = tick(s, t, true, idle);
    expect(s.activeMs).toBe(idle);
    expect(s.idleMs).toBe(60_000);
    expect(timerStatus(s, idle + 60_000, true, idle)).toBe("idle");
    s = input(s, idle + 61_000, true, idle);
    s = tick(s, idle + 62_000, true, idle);
    expect(s.activeMs).toBe(idle + 1000);
  });

  it("does not count while paused, and caps long gaps such as a sleeping laptop", () => {
    let s = setPaused(startTimer(0), true, 0, true, idle);
    s = tick(s, 30_000, true, idle);
    expect(s.activeMs).toBe(0);
    s = setPaused(s, false, 30_000, true, idle);
    s = tick(s, 31_000, true, idle);
    expect(s.activeMs).toBe(1000);
    // An hour-long gap between ticks (sleep): at most one step is accounted, and as idle, not study.
    s = tick(s, 31_000 + 3_600_000, true, idle);
    expect(s.activeMs).toBe(1000);
    expect(s.idleMs).toBe(MAX_STEP_MS);
  });

  it("stores minutes to one decimal", () => {
    expect(activeMinutes(90_000)).toBe(1.5);
    expect(activeMinutes(0)).toBe(0);
  });
});

const DATE = "2026-12-02";
const task = (method: DailyTask["method"], plannedMinutes: number, status: DailyTask["status"] = "pending"): DailyTask => ({
  id: `t-${method}`,
  date: DATE,
  languageId: "en",
  method,
  plannedMinutes,
  status,
  order: 0,
  createdAt: DATE,
});
const timed = (method: DailyTask["method"], minutes: number, source: StudySession["source"] = "timer"): StudySession => ({
  id: `s-${method}-${minutes}-${source}`,
  date: DATE,
  languageId: "en",
  method,
  durationMinutes: minutes,
  source,
  completedAt: DATE,
});
const log = (itemType: ReviewLog["itemType"], grade: ReviewLog["grade"], date = DATE): ReviewLog => ({
  id: `${itemType}-${grade}-${Math.random()}`,
  cardId: "c",
  itemType,
  itemId: "i",
  languageId: "en",
  grade,
  date,
  prevIntervalDays: 0,
  nextIntervalDays: 1,
  reviewedAt: DATE,
});

describe("task evidence", () => {
  it("verifies a chunks task only with enough timed minutes and recalls", () => {
    const t = task("chunks", 20);
    expect(requirementFor(t)).toEqual({ minutes: 15, attempts: 3, verifiable: true });
    const counts = countEvidence([log("unit", "good"), log("unit", "again"), log("chunk", "good")], [], DATE);
    expect(taskEvidence(t, [timed("chunks", 10)], counts).state).toBe("in_progress");
    const done = taskEvidence(t, [timed("chunks", 10), timed("chunks", 5.5)], counts);
    expect(done.state).toBe("verified");
    expect(done.correct).toBe(2);
    expect(done.autoChecked).toBe(0);
  });

  it("never counts self-reported minutes as evidence", () => {
    const t = task("vocabulary", 10, "done");
    const counts = countEvidence(Array.from({ length: 5 }, () => log("vocabulary", "good")), [], DATE);
    expect(taskEvidence(t, [timed("vocabulary", 10, "task")], counts).state).toBe("self_reported");
    expect(taskEvidence(t, [timed("vocabulary", 8)], counts).state).toBe("verified");
  });

  it("ignores other days and counts apply sentences for speaking", () => {
    const apply = (text: string): LearningActivity => ({
      id: text,
      learningUnitId: "u",
      materialId: "m",
      languageId: "en",
      date: DATE,
      activityType: "apply",
      text,
      completedAt: DATE,
    });
    const counts = countEvidence([log("unit", "good", "2026-12-01")], [apply("One."), apply("Two."), apply("  ")], DATE);
    expect(counts.get("en:chunks")).toBeUndefined();
    expect(taskEvidence(task("speaking", 10), [], counts).state).toBe("verified");
  });

  it("keeps listening and reading as self-report only until their screens exist", () => {
    const e = taskEvidence(task("listening", 25), [timed("listening", 30)], new Map());
    expect(e.requirement.verifiable).toBe(false);
    expect(e.state).toBe("in_progress");
  });

  it("starts with due reviews, then the course", () => {
    const tasks = [{ ...task("chunks", 20), order: 0 }, { ...task("vocabulary", 9), order: 1 }];
    const hints = new Map<string, TaskHint>([
      ["en:chunks", { kind: "course", href: "/materials/unit/?id=u1" }],
      ["en:vocabulary", { kind: "cards", n: 4, href: "/review/?lang=en" }],
    ]);
    const ev = new Map(tasks.map((t) => [t.id, taskEvidence(t, [], new Map())]));
    expect(nextStep(tasks, ev, hints)?.href).toBe("/review/?lang=en&start=due");
    hints.set("en:vocabulary", { kind: "cards", n: 0, href: "/review/?lang=en" });
    expect(nextStep(tasks, ev, hints)).toMatchObject({ href: "/materials/unit/?id=u1", task: { method: "chunks" } });
    expect(quickHref(true, hints)).toBe("/review/?start=quick");
    expect(quickHref(false, hints)).toBe("/materials/unit/?id=u1");
  });
});

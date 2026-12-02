import { describe, expect, it } from "vitest";
import { allocateMinutes } from "@/lib/scheduling/allocate";
import { generateDailyPlan, languageMinutes } from "@/lib/scheduling/plan";
import { normalizePriorities, rebalancePriorities } from "@/lib/scheduling/priorities";
import { defaultLanguages, defaultSettings } from "@/data/seed/defaults";
import type { DailyTask } from "@/types";

const NOW = "2026-12-02T00:00:00.000Z";
const langs = () => defaultLanguages(NOW, "2026-12-01");
const settings = () => defaultSettings(NOW);
const byKey = (tasks: DailyTask[]) => Object.fromEntries(tasks.map((t) => [`${t.languageId}:${t.method}`, t.plannedMinutes]));

describe("allocateMinutes", () => {
  it("always sums to the total", () => {
    for (const total of [0, 1, 7, 45, 84, 120, 299]) {
      const out = allocateMinutes(total, { a: 33, b: 33, c: 34 });
      expect(Object.values(out).reduce((s, x) => s + x, 0)).toBe(total);
    }
  });
  it("gives zero to zero weights and handles all-zero", () => {
    expect(allocateMinutes(10, { a: 0, b: 1 })).toEqual({ a: 0, b: 10 });
    expect(allocateMinutes(10, { a: 0, b: 0 })).toEqual({ a: 0, b: 0 });
  });
});

describe("generateDailyPlan", () => {
  it("splits 120 minutes 70/30 into English 84 and Japanese 36", () => {
    expect(languageMinutes(120, langs())).toEqual({ "lang-en": 84, "lang-ja": 36 });
  });

  it("reproduces the PRD's example 120-minute schedule", () => {
    const plan = generateDailyPlan("2026-12-02", settings(), langs(), NOW);
    expect(byKey(plan)).toEqual({
      "lang-en:chunks": 20,
      "lang-en:listening": 25,
      "lang-en:reading": 20,
      "lang-en:vocabulary": 9,
      "lang-en:speaking": 10,
      "lang-ja:chunks": 10,
      "lang-ja:listening": 15,
      "lang-ja:reading": 7,
      "lang-ja:vocabulary": 2,
      "lang-ja:speaking": 2,
    });
    expect(plan.reduce((s, t) => s + t.plannedMinutes, 0)).toBe(120);
    expect(plan.every((t) => t.status === "pending" && t.date === "2026-12-02")).toBe(true);
  });

  it("follows a changed allocation and total", () => {
    const l = langs();
    l[0].priority = 50;
    l[1].priority = 50;
    const s = { ...settings(), dailyTargetMinutes: 90 };
    const plan = generateDailyPlan("2026-12-02", s, l, NOW);
    const en = plan.filter((t) => t.languageId === "lang-en").reduce((a, t) => a + t.plannedMinutes, 0);
    expect(en).toBe(45);
    expect(plan.reduce((a, t) => a + t.plannedMinutes, 0)).toBe(90);
  });

  it("skips paused languages and rest days", () => {
    const l = langs();
    l[1].isActive = false;
    const plan = generateDailyPlan("2026-12-02", settings(), l, NOW);
    expect(plan.every((t) => t.languageId === "lang-en")).toBe(true);
    expect(plan.reduce((a, t) => a + t.plannedMinutes, 0)).toBe(120);
    // 2026-12-06 is a Sunday
    expect(generateDailyPlan("2026-12-06", { ...settings(), restDays: [0] }, langs(), NOW)).toEqual([]);
  });
});

describe("priorities", () => {
  it("rebalances the other language when one changes", () => {
    expect(rebalancePriorities([{ id: "en", priority: 70 }, { id: "ja", priority: 30 }], "en", 60)).toEqual({ en: 60, ja: 40 });
  });
  it("rebalances three languages proportionally and sums to 100", () => {
    const out = rebalancePriorities(
      [{ id: "a", priority: 50 }, { id: "b", priority: 30 }, { id: "c", priority: 20 }],
      "a",
      40,
    );
    expect(out.a).toBe(40);
    expect(out.a + out.b + out.c).toBe(100);
    expect(out.b).toBeGreaterThan(out.c);
  });
  it("normalises to 100", () => {
    const out = normalizePriorities([{ id: "a", priority: 70 }, { id: "b", priority: 30 }, { id: "c", priority: 33 }]);
    expect(Object.values(out).reduce((s, x) => s + x, 0)).toBe(100);
  });
});

describe("re-planning with completed tasks", () => {
  it("keeps done tasks and still hits the daily target per language", () => {
    const l = langs();
    const first = generateDailyPlan("2026-12-02", settings(), l, NOW);
    const done = first
      .filter((t) => t.method === "chunks")
      .map((t) => ({ ...t, status: "done" as const }));
    l[0].priority = 60;
    l[1].priority = 40;
    const fresh = generateDailyPlan("2026-12-02", settings(), l, NOW, done);
    const all = [...done, ...fresh];
    const sum = (id: string) => all.filter((t) => t.languageId === id).reduce((a, t) => a + t.plannedMinutes, 0);
    expect(sum("lang-en")).toBe(72);
    expect(sum("lang-ja")).toBe(48);
    expect(fresh.some((t) => t.method === "chunks")).toBe(false);
  });
});

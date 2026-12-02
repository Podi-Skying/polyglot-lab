import { describe, expect, it } from "vitest";
import { computeWeeklyStats, currentStreak } from "@/lib/analytics/stats";
import { parseBackup } from "@/lib/validation/backup";
import { weekOf } from "@/lib/dates";
import { defaultLanguages, defaultSettings } from "@/data/seed/defaults";
import type { DailyTask, StudySession } from "@/types";

const NOW = "2026-12-02T00:00:00.000Z";
const session = (date: string, languageId: string, minutes: number): StudySession => ({
  id: `${date}-${languageId}-${minutes}`,
  date,
  languageId,
  method: "reading",
  durationMinutes: minutes,
  completedAt: NOW,
});
const task = (date: string, status: DailyTask["status"]): DailyTask => ({
  id: `${date}-${status}-${Math.random()}`,
  date,
  languageId: "lang-en",
  method: "chunks",
  plannedMinutes: 10,
  status,
  order: 0,
  createdAt: NOW,
});

describe("dates", () => {
  it("builds a Monday-first week", () => {
    expect(weekOf("2026-12-02")).toEqual([
      "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06",
    ]);
  });
});

describe("computeWeeklyStats", () => {
  const week = weekOf("2026-12-02");
  it("totals per day, language and completion", () => {
    const stats = computeWeeklyStats(
      week,
      [session("2026-11-30", "lang-en", 30), session("2026-11-30", "lang-ja", 10), session("2026-12-02", "lang-en", 20), session("2026-11-29", "lang-en", 99)],
      [task("2026-11-30", "done"), task("2026-12-02", "pending"), task("2026-12-03", "pending")],
      "2026-12-02",
    );
    expect(stats.totalMinutes).toBe(60);
    expect(stats.byLanguage).toEqual({ "lang-en": 50, "lang-ja": 10 });
    expect(stats.daysStudied).toBe(2);
    expect(stats.days[0].total).toBe(40);
    // Future task (12-03) is not counted
    expect(stats.completionRate).toBe(0.5);
  });
});

describe("currentStreak", () => {
  it("counts back from today, or from yesterday if today is empty", () => {
    const s = [session("2026-11-30", "a", 5), session("2026-12-01", "a", 5)];
    expect(currentStreak(s, "2026-12-02")).toBe(2);
    expect(currentStreak([...s, session("2026-12-02", "a", 5)], "2026-12-02")).toBe(3);
    expect(currentStreak(s, "2026-12-03")).toBe(0);
  });
});

describe("parseBackup", () => {
  const valid = {
    app: "polyglot-lab",
    schemaVersion: 1,
    exportedAt: NOW,
    data: {
      settings: [defaultSettings(NOW)],
      languages: defaultLanguages(NOW, "2026-12-01"),
      dailyTasks: [task("2026-12-02", "done")],
      studySessions: [session("2026-12-02", "lang-ja", 15)],
      mistakes: [],
      realLifeUses: [],
    },
  };

  it("accepts a valid backup", () => {
    const r = parseBackup(JSON.stringify(valid), 1);
    expect(r.ok).toBe(true);
  });
  it("rejects malformed JSON, wrong app, newer schema and orphan records", () => {
    expect(parseBackup("{nope", 1)).toEqual({ ok: false, error: "invalidJson" });
    expect(parseBackup(JSON.stringify({ ...valid, app: "other" }), 1).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ ...valid, schemaVersion: 2 }), 1)).toEqual({ ok: false, error: "newerVersion" });
    const orphan = { ...valid, data: { ...valid.data, studySessions: [session("2026-12-02", "ghost", 5)] } };
    expect(parseBackup(JSON.stringify(orphan), 1).ok).toBe(false);
  });
  it("rejects invalid field values", () => {
    const bad = { ...valid, data: { ...valid.data, studySessions: [{ ...session("2026-12-02", "lang-en", 5), method: "hacking" }] } };
    expect(parseBackup(JSON.stringify(bad), 1).ok).toBe(false);
    const badDate = { ...valid, data: { ...valid.data, studySessions: [session("2026-13-45", "lang-en", 5)] } };
    expect(parseBackup(JSON.stringify(badDate), 1).ok).toBe(false);
  });
});

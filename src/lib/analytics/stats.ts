import type { DailyTask, LearningMethod, StudySession } from "@/types";

export interface DayStat {
  date: string;
  total: number;
  byLanguage: Record<string, number>;
}

export interface WeeklyStats {
  days: DayStat[];
  totalMinutes: number;
  byLanguage: Record<string, number>;
  byMethod: Partial<Record<LearningMethod, number>>;
  daysStudied: number;
  plannedMinutes: number;
  /** Done tasks / planned tasks for days up to and including `today`. 0–1, null if nothing planned. */
  completionRate: number | null;
}

export function sumMinutes(sessions: StudySession[]): number {
  return sessions.reduce((s, x) => s + x.durationMinutes, 0);
}

export function minutesByLanguage(sessions: StudySession[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const s of sessions) out[s.languageId] = (out[s.languageId] ?? 0) + s.durationMinutes;
  return out;
}

export function computeWeeklyStats(
  weekDays: string[],
  sessions: StudySession[],
  tasks: DailyTask[],
  today: string,
): WeeklyStats {
  const inWeek = new Set(weekDays);
  const weekSessions = sessions.filter((s) => inWeek.has(s.date));
  const days: DayStat[] = weekDays.map((date) => {
    const daySessions = weekSessions.filter((s) => s.date === date);
    return { date, total: sumMinutes(daySessions), byLanguage: minutesByLanguage(daySessions) };
  });

  const byMethod: Partial<Record<LearningMethod, number>> = {};
  for (const s of weekSessions) byMethod[s.method] = (byMethod[s.method] ?? 0) + s.durationMinutes;

  const countedTasks = tasks.filter((t) => inWeek.has(t.date) && t.date <= today);
  const done = countedTasks.filter((t) => t.status === "done").length;

  return {
    days,
    totalMinutes: sumMinutes(weekSessions),
    byLanguage: minutesByLanguage(weekSessions),
    byMethod,
    daysStudied: days.filter((d) => d.total > 0).length,
    plannedMinutes: countedTasks.reduce((s, t) => s + t.plannedMinutes, 0),
    completionRate: countedTasks.length ? done / countedTasks.length : null,
  };
}

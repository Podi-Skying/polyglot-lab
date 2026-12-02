import { LEARNING_METHODS, type AppSettings, type DailyTask, type Language } from "@/types";
import { allocateMinutes } from "./allocate";
import { newId } from "@/lib/id";
import { weekdayOf } from "@/lib/dates";

/** Minutes per active language for one day. */
export function languageMinutes(
  totalMinutes: number,
  languages: Language[],
): Record<string, number> {
  const active = languages.filter((l) => l.isActive);
  const weights = Object.fromEntries(active.map((l) => [l.id, l.priority]));
  return allocateMinutes(totalMinutes, weights);
}

export function isRestDay(date: string, settings: AppSettings): boolean {
  return settings.restDays.includes(weekdayOf(date));
}

/**
 * Build the automatic daily plan ("Personal Learning Mode"):
 * total minutes → languages by priority → methods by each language's weights.
 * Returns no tasks on rest days. Tasks with 0 minutes are dropped.
 *
 * `keep` are tasks already completed today (when re-planning): their methods
 * are not scheduled again, and their minutes count against their language's
 * share, so kept + new tasks still add up to the daily target.
 */
export function generateDailyPlan(
  date: string,
  settings: AppSettings,
  languages: Language[],
  now: string = new Date().toISOString(),
  keep: DailyTask[] = [],
): DailyTask[] {
  if (isRestDay(date, settings)) return [];
  const ordered = [...languages].filter((l) => l.isActive).sort((a, b) => a.order - b.order);
  const perLanguage = languageMinutes(settings.dailyTargetMinutes, ordered);

  const tasks: DailyTask[] = [];
  for (const lang of ordered) {
    const kept = keep.filter((t) => t.languageId === lang.id);
    const keptMinutes = kept.reduce((sum, t) => sum + t.plannedMinutes, 0);
    const keptMethods = new Set(kept.map((t) => t.method));
    const weights = Object.fromEntries(
      LEARNING_METHODS.map((m) => [m, keptMethods.has(m) ? 0 : lang.methodWeights[m]]),
    ) as typeof lang.methodWeights;
    const perMethod = allocateMinutes(Math.max(0, (perLanguage[lang.id] ?? 0) - keptMinutes), weights);
    for (const method of LEARNING_METHODS) {
      const minutes = perMethod[method] ?? 0;
      if (minutes <= 0) continue;
      tasks.push({
        id: newId(),
        date,
        languageId: lang.id,
        method,
        plannedMinutes: minutes,
        status: "pending",
        order: tasks.length,
        createdAt: now,
      });
    }
  }
  return tasks;
}

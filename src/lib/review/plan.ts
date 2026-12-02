import type { LearningUnit, ReviewCard } from "@/types";
import { toDateKey } from "@/lib/dates";
import { formatUnitRange, isUnitReady, newUnitsForToday, pickNewUnits } from "@/lib/scheduling/units";

export interface CoursePlan {
  dueUnits: LearningUnit[];
  newUnits: LearningUnit[];
  label: { due: number; range: string };
}

/**
 * Today's plan for one material (PRD materials §5.3 / §8):
 * due reviews first, then 2–3 new units, fewer when the review load is heavy.
 * `dueLoad` is the learner's total due cards in that language.
 */
export function coursePlan(
  units: LearningUnit[],
  unitCards: Map<string, ReviewCard>,
  today: string,
  newPerDay: number,
  dueLoad: number,
): CoursePlan {
  const dueUnits = units
    .filter((u) => isUnitReady(u) && (unitCards.get(u.id)?.dueDate ?? "9999") <= today)
    .sort((a, b) => a.unitNumber - b.unitNumber);
  // Units introduced today already used part of today's new-unit quota.
  const startedToday = units.filter((u) => {
    const c = unitCards.get(u.id);
    return c !== undefined && toDateKey(new Date(c.createdAt)) === today;
  }).length;
  const quota = Math.max(0, newUnitsForToday(newPerDay, dueLoad) - startedToday);
  const newUnits = pickNewUnits(units, quota);
  return {
    dueUnits,
    newUnits,
    label: { due: dueUnits.length, range: formatUnitRange(newUnits.map((u) => u.unitNumber)) },
  };
}

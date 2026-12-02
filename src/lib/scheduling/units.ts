import type { LearningActivity, LearningUnit, ReviewCard, UnitStatus } from "@/types";
import { STABLE_STEP } from "./srs";

/** A unit can be practised once it has something to recall. */
export function isUnitReady(unit: Pick<LearningUnit, "prompt" | "content">): boolean {
  return Boolean(unit.prompt?.trim() && unit.content?.trim());
}

/**
 * Derive a unit's status from its review card and activities.
 * Mastered needs stable recall (survived the 14-day step) AND evidence of
 * application (an "apply" activity or a self-assessed application score ≥ 4).
 */
export function deriveUnitStatus(card: ReviewCard | undefined, activities: LearningActivity[]): UnitStatus {
  if (!card && activities.length === 0) return "new";
  if (!card || card.reviewCount === 0) return "learning";
  const applied = activities.some(
    (a) => a.activityType === "apply" || (a.scores?.application ?? 0) >= 4,
  );
  if (card.step >= STABLE_STEP && card.lastGrade !== "again" && applied) return "mastered";
  if (card.step >= 3) return "reviewing";
  if (card.step >= 1) return "practising";
  return "learning";
}

/**
 * How many new units to introduce today. Starts from the setting and backs
 * off when the review load is heavy, so reviews never pile up.
 */
export function newUnitsForToday(target: number, dueReviews: number): number {
  if (dueReviews >= 20) return 0;
  if (dueReviews >= 10) return Math.min(target, 1);
  return Math.max(0, target);
}

/** Pick the next new units in book order. */
export function pickNewUnits(units: LearningUnit[], count: number): LearningUnit[] {
  return units
    .filter((u) => u.status === "new" && isUnitReady(u))
    .sort((a, b) => a.unitNumber - b.unitNumber)
    .slice(0, count);
}

/** "#12", "#12–13", "#12, #15" */
export function formatUnitRange(numbers: number[]): string {
  const sorted = [...numbers].sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const contiguous = sorted.every((n, i) => i === 0 || n === sorted[i - 1] + 1);
  if (sorted.length > 1 && contiguous) return `#${sorted[0]}–${sorted[sorted.length - 1]}`;
  return sorted.map((n) => `#${n}`).join(", ");
}

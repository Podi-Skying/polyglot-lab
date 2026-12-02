import type { ReviewCard, ReviewGrade } from "@/types";
import { addDays } from "@/lib/dates";

export const DEFAULT_REVIEW_INTERVALS = [0, 1, 3, 7, 14, 30];
const MAX_INTERVAL_DAYS = 365;

/** Interval in days for a step on the ladder; past the end it keeps doubling. */
export function intervalForStep(step: number, ladder: number[] = DEFAULT_REVIEW_INTERVALS): number {
  const steps = ladder.length ? ladder : DEFAULT_REVIEW_INTERVALS;
  if (step < steps.length) return Math.max(0, steps[step]);
  const last = Math.max(1, steps[steps.length - 1]);
  return Math.min(MAX_INTERVAL_DAYS, last * 2 ** (step - steps.length + 1));
}

/**
 * Ladder scheduler (PRD §4.4):
 *  again → back to step 0 (due today) and counts a lapse
 *  hard  → repeat the current step (at least step 1)
 *  good  → next step
 *  easy  → skip a step
 */
export function nextStep(step: number, grade: ReviewGrade): number {
  switch (grade) {
    case "again":
      return 0;
    case "hard":
      return Math.max(1, step);
    case "good":
      return step + 1;
    case "easy":
      return step + 2;
  }
}

export function applyReview(
  card: ReviewCard,
  grade: ReviewGrade,
  today: string,
  ladder: number[] = DEFAULT_REVIEW_INTERVALS,
  now: string = new Date().toISOString(),
): ReviewCard {
  const step = nextStep(card.step, grade);
  const intervalDays = intervalForStep(step, ladder);
  return {
    ...card,
    step,
    intervalDays,
    dueDate: addDays(today, intervalDays),
    reviewCount: card.reviewCount + 1,
    lapses: card.lapses + (grade === "again" && card.reviewCount > 0 ? 1 : 0),
    lastGrade: grade,
    lastReviewedAt: now,
  };
}

/** Preview the interval each grade would give, for button labels. */
export function previewIntervals(card: Pick<ReviewCard, "step">, ladder?: number[]): Record<ReviewGrade, number> {
  return {
    again: intervalForStep(nextStep(card.step, "again"), ladder),
    hard: intervalForStep(nextStep(card.step, "hard"), ladder),
    good: intervalForStep(nextStep(card.step, "good"), ladder),
    easy: intervalForStep(nextStep(card.step, "easy"), ladder),
  };
}

export function isDue(card: Pick<ReviewCard, "dueDate">, today: string): boolean {
  return card.dueDate <= today;
}

/** Cards at or past this step have survived a ~2-week gap. */
export const STABLE_STEP = 5;

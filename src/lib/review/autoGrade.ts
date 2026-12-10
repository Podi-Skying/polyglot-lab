import type { ReviewGrade } from "@/types";
import type { RecallVerdict } from "@/lib/evidence/recall";
import type { AnswerVerdict } from "@/lib/cards/answer";

/**
 * Reviews are graded by the typed answer, never by the learner's own rating (Kai, 2026-12-10): a card that
 * only "felt familiar" was rated Easy and then couldn't be written in the exam. The answer decides; the best
 * grade is Good, so no answer sends a card further than the normal next step.
 */
export function gradeFromRecall(verdict: RecallVerdict | undefined, gaveUp = false): ReviewGrade {
  if (gaveUp || !verdict) return "again";
  return verdict === "correct" ? "good" : verdict === "almost" ? "hard" : "again";
}

/** A typed word or chunk: right is Good, a one-letter slip or another word that fits is Hard, else Again. */
export function gradeFromAnswer(verdict: AnswerVerdict | undefined, gaveUp = false): ReviewGrade {
  if (gaveUp || !verdict) return "again";
  return verdict === "correct" ? "good" : verdict === "typo" || verdict === "synonym" ? "hard" : "again";
}

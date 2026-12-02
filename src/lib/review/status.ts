import type { ReviewCard } from "@/types";
import { STABLE_STEP } from "@/lib/scheduling/srs";

export type ReviewState = "new" | "learning" | "due" | "stable";

export function reviewState(card: ReviewCard | undefined, today: string): ReviewState | null {
  if (!card) return null;
  if (card.reviewCount === 0) return "new";
  if (card.dueDate <= today) return "due";
  if (card.step >= STABLE_STEP) return "stable";
  return "learning";
}

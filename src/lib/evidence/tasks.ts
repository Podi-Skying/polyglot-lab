import type { CardAttempt, DailyTask, LearningActivity, LearningMethod, ReviewItemType, ReviewLog, StudySession } from "@/types";

/**
 * Task status from practice evidence (spec §2.1, §5.1) instead of a bare
 * checkbox. Everything here is derived from rows that already exist (timer
 * sessions, review logs, activities), so nothing is stored twice.
 */

export type TaskEvidenceState = "planned" | "in_progress" | "verified" | "self_reported" | "skipped";

export interface TaskRequirement {
  /** Active (timed) minutes needed. 0 = no time requirement. */
  minutes: number;
  /** Answers / sentences needed. 0 = none. */
  attempts: number;
  /** False when the app has no practice screen for this method yet (self-report only). */
  verifiable: boolean;
}

export interface EvidenceCount {
  attempts: number;
  /** Answers the learner graded as remembered (self-assessment). */
  correct: number;
  /** Typed recalls that were auto-checked, and how many of them matched (spec §4.3: kept apart from self-rating). */
  autoChecked: number;
  autoCorrect: number;
}

export interface TaskEvidence {
  state: TaskEvidenceState;
  requirement: TaskRequirement;
  activeMinutes: number;
  attempts: number;
  correct: number;
  autoChecked: number;
  autoCorrect: number;
}

/** Share of the planned minutes that must be actively timed. */
export const TIME_SHARE = 0.75;

export function requirementFor(task: Pick<DailyTask, "method" | "plannedMinutes">): TaskRequirement {
  const minutes = Math.max(1, Math.round(task.plannedMinutes * TIME_SHARE));
  switch (task.method) {
    case "chunks":
      return { minutes, attempts: 3, verifiable: true };
    case "vocabulary":
      return { minutes, attempts: 5, verifiable: true };
    case "speaking":
      // Time on the unit page is counted under chunks; speaking is verified by output.
      return { minutes: 0, attempts: 2, verifiable: true };
    default:
      // 100LS and SSS practice screens arrive in Milestone 4.
      return { minutes, attempts: 0, verifiable: false };
  }
}

/** Which daily-plan method a review counts toward. */
export function methodForReview(itemType: ReviewItemType): LearningMethod {
  return itemType === "unit" || itemType === "chunk" ? "chunks" : "vocabulary";
}

export const evidenceKey = (languageId: string, method: LearningMethod) => `${languageId}:${method}`;

/** Count today's answers per language and method. Unit recalls are counted once, via their review log. */
export function countEvidence(
  reviewLogs: ReviewLog[],
  activities: LearningActivity[],
  date: string,
  cardAttempts: CardAttempt[] = [],
): Map<string, EvidenceCount> {
  const out = new Map<string, EvidenceCount>();
  const get = (key: string) => {
    const c = out.get(key) ?? { attempts: 0, correct: 0, autoChecked: 0, autoCorrect: 0 };
    out.set(key, c);
    return c;
  };
  for (const log of reviewLogs) {
    if (log.date !== date) continue;
    const c = get(evidenceKey(log.languageId, methodForReview(log.itemType)));
    c.attempts++;
    if (log.grade !== "again") c.correct++;
  }
  for (const a of activities) {
    if (a.date !== date) continue;
    if (a.activityType === "apply" && a.text?.trim()) {
      const c = get(evidenceKey(a.languageId, "speaking"));
      c.attempts++;
      c.correct++;
    }
    if (a.activityType === "retrieve" && a.autoVerdict) {
      const c = get(evidenceKey(a.languageId, "chunks"));
      c.autoChecked++;
      if (a.autoVerdict === "correct") c.autoCorrect++;
    }
  }
  // Word-card training and boss answers are vocabulary practice; the grammar workshop builds sentences, like chunks.
  for (const a of cardAttempts) {
    if (a.date !== date) continue;
    const c = get(evidenceKey(a.languageId, a.activityType === "grammar_workshop" ? "chunks" : "vocabulary"));
    c.attempts++;
    if (a.isCorrect && !a.answerRevealed) c.correct++;
  }
  return out;
}

export function timedMinutes(sessions: StudySession[], languageId: string, method: LearningMethod, date: string): number {
  const total = sessions
    .filter((s) => s.source === "timer" && s.date === date && s.languageId === languageId && s.method === method)
    .reduce((sum, s) => sum + s.durationMinutes, 0);
  return Math.round(total * 10) / 10;
}

export function taskEvidence(task: DailyTask, sessions: StudySession[], counts: Map<string, EvidenceCount>): TaskEvidence {
  const requirement = requirementFor(task);
  const activeMinutes = timedMinutes(sessions, task.languageId, task.method, task.date);
  const { attempts, correct, autoChecked, autoCorrect } = counts.get(evidenceKey(task.languageId, task.method)) ?? {
    attempts: 0,
    correct: 0,
    autoChecked: 0,
    autoCorrect: 0,
  };
  const met = requirement.verifiable && activeMinutes >= requirement.minutes && attempts >= requirement.attempts;
  const state: TaskEvidenceState =
    task.status === "skipped"
      ? "skipped"
      : met
        ? "verified"
        : task.status === "done"
          ? "self_reported"
          : activeMinutes > 0 || attempts > 0
            ? "in_progress"
            : "planned";
  return { state, requirement, activeMinutes, attempts, correct, autoChecked, autoCorrect };
}

/** True for sessions the learner typed in or ticked, as opposed to timed practice. */
export const isSelfReported = (s: StudySession) => s.source !== "timer";

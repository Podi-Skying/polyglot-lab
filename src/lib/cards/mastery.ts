import type { CardAttempt, CardSkill, MasteryStage, ReviewLog } from "@/types";
import { MASTERY_STAGES } from "@/types";

/**
 * Card mastery from evidence (docs/CARD_BOSS_SYSTEM.md §5–6). Nothing here is
 * stored: stages come from counts that only ever grow, so a wrong answer can
 * lower a skill score or bring a review forward, but never takes away a stage
 * that was already proven.
 */

export interface CardMastery {
  stage: MasteryStage;
  /** 0–100 per ability, from observed answers only. */
  scores: Record<CardSkill | "retention", number>;
  successfulRecallCount: number;
  successfulDelayedRecallCount: number;
  /** Distinct sentences used correctly in application questions. */
  applicationContexts: number;
  attempts: number;
  /** The most recent answer about this card was wrong. */
  shaky: boolean;
  lastPractisedAt?: string;
}

/** Correct with no hint and no peeking: the only kind that counts towards a stage. */
export const isClean = (a: CardAttempt) => a.isCorrect && !a.hintUsed && !a.answerRevealed;

export const stageIndex = (s: MasteryStage) => MASTERY_STAGES.indexOf(s);
export const atLeast = (s: MasteryStage, min: MasteryStage) => stageIndex(s) >= stageIndex(min);

/** Ratio of clean answers, damped until there are three of them, so one lucky answer isn't 100. */
function score(list: CardAttempt[]): number {
  if (list.length === 0) return 0;
  const recent = list.slice(-6);
  const ratio = recent.filter(isClean).length / recent.length;
  const confidence = Math.min(1, list.filter(isClean).length / 3);
  return Math.round(100 * ratio * confidence);
}

/** Days (sorted) with at least one clean recall. */
function recallDays(attempts: CardAttempt[], logs: ReviewLog[]): string[] {
  const days = new Set<string>();
  for (const a of attempts) if (a.skill === "recall" && isClean(a)) days.add(a.date);
  for (const l of logs) if (l.grade !== "again") days.add(l.date);
  return [...days].sort();
}

/**
 * A delayed recall is a clean recall on a later day than an earlier clean
 * recall, or a flashcard remembered after an interval of at least a day.
 */
function delayedRecalls(attempts: CardAttempt[], logs: ReviewLog[]): number {
  const days = recallDays(attempts, logs);
  const fromDays = Math.max(0, days.length - 1);
  const fromLogs = logs.filter((l) => l.grade !== "again" && l.prevIntervalDays >= 1).length;
  return Math.max(fromDays, fromLogs);
}

export function masteryFor(attempts: CardAttempt[], logs: ReviewLog[] = []): CardMastery {
  const sorted = [...attempts].sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt));
  const by = (skill: CardSkill) => sorted.filter((a) => a.skill === skill);
  const clean = (skill: CardSkill) => by(skill).filter(isClean);

  const recognised = clean("recognition").length + clean("listening").length > 0;
  const recalls = clean("recall").length + logs.filter((l) => l.grade !== "again").length;
  const applicationContexts = new Set(clean("application").map((a) => a.questionId ?? a.id)).size;
  const delayed = delayedRecalls(sorted, logs);

  let stage: MasteryStage = "encountered";
  if (recognised || recalls > 0) stage = "learned";
  if (recalls > 0) stage = "trained";
  if (recalls > 0 && applicationContexts > 0) stage = "skilled";
  if (stage === "skilled" && delayed >= 1 && applicationContexts >= 2) stage = "mastered";

  const recallAttempts = by("recall");
  const recallScore = score(recallAttempts);
  const last = sorted.at(-1);
  return {
    stage,
    scores: {
      recognition: score(by("recognition")),
      recall: logs.length && !recallAttempts.length ? Math.min(100, recalls * 25) : recallScore,
      listening: score(by("listening")),
      application: score(by("application")),
      retention: Math.min(100, delayed * 34),
    },
    successfulRecallCount: recalls,
    successfulDelayedRecallCount: delayed,
    applicationContexts,
    attempts: sorted.length,
    shaky: !!last && !last.isCorrect,
    lastPractisedAt: last?.attemptedAt,
  };
}

/** Group attempts and vocabulary review logs by card, then compute each card's mastery. */
export function masteryMap(cardIds: string[], attempts: CardAttempt[], logs: ReviewLog[]): Map<string, CardMastery> {
  const att = new Map<string, CardAttempt[]>();
  for (const a of attempts) (att.get(a.cardId) ?? att.set(a.cardId, []).get(a.cardId)!).push(a);
  const lg = new Map<string, ReviewLog[]>();
  for (const l of logs) if (l.itemType === "vocabulary") (lg.get(l.itemId) ?? lg.set(l.itemId, []).get(l.itemId)!).push(l);
  return new Map(cardIds.map((id) => [id, masteryFor(att.get(id) ?? [], lg.get(id) ?? [])]));
}

/** What a card needs next to move up a stage. */
export function nextSkillFor(m: CardMastery): CardSkill {
  switch (m.stage) {
    case "encountered":
      return "recognition";
    case "learned":
      return "recall";
    case "trained":
      return "application";
    default:
      // Skilled/mastered: keep recall alive across days. A second context comes from a boss battle.
      return "recall";
  }
}

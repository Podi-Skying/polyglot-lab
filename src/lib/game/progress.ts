import type { BattleRun, CardAttempt, LearningActivity, ReviewLog, StudySession } from "@/types";
import { addDays } from "@/lib/dates";

/**
 * Light RPG layer (docs/GAMIFICATION.md). Everything is derived from rows
 * that already exist — timed sessions, review logs and activities — so EXP
 * cannot be earned by ticking a box or leaving the page open, and nothing new
 * is stored (backups and old data just work).
 */

export const EXP_RULES = {
  /** Any graded answer: showing up and trying counts. */
  answer: 2,
  /** The learner remembered it (grade other than "again"). */
  remembered: 3,
  /** Remembered after at least a day: real retention, the thing that matters most. */
  delayed: 5,
  /** A typed recall that the automatic check found correct. */
  autoCorrect: 3,
  /** A written application sentence. */
  apply: 5,
  /** Per actively timed minute (idle time never counts). */
  perActiveMinute: 1,
} as const;

/** Card game EXP (docs/CARD_BOSS_SYSTEM.md §10). Battle rewards live in the boss config. */
export const CARD_EXP = {
  /** First clean answer ever about a card. */
  firstLearned: 5,
  /** Clean recall (no hint, no peeking). */
  recall: 3,
  /** Clean recall on a later day than a previous one. */
  delayedRecall: 5,
  /** Clean answer in a sentence or situation. */
  application: 5,
  /** Clean recognition or listening answer. */
  recognition: 1,
  /** Right only after a hint or the answer was shown. */
  assisted: 1,
} as const;

export interface ExpBreakdown {
  total: number;
  answers: number;
  remembered: number;
  delayed: number;
  autoCorrect: number;
  apply: number;
  minutes: number;
  cards: number;
  battles: number;
}

const empty = (): ExpBreakdown => ({
  cards: 0,
  battles: 0,
  total: 0,
  answers: 0,
  remembered: 0,
  delayed: 0,
  autoCorrect: 0,
  apply: 0,
  minutes: 0,
});

export const isDelayedSuccess = (log: ReviewLog) => log.grade !== "again" && log.prevIntervalDays >= 1;

function activeMinutes(s: StudySession): number {
  if (s.source !== "timer") return 0;
  const m = s.activeSeconds !== undefined ? s.activeSeconds / 60 : s.durationMinutes;
  return Math.floor(m);
}

export interface ExpInput {
  sessions: StudySession[];
  reviewLogs: ReviewLog[];
  activities: LearningActivity[];
  cardAttempts?: CardAttempt[];
  battleRuns?: BattleRun[];
}

export interface ExpFilter {
  languageId?: string;
  date?: string;
}

/** EXP earned, optionally only for one language and/or one day. */
/**
 * EXP for each card attempt, in order. One award per card, skill and day, so
 * answering the same card again and again in one sitting can't farm EXP.
 */
export function cardAttemptExp(attempts: CardAttempt[]): Map<string, number> {
  const out = new Map<string, number>();
  const awarded = new Set<string>();
  const learned = new Set<string>();
  const recallDay = new Map<string, string>();
  for (const a of [...attempts].sort((x, y) => x.attemptedAt.localeCompare(y.attemptedAt))) {
    const key = `${a.cardId}|${a.skill}|${a.date}`;
    if (!a.isCorrect || awarded.has(key)) continue;
    awarded.add(key);
    const clean = !a.hintUsed && !a.answerRevealed;
    let exp = 0;
    if (!clean) exp = CARD_EXP.assisted;
    else {
      if (!learned.has(a.cardId)) {
        learned.add(a.cardId);
        exp += CARD_EXP.firstLearned;
      }
      if (a.skill === "recall") {
        const prev = recallDay.get(a.cardId);
        exp += prev && prev < a.date ? CARD_EXP.delayedRecall : CARD_EXP.recall;
        recallDay.set(a.cardId, a.date);
      } else if (a.skill === "application") exp += CARD_EXP.application;
      else exp += CARD_EXP.recognition;
    }
    out.set(a.id, exp);
  }
  return out;
}

export function computeExp({ sessions, reviewLogs, activities, cardAttempts = [], battleRuns = [] }: ExpInput, filter: ExpFilter = {}): ExpBreakdown {
  const keep = (r: { languageId: string; date: string }) =>
    (!filter.languageId || r.languageId === filter.languageId) && (!filter.date || r.date === filter.date);
  const b = empty();
  for (const log of reviewLogs) {
    if (!keep(log)) continue;
    b.answers += EXP_RULES.answer;
    if (log.grade !== "again") b.remembered += EXP_RULES.remembered;
    if (isDelayedSuccess(log)) b.delayed += EXP_RULES.delayed;
  }
  for (const a of activities) {
    if (!keep(a)) continue;
    if (a.activityType === "retrieve" && a.autoVerdict === "correct") b.autoCorrect += EXP_RULES.autoCorrect;
    if (a.activityType === "apply" && a.text?.trim()) b.apply += EXP_RULES.apply;
  }
  for (const s of sessions) {
    if (!keep(s)) continue;
    b.minutes += activeMinutes(s) * EXP_RULES.perActiveMinute;
  }
  const perAttempt = cardAttemptExp(cardAttempts);
  for (const a of cardAttempts) if (keep(a)) b.cards += perAttempt.get(a.id) ?? 0;
  for (const r of battleRuns) if (keep(r) && (r.status === "victory" || r.status === "defeat")) b.battles += r.earnedExp;
  b.total = b.answers + b.remembered + b.delayed + b.autoCorrect + b.apply + b.minutes + b.cards + b.battles;
  return b;
}

/** EXP needed to go from `level` to `level + 1`. Gentle early levels so the first one comes on day one. */
export const expToNext = (level: number) => 100 + 50 * (level - 1);

export interface LevelInfo {
  level: number;
  /** EXP inside the current level. */
  into: number;
  /** EXP the current level needs in total. */
  need: number;
  total: number;
}

export function levelFor(total: number): LevelInfo {
  let level = 1;
  let rest = Math.max(0, Math.floor(total));
  while (rest >= expToNext(level)) {
    rest -= expToNext(level);
    level++;
  }
  return {
    level,
    into: rest,
    need: expToNext(level),
    total: Math.floor(total),
  };
}

export const RANKS = ["novice", "explorer", "adventurer", "traveller", "master"] as const;
export type Rank = (typeof RANKS)[number];

export function rankFor(level: number): Rank {
  if (level >= 15) return "master";
  if (level >= 10) return "traveller";
  if (level >= 6) return "adventurer";
  if (level >= 3) return "explorer";
  return "novice";
}

/** Days with real practice: a timed session, an answer, or an application sentence. */
export function activeDays({ sessions, reviewLogs, activities, cardAttempts = [] }: ExpInput): Set<string> {
  const days = new Set<string>();
  for (const s of sessions) if (s.source === "timer" && (s.activeSeconds ?? s.durationMinutes * 60) >= 60) days.add(s.date);
  for (const l of reviewLogs) days.add(l.date);
  for (const a of activities) if ((a.activityType === "apply" && a.text?.trim()) || a.activityType === "retrieve") days.add(a.date);
  for (const a of cardAttempts) days.add(a.date);
  return days;
}

export type StreakState =
  /** Already practised today. */
  | "active"
  /** Practised yesterday; today keeps the streak going. */
  | "waiting"
  /** Missed exactly one day: a five-minute comeback today joins the streak back up. */
  | "recover"
  /** Away longer: start fresh, nothing is lost but the count. */
  | "new";

export interface Streak {
  days: number;
  state: StreakState;
  totalDays: number;
}

/**
 * A streak that bends instead of breaking (spec: don't reset on one miss).
 * One missed day between practice days is forgiven, so a single bad day never
 * wipes the count; only the practice days themselves are counted.
 */
export function streakFor(days: Set<string>, today: string): Streak {
  const totalDays = [...days].filter((d) => d <= today).length;
  let last: string | null = null;
  for (let i = 0; i <= 2; i++) {
    const d = addDays(today, -i);
    if (days.has(d)) {
      last = d;
      break;
    }
  }
  if (!last) return { days: 0, state: "new", totalDays };
  const state: StreakState = last === today ? "active" : last === addDays(today, -1) ? "waiting" : "recover";
  let count = 0;
  let cursor = last;
  while (days.has(cursor)) {
    count++;
    const prev = addDays(cursor, -1);
    if (days.has(prev)) cursor = prev;
    else if (days.has(addDays(cursor, -2))) cursor = addDays(cursor, -2);
    else break;
  }
  return { days: count, state, totalDays };
}

export interface PlayerProgress {
  exp: ExpBreakdown;
  level: LevelInfo;
  rank: Rank;
  today: ExpBreakdown;
  skills: { languageId: string; exp: number; level: LevelInfo }[];
  streak: Streak;
  delayedTotal: number;
}

export function playerProgress(input: ExpInput, languageIds: string[], today: string): PlayerProgress {
  const exp = computeExp(input);
  const level = levelFor(exp.total);
  return {
    exp,
    level,
    rank: rankFor(level.level),
    today: computeExp(input, { date: today }),
    skills: languageIds.map((languageId) => {
      const e = computeExp(input, { languageId }).total;
      return { languageId, exp: e, level: levelFor(e) };
    }),
    streak: streakFor(activeDays(input), today),
    delayedTotal: input.reviewLogs.filter(isDelayedSuccess).length + delayedCardRecalls(input.cardAttempts ?? []),
  };
}

/** Clean card recalls made on a later day than an earlier clean recall of the same card. */
export function delayedCardRecalls(attempts: CardAttempt[]): number {
  const first = new Map<string, string>();
  let n = 0;
  for (const a of [...attempts].sort((x, y) => x.attemptedAt.localeCompare(y.attemptedAt))) {
    if (a.skill !== "recall" || !a.isCorrect || a.hintUsed || a.answerRevealed) continue;
    const prev = first.get(a.cardId);
    if (prev && prev < a.date) n++;
    if (!prev) first.set(a.cardId, a.date);
  }
  return n;
}

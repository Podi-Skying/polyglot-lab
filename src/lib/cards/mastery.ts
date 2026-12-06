import type { CardAttempt, CardSkill, LegacyLeitner, MasteryLevel, ReviewLog } from "@/types";
import { addDays } from "@/lib/dates";

/**
 * Card mastery as a Leitner box (Kai's system, docs/CARD_BOSS_SYSTEM.md §5):
 * Level 1–7, each level doubling the review interval (1, 2, 4 … 64 days).
 *
 * Nothing is stored. The level is replayed from the answers on record, so it
 * can always be traced back to real answers:
 * - a clean answer (correct, no hint, no peeking) moves a card up one level,
 *   but only once it is due. Answering again early, or many times in a day,
 *   doesn't climb;
 * - Level 5 needs a word used correctly in one sentence or collocation, and
 *   Level 6 in two different ones, so time alone never reaches the top;
 * - only typed answers (recall, spelling, sentences) and reviews move a card up. Picking from options
 *   (recognition, listening) is a first check: a miss still counts, a hit doesn't promote;
 * - a wrong answer drops the card one level (never below 1) and brings it back the next day. Correct
 *   then, it returns to the level it had before the miss and that level's interval; wrong again, it
 *   drops one more;
 * - a fix-up answer (asked again in the same round after a miss) never moves the level either way;
 * - an imported card keeps its old level as history only. Its first answer
 *   places it: correct → Level 4, wrong → Level 1.
 */

/** Review interval in days for each level. */
export const LEITNER_DAYS: Record<MasteryLevel, number> = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16, 6: 32, 7: 64 };
/** Where an imported card lands when its first answer after the import is correct. */
export const PLACEMENT_LEVEL: MasteryLevel = 4;
/** Sentence/collocation contexts needed to enter a level. */
const CONTEXTS_FOR: Partial<Record<MasteryLevel, number>> = { 5: 1, 6: 2 };

export interface CardMastery {
  level: MasteryLevel;
  /** Date (YYYY-MM-DD) the card is next due. */
  nextDue: string;
  /** Imported and not yet re-tested. */
  needsPlacement: boolean;
  legacyLevel?: number;
  /** 0–100 per ability, from observed answers only. */
  scores: Record<CardSkill | "retention", number>;
  successfulRecallCount: number;
  successfulDelayedRecallCount: number;
  /** Distinct sentences or collocations used correctly. */
  applicationContexts: number;
  attempts: number;
  /** The most recent answer about this card was wrong. */
  shaky: boolean;
  lastPractisedAt?: string;
}

export interface CardMeta {
  /** Date the card entered the collection (its first interval runs from here). */
  start?: string;
  legacy?: LegacyLeitner;
}

/** Correct with no hint and no peeking: the only kind that counts. */
export const isClean = (a: CardAttempt) => a.isCorrect && !a.hintUsed && !a.answerRevealed;
const clamp = (n: number) => Math.max(1, Math.min(7, n)) as MasteryLevel;

/** Ratio of clean answers, damped until there are three of them, so one lucky answer isn't 100. */
function score(list: CardAttempt[]): number {
  if (list.length === 0) return 0;
  const recent = list.slice(-6);
  const ratio = recent.filter(isClean).length / recent.length;
  const confidence = Math.min(1, list.filter(isClean).length / 3);
  return Math.round(100 * ratio * confidence);
}

interface Evidence {
  at: string;
  date: string;
  /** clean = counts; wrong = a miss; assisted = correct with help (neither). */
  kind: "clean" | "wrong" | "assisted";
  context?: string;
  /** Picked from options: can't promote. */
  choice?: boolean;
  /** A self-rated review ("I remembered it"): never moves a card up or places it; only "again" counts, as a miss. */
  self?: boolean;
  /** Answered in a fix-up pass: right counts as help (no promotion), wrong costs no level. */
  fix?: boolean;
}

function evidenceOf(attempts: CardAttempt[], logs: ReviewLog[]): Evidence[] {
  const list: Evidence[] = attempts.map((a) => ({
    at: a.attemptedAt,
    date: a.date,
    kind: a.fixUp ? (a.isCorrect ? "assisted" : "wrong") : isClean(a) ? "clean" : a.isCorrect ? "assisted" : "wrong",
    fix: a.fixUp,
    context: a.skill === "application" && isClean(a) ? (a.questionId ?? a.id) : undefined,
    choice: a.skill === "recognition" || a.skill === "listening",
  }));
  for (const l of logs) list.push({ at: l.reviewedAt || `${l.date}T12:00:00.000Z`, date: l.date, kind: l.grade === "again" ? "wrong" : "clean", self: true });
  return list.sort((a, b) => a.at.localeCompare(b.at));
}

export function masteryFor(attempts: CardAttempt[], logs: ReviewLog[] = [], meta: CardMeta = {}): CardMastery {
  const sorted = [...attempts].sort((a, b) => a.attemptedAt.localeCompare(b.attemptedAt));
  const events = evidenceOf(sorted, logs);
  const importedAt = meta.legacy?.importedAt;
  // Only answers after the import place an imported card.
  const live = importedAt ? events.filter((e) => e.at >= importedAt) : events;

  let level: MasteryLevel = 1;
  const first = live[0]?.date;
  let since = meta.start && (!first || meta.start <= first) ? meta.start : (first ?? meta.start ?? "");
  let needsPlacement = !!meta.legacy;
  const contexts = new Set<string>();
  let delayed = 0;
  let lastCleanDate: string | undefined;
  /** After a miss: the level a correct answer the next day restores. */
  let restore: MasteryLevel | undefined;

  for (const e of live) {
    if (e.kind === "assisted" || e.fix) continue;
    // Only a passed test moves a card up: a self-rated "remembered" changes nothing.
    if (e.self && e.kind === "clean") continue;
    if (needsPlacement) {
      needsPlacement = false;
      level = clamp(e.kind === "clean" ? Math.min(PLACEMENT_LEVEL, meta.legacy!.level) : 1);
      since = e.date;
      if (e.context) contexts.add(e.context);
      if (e.kind === "clean") lastCleanDate = e.date;
      continue;
    }
    if (e.kind === "wrong") {
      restore = level;
      level = clamp(level - 1);
      since = e.date;
      continue;
    }
    if (e.choice) continue;
    if (e.context) contexts.add(e.context);
    if (lastCleanDate && e.date > lastCleanDate) delayed++;
    lastCleanDate = e.date;
    if (restore !== undefined) {
      // The make-up review: from the next day, a correct answer gives the old level back.
      if (e.date < addDays(since, 1)) continue;
      level = restore;
      restore = undefined;
      since = e.date;
      continue;
    }
    const due = !since || e.date >= addDays(since, LEITNER_DAYS[level]);
    if (!due) continue;
    const next = clamp(level + 1);
    if (next > level && contexts.size >= (CONTEXTS_FOR[next] ?? 0)) level = next;
    // Passed on time: the interval restarts either way.
    since = e.date;
  }

  const by = (skill: CardSkill) => sorted.filter((a) => a.skill === skill);
  const recallAttempts = by("recall");
  const recalls = recallAttempts.filter(isClean).length;
  const last = events.at(-1);
  return {
    level,
    nextDue: needsPlacement || !since ? "0000-00-00" : addDays(since, restore !== undefined ? 1 : LEITNER_DAYS[level]),
    needsPlacement,
    legacyLevel: meta.legacy?.level,
    scores: {
      recognition: score(by("recognition")),
      recall: score(recallAttempts),
      listening: score(by("listening")),
      application: score(by("application")),
      retention: Math.min(100, delayed * 34),
    },
    successfulRecallCount: recalls,
    successfulDelayedRecallCount: delayed,
    applicationContexts: contexts.size,
    attempts: sorted.length,
    shaky: !!last && last.kind === "wrong",
    lastPractisedAt: sorted.at(-1)?.attemptedAt,
  };
}

/** Group attempts and vocabulary review logs by card, then compute each card's mastery. */
export function masteryMap(cards: (string | { id: string; createdAt?: string; legacy?: LegacyLeitner })[], attempts: CardAttempt[], logs: ReviewLog[]): Map<string, CardMastery> {
  const att = new Map<string, CardAttempt[]>();
  for (const a of attempts) (att.get(a.cardId) ?? att.set(a.cardId, []).get(a.cardId)!).push(a);
  const lg = new Map<string, ReviewLog[]>();
  for (const l of logs) if (l.itemType === "vocabulary") (lg.get(l.itemId) ?? lg.set(l.itemId, []).get(l.itemId)!).push(l);
  return new Map(
    cards.map((c) => {
      const id = typeof c === "string" ? c : c.id;
      const meta: CardMeta = typeof c === "string" ? {} : { start: c.createdAt?.slice(0, 10), legacy: c.legacy };
      return [id, masteryFor(att.get(id) ?? [], lg.get(id) ?? [], meta)];
    }),
  );
}

/** Due for review today (or overdue). An imported card waiting for its placement is always due. */
export const isDueCard = (m: CardMastery | undefined, today: string) => !!m && m.nextDue <= today;

/** What a card needs next to move up a level. */
export function nextSkillFor(m: CardMastery): CardSkill {
  if (m.needsPlacement) return "recall";
  if (m.level === 1 && m.attempts === 0) return "recognition";
  // Levels 5 and 6 need sentences; practise them from Level 4 on.
  if (m.level >= 4 && m.level <= 5 && m.applicationContexts < (CONTEXTS_FOR[(m.level + 1) as MasteryLevel] ?? 0)) return "application";
  return "recall";
}

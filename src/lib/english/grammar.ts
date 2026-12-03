import type { CardAttempt, CardSkill, CardActivity } from "@/types";
import { isClean, isDueCard, masteryFor, type CardMastery } from "@/lib/cards/mastery";
import { EG_CHAPTERS, EG_POINTS, EG_ROUND, isEnglishGrammarId, type EgChapter, type EgChapterId, type EgItem, type EgPoint } from "@/data/englishGrammar";

/**
 * Progress in the Grammar Hall, derived from the shared attempts table like every other card: nothing
 * extra is stored. English grammar answers carry card ids starting with "eg:" and question ids "eh:<item>".
 * Same Leitner rules as word cards: a choice is a first check and never moves a card up; a typed gap
 * (application) or a typed correction (recall) does, once the card is due; a miss drops it one level.
 */

export const itemQuestionId = (item: EgItem) => `eh:${item.id}`;

export const EG_SKILL: Record<EgItem["kind"], CardSkill> = { choose: "recognition", type: "application", fix: "recall" };
export const EG_ACTIVITY: Record<EgItem["kind"], CardActivity> = { choose: "recognition", type: "sentence_application", fix: "recall" };

export function egMastery(attempts: CardAttempt[]): Map<string, CardMastery> {
  const by = new Map<string, CardAttempt[]>();
  for (const a of attempts) if (isEnglishGrammarId(a.cardId)) (by.get(a.cardId) ?? by.set(a.cardId, []).get(a.cardId)!).push(a);
  return new Map(EG_POINTS.map((p) => [p.id, masteryFor(by.get(p.id) ?? [])]));
}

/** Points answered at least once and due today. */
export function dueEnglishGrammar(attempts: CardAttempt[], today: string): string[] {
  const m = egMastery(attempts);
  return EG_POINTS.filter((p) => (m.get(p.id)?.attempts ?? 0) > 0 && isDueCard(m.get(p.id), today)).map((p) => p.id);
}

/** Points with at least one clean answer. */
export function egLearned(attempts: CardAttempt[]): Set<string> {
  return new Set(attempts.filter((a) => isEnglishGrammarId(a.cardId) && isClean(a)).map((a) => a.cardId));
}

/** Normalise a typed answer: case, spaces, curly quotes, final punctuation. */
export function normalizeEn(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[\s.,;:!?"]+|[\s.,;:!?"]+$/g, "")
    // "I'll answer" and "'ll answer" for "will answer": a leading subject the learner typed is allowed.
    .replace(/^(i|you|we|they|he|she|it)(?=')/, "");
}

export function checkEgItem(item: EgItem, value: string): boolean {
  const n = normalizeEn(value);
  if (!n) return false;
  return [item.answer, ...(item.accepted ?? [])].map(normalizeEn).includes(n);
}

/**
 * The item a point is asked with: a new point starts with its choice; after that the typed items take
 * turns (gap first, then the correction), preferring one not yet answered cleanly. `n` rotates.
 */
export function itemFor(point: EgPoint, m: CardMastery | undefined, attempts: CardAttempt[], n = 0): EgItem {
  const choose = point.items.find((i) => i.kind === "choose")!;
  if (!m || m.attempts === 0) return choose;
  const typed = point.items.filter((i) => i.kind !== "choose");
  const cleanQs = new Set(attempts.filter((a) => a.cardId === point.id && isClean(a)).map((a) => a.questionId));
  const fresh = typed.filter((i) => !cleanQs.has(itemQuestionId(i)));
  const pool = fresh.length > 0 ? fresh : typed;
  return pool[(m.attempts + n) % pool.length];
}

export interface EgRoundItem {
  point: EgPoint;
  item: EgItem;
}

function build(points: EgPoint[], attempts: CardAttempt[], size: number): EgRoundItem[] {
  const m = egMastery(attempts);
  return points.slice(0, size).map((p, i) => ({ point: p, item: itemFor(p, m.get(p.id), attempts, i) }));
}

/**
 * A chapter round: its points that are due first, then new ones, then the weakest; each point once, and
 * if the chapter is short, a second item of the weakest points fills it up to EG_ROUND.
 */
export function chapterRound(chapter: EgChapterId, attempts: CardAttempt[], today: string, size = EG_ROUND): EgRoundItem[] {
  const m = egMastery(attempts);
  const pts = EG_POINTS.filter((p) => p.chapter === chapter);
  const due = pts.filter((p) => (m.get(p.id)?.attempts ?? 0) > 0 && isDueCard(m.get(p.id), today));
  const fresh = pts.filter((p) => !m.get(p.id)?.attempts);
  const rest = pts.filter((p) => !due.includes(p) && !fresh.includes(p)).sort((a, b) => (m.get(a.id)?.level ?? 1) - (m.get(b.id)?.level ?? 1));
  const order = [...due, ...fresh, ...rest];
  const round = build(order, attempts, size);
  // Fill a short chapter with the other typed items of the same points, never repeating an item.
  for (const p of order) {
    if (round.length >= size) break;
    for (const it of p.items.filter((i) => i.kind !== "choose")) {
      if (round.length >= size) break;
      if (!round.some((r) => r.item.id === it.id) && (m.get(p.id)?.attempts ?? 0) > 0) round.push({ point: p, item: it });
    }
  }
  return round;
}

/** The review round: every due point once, oldest-due first, up to EG_ROUND. */
export function reviewRound(attempts: CardAttempt[], today: string, size = EG_ROUND): EgRoundItem[] {
  const m = egMastery(attempts);
  const due = dueEnglishGrammar(attempts, today)
    .map((id) => EG_POINTS.find((p) => p.id === id)!)
    .sort((a, b) => (m.get(a.id)!.nextDue < m.get(b.id)!.nextDue ? -1 : 1));
  return build(due, attempts, size);
}

export interface EgChapterState {
  chapter: EgChapter;
  /** Points with a clean answer / points in the chapter. */
  done: number;
  total: number;
  points: { point: EgPoint; mastery: CardMastery }[];
}

export function egChapterStates(attempts: CardAttempt[]): EgChapterState[] {
  const m = egMastery(attempts);
  const learned = egLearned(attempts);
  return EG_CHAPTERS.map((chapter) => {
    const pts = EG_POINTS.filter((p) => p.chapter === chapter.id);
    return { chapter, done: pts.filter((p) => learned.has(p.id)).length, total: pts.length, points: pts.map((point) => ({ point, mastery: m.get(point.id)! })) };
  });
}

/** The chapter to suggest: the first one with a point never answered cleanly. */
export function nextChapter(attempts: CardAttempt[]): EgChapterId {
  return egChapterStates(attempts).find((c) => c.done < c.total)?.chapter.id ?? "time";
}

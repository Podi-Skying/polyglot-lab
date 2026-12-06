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

/** How one point did in a finished round: what was missed, and where it stands now. */
export interface EgPointReport {
  point: EgPoint;
  /** Clean answers / answers this round. */
  clean: number;
  total: number;
  /** Items answered wrong, revealed or with the rule shown this round (each once), to look at again. */
  missed: EgItem[];
  before: number;
  after: number;
  /** Next date a clean answer can raise the level. */
  nextDue: string;
  /** The fix-up pass for this point, if it had one: answered right ("fixed") or not ("again"). */
  fix?: "fixed" | "again";
}

/**
 * The round's report, per point in round order: built from the answers saved since the round started,
 * so it shows exactly what happened. `before` is each point's level when the round started.
 */
export function roundReport(items: EgRoundItem[], attempts: CardAttempt[], startedAt: string, before: Map<string, number>): EgPointReport[] {
  const m = egMastery(attempts);
  const mine = attempts.filter((a) => isEnglishGrammarId(a.cardId) && a.attemptedAt >= startedAt);
  const seen = new Set<string>();
  const out: EgPointReport[] = [];
  for (const { point } of items) {
    if (seen.has(point.id)) continue;
    seen.add(point.id);
    const all = mine.filter((a) => a.cardId === point.id);
    const rows = all.filter((a) => !a.fixUp);
    const fixes = all.filter((a) => a.fixUp);
    const missedIds = new Set(rows.filter((a) => !isClean(a)).map((a) => a.questionId));
    const now = m.get(point.id)!;
    out.push({
      point,
      clean: rows.filter(isClean).length,
      total: rows.length,
      missed: point.items.filter((i) => missedIds.has(itemQuestionId(i))),
      before: before.get(point.id) ?? 1,
      after: now.level,
      nextDue: now.nextDue,
      ...(fixes.length ? { fix: fixes.some(isClean) ? ("fixed" as const) : ("again" as const) } : {}),
    });
  }
  return out;
}

/**
 * The fix-up pass (docs/PRACTICE_FLOW.md §4): each point missed in the round once more, asked with a
 * typed item the round didn't use if there is one, else the same item again.
 */
export function fixUpItems(round: EgRoundItem[], missed: string[]): EgRoundItem[] {
  const used = new Set(round.map((r) => r.item.id));
  return [...new Set(missed)].flatMap((id) => {
    const r = round.find((x) => x.point.id === id);
    if (!r) return [];
    const typed = r.point.items.filter((i) => i.kind !== "choose");
    const item = typed.find((i) => !used.has(i.id)) ?? typed.find((i) => i.id !== r.item.id) ?? r.item;
    return [{ point: r.point, item }];
  });
}

/** The chapter after `chapter` that still has a point never answered cleanly, if any. */
export function nextOpenChapter(attempts: CardAttempt[], chapter: EgChapterId): EgChapterId | null {
  const states = egChapterStates(attempts);
  const i = states.findIndex((c) => c.chapter.id === chapter);
  const after = [...states.slice(i + 1), ...states.slice(0, i)];
  return after.find((c) => c.done < c.total)?.chapter.id ?? null;
}

import type { CardAttempt } from "@/types";
import { masteryFor, isClean, type CardMastery } from "@/lib/cards/mastery";
import {
  CHAPTERS,
  FORGE_ROUND,
  FORGE_VERBS,
  GRAMMAR_POINTS,
  MISSION_ROUND,
  MISSIONS,
  formPointId,
  gid,
  isGrammarCardId,
  verbById,
  type ChapterDef,
  type MissionDef,
} from "@/data/japanese";
import { canonical, checkSentence } from "./sentence";
import { FORGE_FORMS, type ForgeForm } from "./verbs";

/**
 * Progress in the Word Workshop, derived from the shared attempts table like
 * word cards: nothing extra is stored. Grammar answers carry card ids that
 * start with "jg:" and question ids that start with "jm:" (sentence tasks) or
 * "jf:" (forge).
 */

export const missionQuestionId = (m: MissionDef) => `jm:${m.id}`;
export const forgeQuestionId = (verb: string, form: ForgeForm | "class") => `jf:${verb}:${form}`;

/** The grammar cards a task exercises (its model answer's evidence). */
export function missionPoints(m: MissionDef): string[] {
  return [...checkSentence(canonical(m), m).points.keys()];
}

export function grammarMastery(attempts: CardAttempt[]): Map<string, CardMastery> {
  const by = new Map<string, CardAttempt[]>();
  for (const a of attempts) if (isGrammarCardId(a.cardId)) (by.get(a.cardId) ?? by.set(a.cardId, []).get(a.cardId)!).push(a);
  return new Map(GRAMMAR_POINTS.map((p) => [p.id, masteryFor(by.get(p.id) ?? [])]));
}

/** Grammar cards with at least one clean answer. */
export function learnedCards(attempts: CardAttempt[]): Set<string> {
  return new Set(attempts.filter((a) => isGrammarCardId(a.cardId) && isClean(a)).map((a) => a.cardId));
}

/** A task is cleared once a check of it passed (first try or after fixing it). */
export function clearedMissions(attempts: CardAttempt[]): Set<string> {
  const out = new Set<string>();
  for (const a of attempts) {
    if (!a.questionId?.startsWith("jm:") || !a.answer) continue;
    if (a.answer.startsWith("pass|")) out.add(a.questionId.slice(3));
  }
  return out;
}

/** Forms whose card has at least one clean answer. */
function learnedForms(attempts: CardAttempt[]): Set<ForgeForm> {
  const out = new Set<ForgeForm>();
  for (const f of FORGE_FORMS) if (attempts.some((a) => a.cardId === formPointId(f) && isClean(a))) out.add(f);
  return out;
}

/** The forge chapter is cleared when the class card and the four polite forms have clean answers. */
function forgeCleared(attempts: CardAttempt[]): boolean {
  const forms = learnedForms(attempts);
  return attempts.some((a) => a.cardId === gid("v-class") && isClean(a)) && FORGE_FORMS.slice(0, 4).every((f) => forms.has(f));
}

export interface ChapterState {
  chapter: ChapterDef;
  unlocked: boolean;
  cleared: boolean;
  /** Grammar cards with a clean answer / grammar cards in the chapter (the cards listed under it). */
  done: number;
  total: number;
  /** Tasks passed / tasks (forge: none). */
  tasksDone: number;
  tasks: number;
  points: { id: string; mastery: CardMastery }[];
}

export function chapterStates(attempts: CardAttempt[]): ChapterState[] {
  const mastery = grammarMastery(attempts);
  const cleared = clearedMissions(attempts);
  const learned = learnedCards(attempts);
  let prevCleared = true;
  return CHAPTERS.map((chapter) => {
    const missions = MISSIONS.filter((m) => m.chapter === chapter.id);
    const isForge = chapter.id === "forge";
    const tasksDone = missions.filter((m) => cleared.has(m.id)).length;
    const isCleared = isForge ? forgeCleared(attempts) : tasksDone === missions.length;
    const cards = GRAMMAR_POINTS.filter((p) => p.chapter === chapter.id);
    const state: ChapterState = {
      chapter,
      unlocked: prevCleared,
      cleared: isCleared,
      done: cards.filter((p) => learned.has(p.id)).length,
      total: cards.length,
      tasksDone,
      tasks: missions.length,
      points: cards.map((p) => ({ id: p.id, mastery: mastery.get(p.id)! })),
    };
    prevCleared = prevCleared && isCleared;
    return state;
  });
}

/** Grammar cards due for review today: answered before and their Leitner interval is up. */
export function dueGrammar(attempts: CardAttempt[], today: string): string[] {
  const mastery = grammarMastery(attempts);
  return [...mastery].filter(([, m]) => m.attempts > 0 && m.nextDue <= today).map(([id]) => id);
}

/* ---------------------------------- rounds ---------------------------------- */

export type RoundItem = { type: "mission"; mission: MissionDef } | { type: "forge"; verb: string; form: ForgeForm };

/** Tasks of a chapter: the ones not cleared yet first, then the weakest. */
export function chapterRound(chapterId: ChapterDef["id"], attempts: CardAttempt[], today: string): RoundItem[] {
  if (chapterId === "forge") return forgeRound(attempts, today);
  const cleared = clearedMissions(attempts);
  const mastery = grammarMastery(attempts);
  const weakness = (m: MissionDef) => Math.min(...missionPoints(m).map((p) => mastery.get(p)?.level ?? 1));
  const list = MISSIONS.filter((m) => m.chapter === chapterId);
  const order = [...list.filter((m) => !cleared.has(m.id)), ...list.filter((m) => cleared.has(m.id)).sort((a, b) => weakness(a) - weakness(b))];
  return order.slice(0, MISSION_ROUND).map((mission) => ({ type: "mission", mission }));
}

/**
 * Forge round: forms unlock in order (polite first, then plain once the four
 * polite cards each have a clean answer). New forms first, then due, then weakest.
 */
export function forgeRound(attempts: CardAttempt[], today: string, only?: string[]): RoundItem[] {
  const mastery = grammarMastery(attempts);
  const forms = learnedForms(attempts);
  const open = FORGE_FORMS.filter((f, i) => i < 4 || FORGE_FORMS.slice(0, 4).every((p) => forms.has(p)));
  const wanted = only ? open.filter((f) => only.includes(formPointId(f))) : open;
  const rank = (f: ForgeForm) => {
    const m = mastery.get(formPointId(f));
    if (!forms.has(f)) return 0;
    if (m && m.nextDue <= today) return 1;
    return 2 + (m?.level ?? 1);
  };
  const sorted = [...(wanted.length ? wanted : open)].sort((a, b) => rank(a) - rank(b));
  // Each question pairs a form with a different verb, so the same verb isn't drilled twice in a row.
  const verbs = FORGE_VERBS.filter((id) => verbById(id));
  const seed = attempts.filter((a) => a.questionId?.startsWith("jf:")).length;
  const out: RoundItem[] = [];
  for (let i = 0; i < FORGE_ROUND; i++) out.push({ type: "forge", verb: verbs[(seed + i * 5) % verbs.length], form: sorted[i % sorted.length] });
  return out;
}

/** A review round for the grammar cards that are due: sentence tasks that use them, then forge questions. */
export function reviewRound(attempts: CardAttempt[], today: string): RoundItem[] {
  const due = new Set(dueGrammar(attempts, today));
  if (due.size === 0) return [];
  const cleared = clearedMissions(attempts);
  const missions = MISSIONS.filter((m) => cleared.has(m.id) && missionPoints(m).some((p) => due.has(p)));
  const covered = new Set<string>();
  const picked: RoundItem[] = [];
  for (const m of missions.sort((a, b) => missionPoints(b).filter((p) => due.has(p)).length - missionPoints(a).filter((p) => due.has(p)).length)) {
    const fresh = missionPoints(m).filter((p) => due.has(p) && !covered.has(p));
    if (!fresh.length) continue;
    fresh.forEach((p) => covered.add(p));
    picked.push({ type: "mission", mission: m });
    if (picked.length >= MISSION_ROUND) break;
  }
  const forgeDue = [...due].filter((p) => p.startsWith(gid("f-")) || p === gid("v-class"));
  if (forgeDue.length) picked.push(...forgeRound(attempts, today, forgeDue).slice(0, 3));
  return picked;
}

/** The one thing to do next in the workshop. */
export type WorkshopNext = { kind: "review"; due: number } | { kind: "chapter"; chapter: ChapterDef } | { kind: "done" };

export function workshopNext(attempts: CardAttempt[], today: string): WorkshopNext {
  const due = dueGrammar(attempts, today).length;
  if (due > 0 && reviewRound(attempts, today).length) return { kind: "review", due };
  const next = chapterStates(attempts).find((c) => c.unlocked && !c.cleared);
  return next ? { kind: "chapter", chapter: next.chapter } : { kind: "done" };
}

/** Review states the design asked for, mapped from the Leitner level. */
export function grammarStage(m: CardMastery | undefined, learned: boolean): "new" | "learning" | "basic" | "fluent" {
  if (!m || !learned) return "new";
  if (m.level >= 5) return "fluent";
  if (m.level >= 3) return "basic";
  return "learning";
}

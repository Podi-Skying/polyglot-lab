import type { CardAttempt, Vocabulary } from "@/types";
import { PLACEMENT_DAILY, SIN_GATE, SINS, type SinDef } from "@/data/realms";
import type { CardMastery } from "./mastery";

export interface SinState {
  sin: SinDef;
  cards: Vocabulary[];
  /** Imported cards still waiting for their re-test. */
  pending: number;
  due: number;
  /** Cards per level 1–7 (re-tested cards only). */
  levels: number[];
  /** Spec §6.2: collect 10, 5 at Level 3+. */
  gate: { collect: number; atLevel: number; open: boolean };
}

export function sinState(sin: SinDef, data: { vocabulary: Vocabulary[]; mastery: Map<string, CardMastery> }, dueIds: Set<string>): SinState {
  const cards = data.vocabulary.filter((v) => v.themeIds?.includes(sin.id));
  const ms = cards.map((c) => data.mastery.get(c.id));
  const placed = ms.filter((m): m is CardMastery => !!m && !m.needsPlacement);
  const levels = [1, 2, 3, 4, 5, 6, 7].map((l) => placed.filter((m) => m.level === l).length);
  const atLevel = placed.filter((m) => m.level >= SIN_GATE.level).length;
  return {
    sin,
    cards,
    pending: ms.filter((m) => m?.needsPlacement).length,
    due: cards.filter((c) => dueIds.has(c.id)).length,
    levels,
    gate: { collect: cards.length, atLevel, open: cards.length >= SIN_GATE.collect && atLevel >= SIN_GATE.atLevel },
  };
}

export const sinStates = (data: Parameters<typeof sinState>[1], dueIds: Set<string>) => SINS.map((s) => sinState(s, data, dueIds));

/** Imported cards re-tested today (their first answer after the import was today). */
export function placedToday(vocabulary: Vocabulary[], attempts: CardAttempt[], today: string): number {
  const legacy = new Map(vocabulary.filter((v) => v.legacy).map((v) => [v.id, v.legacy!.importedAt]));
  const first = new Map<string, CardAttempt>();
  for (const a of attempts) {
    const at = legacy.get(a.cardId);
    if (!at || a.attemptedAt < at || a.hintUsed) continue;
    const prev = first.get(a.cardId);
    if (!prev || a.attemptedAt < prev.attemptedAt) first.set(a.cardId, a);
  }
  return [...first.values()].filter((a) => a.date === today).length;
}

/** Today's re-test target: the next sin in order with cards waiting, and how many are left for today. */
export function placementQuest(states: SinState[], doneToday: number): { sin: SinDef; left: number; pending: number } | null {
  const next = states.find((s) => s.pending > 0);
  const left = Math.max(0, PLACEMENT_DAILY - doneToday);
  return next && left > 0 ? { sin: next.sin, left: Math.min(left, next.pending), pending: next.pending } : null;
}

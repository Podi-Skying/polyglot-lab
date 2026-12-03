import type { BattleRun, CardSkill, Vocabulary } from "@/types";
import type { BossDef, BossQuestion, QuestionType, ThemeDef } from "@/data/realms";
import { themeCardId } from "@/data/realms";
import type { CardMastery } from "./mastery";
import { checkAnswer, type AnswerVerdict } from "./answer";

/* ---------------------------------- gate ---------------------------------- */

export interface GateRequirement {
  key: "collect" | "trained" | "skilled" | "deck";
  have: number;
  need: number;
  met: boolean;
  /** The level counted, for the level requirements. */
  level?: number;
}

export interface GateStatus {
  requirements: GateRequirement[];
  open: boolean;
  /** Readiness shown separately, never one opaque score (spec §16). */
  readiness: { collection: number; mastery: number; application: number };
}

/**
 * Testing switch (Kai, 2026-12-03): every boss gate opens regardless of the requirements, so battles
 * can be tried right away. The requirements are still computed and shown. Set to false to lock again.
 */
export const BOSS_GATES_UNLOCKED = true;
/** Whether the fight can start: the requirements, or the testing switch above. */
export const canFight = (gate: GateStatus) => BOSS_GATES_UNLOCKED || gate.open;

const pct = (have: number, need: number) => (need <= 0 ? 100 : Math.min(100, Math.round((have / need) * 100)));

export function gateStatus(boss: BossDef, collected: Vocabulary[], mastery: Map<string, CardMastery>, deckSize: number): GateStatus {
  // An imported card counts only once it has been re-tested.
  const levels = collected.map((c) => mastery.get(c.id)).map((m) => (m && !m.needsPlacement ? m.level : 0));
  const count = (min: number) => levels.filter((l) => l >= min).length;
  const r = (key: GateRequirement["key"], have: number, need: number, level?: number): GateRequirement => ({ key, have, need, met: have >= need, level });
  const requirements = [
    r("collect", collected.length, boss.requiredCardCount),
    r("trained", count(boss.masteryLevel), boss.minimumMasteryCount, boss.masteryLevel),
    r("skilled", count(boss.skilledLevel), boss.minimumSkilledCount, boss.skilledLevel),
    r("deck", deckSize, boss.minimumDeckSize),
  ];
  return {
    requirements,
    open: requirements.every((x) => x.met),
    readiness: {
      collection: pct(collected.length, boss.requiredCardCount),
      mastery: pct(count(boss.masteryLevel), boss.minimumMasteryCount),
      application: pct(count(boss.skilledLevel), boss.minimumSkilledCount),
    },
  };
}

/* ---------------------------------- deck ---------------------------------- */

/** A card can join a deck once it has at least one answer on record and, if imported, has been re-tested. */
export const isDeckEligible = (m: CardMastery | undefined) => !!m && !m.needsPlacement && (m.attempts > 0 || m.successfulRecallCount > 0);

/**
 * Auto-build (spec §7.2): theme cards that are at least trained, strongest
 * first, then the rest so weak cards still get a turn instead of being hidden.
 */
export function autoDeck(collected: Vocabulary[], mastery: Map<string, CardMastery>, size: number): string[] {
  const rank = (c: Vocabulary) => {
    const m = mastery.get(c.id);
    return (m?.level ?? 0) * 10 - (m?.shaky ? 3 : 0);
  };
  // Any card that has been answered can join; a re-test is still pending for imported ones.
  const eligible = collected.filter((c) => isDeckEligible(mastery.get(c.id)));
  return [...eligible].sort((a, b) => rank(b) - rank(a)).slice(0, size).map((c) => c.id);
}

/* --------------------------------- battle --------------------------------- */

export const skillForQuestion = (type: QuestionType): CardSkill =>
  type === "context_selection" ? "recognition" : type === "active_recall" ? "recall" : "application";

export function shuffle<T>(list: T[], rand: () => number = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Pick each phase's questions from those whose answer is in the deck, spreading over different cards. */
export function buildBattleQuestions(boss: BossDef, deckCardIds: string[], rand: () => number = Math.random): string[] {
  const inDeck = new Set(deckCardIds);
  // With the testing switch on, a deck too small to fight with draws from the whole theme instead.
  const anyWord = BOSS_GATES_UNLOCKED && deckCardIds.length < boss.minimumDeckSize;
  const out: string[] = [];
  const used = new Map<string, number>();
  for (const phase of boss.phases) {
    const pool = shuffle(
      boss.questions.filter((q) => q.type === phase.type && (anyWord || inDeck.has(themeCardId(boss.themeId, q.answer)))),
      rand,
    ).sort((a, b) => (used.get(a.answer) ?? 0) - (used.get(b.answer) ?? 0));
    for (const q of pool.slice(0, phase.count)) {
      out.push(q.id);
      used.set(q.answer, (used.get(q.answer) ?? 0) + 1);
    }
  }
  return out;
}

export const phaseIndexOf = (boss: BossDef, q: BossQuestion) => Math.max(0, boss.phases.findIndex((p) => p.type === q.type));

export function damageFor(boss: BossDef, q: BossQuestion, correct: boolean, hintUsed: boolean): number {
  if (!correct) return 0;
  const base = boss.phases[phaseIndexOf(boss, q)]?.damage ?? 0;
  return Math.round(base * (hintUsed ? boss.hintFactor : 1));
}

export function acceptedFor(theme: ThemeDef, q: BossQuestion): string[] {
  const w = theme.words.find((x) => x.key === q.answer);
  return [w?.word ?? q.answer, ...(w?.forms ?? []), ...(q.accepted ?? [])];
}

export function judge(theme: ThemeDef, q: BossQuestion, answer: string): AnswerVerdict {
  if (q.type === "context_selection") return answer === q.answer ? "correct" : "wrong";
  return checkAnswer(answer, acceptedFor(theme, q));
}

/** Options for a selection question: the answer and its listed distractors, shuffled. */
export function optionsFor(q: BossQuestion, rand: () => number = Math.random): string[] {
  return shuffle([q.answer, ...(q.distractors ?? []).slice(0, 3)], rand);
}

/** Apply one answer to the run. Returns the new run state; finishing is decided here. */
export function advanceRun(run: BattleRun, boss: BossDef, damage: number): BattleRun {
  const hp = Math.max(0, run.currentBossHp - damage);
  const cursor = run.cursor + 1;
  const next = boss.questions.find((x) => x.id === run.questionIds[cursor]);
  const status = hp <= 0 ? "victory" : cursor >= run.questionIds.length ? "defeat" : "in_progress";
  return {
    ...run,
    currentBossHp: hp,
    cursor,
    currentPhase: next ? phaseIndexOf(boss, next) : run.currentPhase,
    status,
  };
}

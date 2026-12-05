import type { BattleRun } from "@/types";
import type { BossDef, BossQuestion } from "@/data/realms";
import { phaseIndexOf } from "./battle";

/**
 * Turn-based combat rules for boss battles, kept apart from grading (battle.ts judge), saving (db/cards.ts)
 * and the screen (components/battle). Every number here comes from the answer only: a right answer is the
 * one way to deal damage, and the learner's level or gear never stands in for it.
 *
 * One turn = one question:
 *  - right answer: the explorer attacks; damage = the phase's damage, halved by a hint, raised by a combo.
 *  - wrong answer: the correct word and its meaning are shown first, then the boss acts as it announced
 *    (its intent) and the explorer loses hearts.
 * The battle ends in victory when the boss has no HP left, and in defeat when the explorer has no hearts
 * left or the questions run out.
 */

export const PLAYER_MAX_HP = 5;

/**
 * The one skill the explorer takes into a fight, chosen before it starts. A skill only shapes how a fight
 * goes; none of them deals damage or skips a question, so a right answer stays the only way to win.
 *  - heart:   one more heart (6 instead of 5): room for more mistakes.
 *  - lantern: the first FREE_HINTS hinted right answers hit at full strength instead of being weakened.
 *  - blade:   the combo bonus starts one answer earlier (×1.2 from 2 in a row, ×1.5 from 4).
 */
export type SkillId = "heart" | "lantern" | "blade";
export const SKILL_IDS: SkillId[] = ["heart", "lantern", "blade"];
export const FREE_HINTS = 2;
export const isSkill = (v: unknown): v is SkillId => SKILL_IDS.includes(v as SkillId);

/** Hearts at the start of a fight with this skill. */
export const maxHpFor = (skill?: SkillId) => PLAYER_MAX_HP + (skill === "heart" ? 1 : 0);

export type IntentKind = "claw" | "mist" | "slam";

export interface EnemyIntent {
  kind: IntentKind;
  /** Hearts the explorer loses if this question is answered wrongly. */
  damage: number;
}

/** What the boss will do on a wrong answer, announced before the question is answered. Rises by phase. */
export function intentFor(boss: BossDef, q: BossQuestion): EnemyIntent {
  const phase = phaseIndexOf(boss, q);
  if (phase >= 2) return { kind: "slam", damage: 2 };
  return { kind: phase === 1 ? "mist" : "claw", damage: 1 };
}

/** Damage multiplier for a combo of `combo` right answers in a row (this one included). */
export function comboMultiplier(combo: number, skill?: SkillId): number {
  const c = combo + (skill === "blade" && combo > 0 ? 1 : 0);
  if (c >= 5) return 1.5;
  if (c >= 3) return 1.2;
  return 1;
}

export interface TurnOutcome {
  correct: boolean;
  /** Damage dealt to the boss. */
  damage: number;
  /** Hearts lost by the explorer. */
  playerDamage: number;
  /** The combo after this turn (0 after a wrong answer). */
  combo: number;
  multiplier: number;
  /** A hinted right answer that the lantern kept at full strength. */
  freeHint?: boolean;
}

export const playerHpOf = (run: BattleRun) => run.playerHp ?? PLAYER_MAX_HP;
export const playerMaxHpOf = (run: BattleRun) => run.playerMaxHp ?? PLAYER_MAX_HP;

/** Resolves one turn from a graded answer. Pure: the caller saves the result once. */
export function resolveTurn(run: BattleRun, boss: BossDef, q: BossQuestion, correct: boolean, hintUsed: boolean): TurnOutcome {
  if (!correct) return { correct, damage: 0, playerDamage: intentFor(boss, q).damage, combo: 0, multiplier: 1 };
  const combo = (run.combo ?? 0) + 1;
  const multiplier = comboMultiplier(combo, run.skill);
  const base = boss.phases[phaseIndexOf(boss, q)]?.damage ?? 0;
  const freeHint = hintUsed && run.skill === "lantern" && (run.freeHints ?? 0) > 0;
  const damage = Math.round(base * (hintUsed && !freeHint ? boss.hintFactor : 1) * multiplier);
  return { correct, damage, playerDamage: 0, combo, multiplier, ...(freeHint ? { freeHint } : {}) };
}

/** Applies a resolved turn to the run and decides whether the battle ends. */
export function applyTurn(run: BattleRun, boss: BossDef, turn: TurnOutcome): BattleRun {
  const currentBossHp = Math.max(0, run.currentBossHp - turn.damage);
  const playerHp = Math.max(0, playerHpOf(run) - turn.playerDamage);
  const cursor = run.cursor + 1;
  const next = boss.questions.find((x) => x.id === run.questionIds[cursor]);
  const status = currentBossHp <= 0 ? "victory" : playerHp <= 0 || cursor >= run.questionIds.length ? "defeat" : "in_progress";
  return {
    ...run,
    currentBossHp,
    playerHp,
    playerMaxHp: playerMaxHpOf(run),
    combo: turn.combo,
    ...(turn.freeHint ? { freeHints: Math.max(0, (run.freeHints ?? 0) - 1) } : {}),
    bestCombo: Math.max(run.bestCombo ?? 0, turn.combo),
    cursor,
    currentPhase: next ? phaseIndexOf(boss, next) : run.currentPhase,
    status,
  };
}

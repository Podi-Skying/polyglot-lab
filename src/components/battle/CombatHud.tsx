"use client";

import type { ReactNode } from "react";
import { Heart, Sparkles, Swords, Wind, Zap } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import type { EnemyIntent, IntentKind } from "@/lib/cards/combat";
import { CatExplorer, GuardianArt } from "@/components/game/Art";

/**
 * The battle's display: the explorer and the boss on the stage, both HP readouts, the boss's announced
 * next move, the combo and the damage numbers. It only shows the combat state it is given (combat.ts
 * decides every number) and plays the attack and hit animations for the beat it is told about.
 */

export const COMBAT_TEXT = {
  "zh-Hant": {
    intent: "下一招",
    intentCost: "答錯 −{n}",
    intents: { claw: "回音之爪", mist: "遺忘之霧", slam: "崩毀重擊" } satisfies Record<IntentKind, string>,
    hearts: "探險者生命 {n} / {max}",
    combo: "連擊 ×{n}",
    comboBonus: "傷害 +{p}%",
    bossActs: "守衛發動「{move}」！",
    takeHit: "承受攻擊",
    lostHearts: "失去 {n} 顆心",
    explain: "正確答案",
    victoryMastery: "單字更熟練",
    victoryMasteryValue: "{n} 個",
    bestCombo: "最高連擊",
    retryNow: "立刻再戰",
    retreat: "撤回世界地圖",
    defeatHearts: "探險者的心用完了。",
    defeatTurns: "題目用完了，守衛還站著。",
    defeatKeep: "沒有任何進度被刪除：答錯的字已放進錯題本和今天的複習。",
  },
  en: {
    intent: "Next move",
    intentCost: "Wrong: −{n}",
    intents: { claw: "Echo Claw", mist: "Mist of Forgetting", slam: "Ruin Slam" } satisfies Record<IntentKind, string>,
    hearts: "Explorer HP {n} / {max}",
    combo: "Combo ×{n}",
    comboBonus: "Damage +{p}%",
    bossActs: "The guardian uses {move}!",
    takeHit: "Take the hit",
    lostHearts: "Lost {n} heart(s)",
    explain: "Correct answer",
    victoryMastery: "Words strengthened",
    victoryMasteryValue: "{n}",
    bestCombo: "Best combo",
    retryNow: "Fight again now",
    retreat: "Back to the world map",
    defeatHearts: "The explorer ran out of hearts.",
    defeatTurns: "The questions ran out and the guardian still stands.",
    defeatKeep: "No progress was deleted: missed words went to your mistakes and today's reviews.",
  },
} as const;

export function useCombatText() {
  const { locale } = useI18n();
  return COMBAT_TEXT[locale === "en" ? "en" : "zh-Hant"];
}

/** What the stage is animating right now. `key` restarts the animation for each new beat. */
export type Beat =
  | { kind: "attack"; key: number; damage: number; multiplier: number }
  | { kind: "enemy"; key: number; hearts: number }
  | null;

const INTENT_ICON: Record<IntentKind, typeof Swords> = { claw: Swords, mist: Wind, slam: Zap };

export function BossHpBar({ hp, max, label }: { hp: number; max: number; label: string }) {
  const pct = max > 0 ? (hp / max) * 100 : 0;
  return (
    <div>
      <div className="cb-hp" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}>
        {/* The pale bar trails behind, so the size of each hit stays readable. */}
        <div className="cb-hp__ghost" style={{ width: `${pct}%` }} />
        <div className="cb-hp__fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-right text-xs tabular-nums text-muted">
        {label} {hp} / {max}
      </p>
    </div>
  );
}

export function Hearts({ hp, max }: { hp: number; max: number }) {
  const T = useCombatText();
  return (
    <p className="flex items-center gap-0.5" role="meter" aria-label={fmt(T.hearts, { n: hp, max })} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}>
      {Array.from({ length: max }, (_, i) => (
        <Heart key={i} aria-hidden className={`cb-heart size-5 ${i < hp ? "fill-[#e0707a] text-[#e0707a]" : "cb-heart--lost text-white/25"}`} />
      ))}
    </p>
  );
}

export function IntentChip({ intent, active }: { intent: EnemyIntent; active?: boolean }) {
  const T = useCombatText();
  const Icon = INTENT_ICON[intent.kind];
  return (
    <p className={`cb-intent ${active ? "cb-intent--active" : ""}`} aria-live="polite">
      <Icon className="size-3.5 shrink-0" aria-hidden />
      <span className="text-muted">{T.intent}</span>
      <span className="font-semibold">{T.intents[intent.kind]}</span>
      <span className="text-[#e89aa1] tabular-nums">· {fmt(T.intentCost, { n: intent.damage })} ♥</span>
    </p>
  );
}

export function ComboBadge({ combo, multiplier }: { combo: number; multiplier: number }) {
  const T = useCombatText();
  if (combo < 2) return null;
  return (
    <p key={combo} className="cb-combo" aria-live="polite">
      <Sparkles className="size-3.5" aria-hidden />
      <span className="font-semibold tabular-nums">{fmt(T.combo, { n: combo })}</span>
      {multiplier > 1 && <span className="text-xs opacity-80">{fmt(T.comboBonus, { p: Math.round((multiplier - 1) * 100) })}</span>}
    </p>
  );
}

/** The two fighters, the floating numbers and whatever sits over the stage (the phase banner). */
export function CombatStage({ beat, bossHp, overlay }: { beat: Beat; bossHp: number; overlay?: ReactNode }) {
  const T = useCombatText();
  const attacking = beat?.kind === "attack";
  const enemy = beat?.kind === "enemy";
  return (
    <div className="relative mt-2 flex h-40 items-end justify-between sm:h-48">
      <div key={`p${beat?.key ?? 0}`} className={attacking ? "cb-lunge" : enemy ? "cb-hurt" : ""}>
        <CatExplorer className="h-32 w-28 sm:h-40 sm:w-32" />
      </div>
      {overlay}
      <div key={`b${beat?.key ?? 0}`} data-fx-boss className={attacking ? "cb-struck" : enemy ? "cb-strike" : ""}>
        <GuardianArt hp={bossHp} className="size-40 sm:size-48" />
      </div>
      {attacking && beat.damage > 0 && (
        <span key={`d${beat.key}`} className={`cb-dmg ${beat.multiplier > 1 ? "cb-dmg--crit" : ""}`} aria-hidden>
          −{beat.damage}
        </span>
      )}
      {enemy && beat.hearts > 0 && (
        <span key={`h${beat.key}`} className="cb-dmg cb-dmg--hurt" aria-hidden>
          −{beat.hearts} ♥
        </span>
      )}
      {enemy && (
        <p className="sr-only" role="status">
          {fmt(T.lostHearts, { n: beat.hearts })}
        </p>
      )}
    </div>
  );
}

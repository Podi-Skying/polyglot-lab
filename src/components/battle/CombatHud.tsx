"use client";

import type { ReactNode } from "react";
import { Heart, HeartPlus, Lamp, Sparkles, Sword, Swords, Wind, Zap } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { SKILL_IDS, type EnemyIntent, type IntentKind, type SkillId } from "@/lib/cards/combat";
import { art, CatExplorer, GuardianArt } from "@/components/game/Art";
import { preload } from "react-dom";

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
    skillTitle: "選一個技能帶進戰鬥",
    skillNote: "技能只改變戰鬥節奏；要造成傷害，還是得答對。",
    skills: {
      heart: { name: "守護之心", desc: "多 1 顆心（共 6 顆），可以多錯一次。" },
      lantern: { name: "洞察之燈", desc: "前 2 次用提示答對，傷害不減半。" },
      blade: { name: "連擊之刃", desc: "連擊加成提早一題：連對 2 題就 ×1.2，4 題 ×1.5。" },
    } satisfies Record<SkillId, { name: string; desc: string }>,
    skillLeft: "剩 {n} 次",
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
    skillTitle: "Take one skill into the fight",
    skillNote: "Skills change how the fight goes; only right answers deal damage.",
    skills: {
      heart: { name: "Guardian Heart", desc: "One more heart (6 in all): room for one more mistake." },
      lantern: { name: "Lantern of Insight", desc: "Your first 2 hinted right answers hit at full strength." },
      blade: { name: "Combo Blade", desc: "Combo bonus one answer sooner: ×1.2 from 2 in a row, ×1.5 from 4." },
    } satisfies Record<SkillId, { name: string; desc: string }>,
    skillLeft: "{n} left",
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
/**
 * Optional painted cast for a stage other than the English archive: the hero's three poses, the foe
 * (by art name) and the arena. Left out, the stage shows the cat explorer and the Forgotten Guardian.
 */
export type StageCast = { hero: { idle: string; attack: string; hurt: string }; foe: string; arena: string; heroLabel?: string };

export function CombatStage({ beat, bossHp, overlay, cast }: { beat: Beat; bossHp: number; overlay?: ReactNode; cast?: StageCast }) {
  const T = useCombatText();
  const attacking = beat?.kind === "attack";
  const enemy = beat?.kind === "enemy";
  // The attack and hurt poses swap in mid-beat, so fetch them before the first answer.
  preload(art(cast ? cast.hero.attack : "cat-attack"), { as: "image" });
  preload(art(cast ? cast.hero.hurt : "cat-hurt"), { as: "image" });
  const h = Math.max(0, Math.min(1, bossHp));
  return (
    <div className="relative mt-2 flex h-44 items-end justify-between px-2 pb-1 sm:h-52 sm:px-4">
      {/* The battleground: the moonlit ruined archive with its rune circle, dimmed behind the fighters. */}
      <div className="cb-arena" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art(cast?.arena ?? "arena-archive")} alt="" decoding="async" draggable={false} />
      </div>
      <div key={`p${beat?.key ?? 0}`} className={`relative ${attacking ? "cb-lunge" : enemy ? "cb-hurt" : ""}`}>
        {cast ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={art(attacking ? cast.hero.attack : enemy ? cast.hero.hurt : cast.hero.idle)} alt="" aria-hidden draggable={false} decoding="async" className="size-32 select-none object-contain sm:size-40" />
        ) : (
          <CatExplorer pose={attacking ? "attack" : enemy ? "hurt" : "explorer"} className="h-32 w-28 sm:h-40 sm:w-32" />
        )}
      </div>
      {overlay}
      <div key={cast?.foe ?? "guardian"} className={cast ? "cb-foe" : undefined}>
      <div key={`b${beat?.key ?? 0}`} data-fx-boss className={`relative ${attacking ? "cb-struck" : enemy ? "cb-strike" : ""}`}>
        {cast ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={art(cast.foe)} alt="" aria-hidden draggable={false} decoding="async" className="size-36 select-none object-contain sm:size-44" style={{ opacity: 0.55 + 0.45 * h, filter: `saturate(${0.5 + 0.5 * h})` }} />
        ) : (
          <GuardianArt hp={bossHp} className="size-40 sm:size-48" />
        )}
      </div>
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

const SKILL_ICON: Record<SkillId, typeof Swords> = { heart: HeartPlus, lantern: Lamp, blade: Sword };

/** The pre-fight choice: three skills as a radio group, one always chosen. */
export function SkillPicker({ value, onChange }: { value: SkillId; onChange: (s: SkillId) => void }) {
  const T = useCombatText();
  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-semibold">{T.skillTitle}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label={T.skillTitle}>
        {SKILL_IDS.map((id) => {
          const Icon = SKILL_ICON[id];
          const on = value === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} onClick={() => onChange(id)} className={`cb-skill ${on ? "cb-skill--on" : ""}`}>
              <span className="cb-skill__icon" aria-hidden>
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 text-left">
                <span className="block text-sm font-semibold">{T.skills[id].name}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted">{T.skills[id].desc}</span>
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-muted">{T.skillNote}</p>
    </fieldset>
  );
}

/** The chosen skill during the fight, with the lantern's hints left. */
export function SkillChip({ skill, freeHints }: { skill?: SkillId; freeHints?: number }) {
  const T = useCombatText();
  if (!skill) return null;
  const Icon = SKILL_ICON[skill];
  return (
    <p className="cb-intent" title={T.skills[skill].desc}>
      <Icon className="size-3.5 shrink-0 text-[var(--gold)]" aria-hidden />
      <span className="font-semibold">{T.skills[skill].name}</span>
      {skill === "lantern" && <span className="tabular-nums text-muted">· {fmt(T.skillLeft, { n: freeHints ?? 0 })}</span>}
    </p>
  );
}

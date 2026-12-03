"use client";

import Link from "next/link";
import { Check, ChevronRight, Circle, Clock, Feather, Flame, Layers, Lock, RotateCcw, Sparkles, Zap } from "lucide-react";
import type { Language, Vocabulary } from "@/types";
import { MASTERY_STAGES } from "@/types";
import { fmt, useI18n } from "@/i18n";
import { REGIONS, type BossDef, type ThemeDef } from "@/data/realms";
import type { PlayerProgress } from "@/lib/game/progress";
import type { CardMastery } from "@/lib/cards/mastery";
import type { RegionState } from "@/lib/cards/region";
import { CatExplorer, GuardianArt, StageSigil, StoneGate } from "@/components/game/Art";
import { Crest, HeroScenery, Island, OrnateFrame } from "@/components/game/Ornament";
import { StageLabel } from "@/components/game/ui";

const greeting = (h: number) => (h < 12 ? "morning" : h < 18 ? "afternoon" : "evening");

/** Level, rank and EXP across the top of the board; today's EXP and the streak sit on the right. */
export function StatusBar({ player, languages, menu }: { player: PlayerProgress; languages: Language[]; menu?: React.ReactNode }) {
  const { t, locale } = useI18n();
  const Q = t.learn.quest;
  const { level, rank, today, streak } = player;
  const pct = Math.min(100, Math.round((level.into / level.need) * 100));
  const n = (v: number) => v.toLocaleString(locale);
  const toNext = fmt(Q.toNext, { n: n(level.need - level.into) });
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <div className="min-w-0 flex-1 sm:max-w-xl">
        <div className="flex items-center gap-3">
          <span className="font-display rounded-full border border-[var(--gold)]/60 bg-[#0e1522]/70 px-3.5 py-0.5 text-lg text-text shadow-[0_0_14px_-6px_rgba(235,201,143,0.7)]">
            {fmt(Q.level, { n: level.level })}
          </span>
          <span className="font-display text-lg text-text">{Q.ranks[rank]}</span>
          <span className="ml-auto text-sm text-muted tabular-nums">EXP {fmt(Q.expLine, { into: n(level.into), need: n(level.need) }).replace(" EXP", "")}</span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/5" role="progressbar" aria-valuemin={0} aria-valuemax={level.need} aria-valuenow={level.into} aria-label={toNext} title={toNext}>
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6f8fd8] via-[var(--mist)] to-[#cfe4f5] shadow-[0_0_10px_rgba(156,195,224,0.7)] transition-[width] duration-700 motion-reduce:transition-none"
            style={{ width: `${Math.max(pct, 2)}%` }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0e1522]/70 px-3 py-1 tabular-nums">
          <Zap className="size-4 text-[var(--gold)]" aria-hidden />
          {fmt(Q.todayExp, { n: n(today.total) })}
        </span>
        {streak.days > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0e1522]/70 px-3 py-1 tabular-nums" title={Q.streakHint}>
            <Flame className="size-4 text-[#e8a87c]" aria-hidden />
            {Q.statStreak} {fmt(Q.days, { n: streak.days })}
          </span>
        )}
        {player.skills.length > 1 &&
          player.skills.map((s) => (
            <span key={s.languageId} className="rounded-full border border-white/10 bg-[#0e1522]/70 px-3 py-1 tabular-nums">
              {fmt(Q.skill, { name: languages.find((l) => l.id === s.languageId)?.name ?? s.languageId, n: s.level.level })}
            </span>
          ))}
        {menu}
      </div>
    </header>
  );
}

/** The greeting over the cave scene: no box, the art is the background of the board. */
export function Hero() {
  const { t } = useI18n();
  const Q = t.learn.quest;
  return (
    <section className="relative h-64 overflow-hidden [mask-image:linear-gradient(to_bottom,black_80%,transparent),linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] [mask-composite:intersect] sm:h-80 lg:h-[23rem]">
      <HeroScenery className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 bg-[radial-gradient(40%_60%_at_74%_45%,rgba(235,201,143,0.22),transparent_70%)]" aria-hidden />
      <div className="realm-motes absolute inset-0" aria-hidden />
      {/* The cat and the gate stand above the part the quest card covers. */}
      <StoneGate className="pointer-events-none absolute right-[4%] bottom-12 h-36 w-32 drop-shadow-[0_0_30px_rgba(235,201,143,0.45)] sm:bottom-14 sm:h-60 sm:w-52 lg:right-[12%] lg:h-72 lg:w-60" />
      <CatExplorer className="pointer-events-none absolute right-[40%] bottom-12 h-24 w-24 sm:bottom-14 sm:h-40 sm:w-40 lg:right-[38%] lg:h-48 lg:w-48" />
      <div className="absolute inset-y-0 left-0 w-3/5 bg-gradient-to-r from-[#0e1522]/80 via-[#0e1522]/40 to-transparent" aria-hidden />
      <div className="relative max-w-md p-5 sm:p-8">
        <h1 className="font-display text-3xl leading-tight text-text drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)] sm:text-4xl lg:text-5xl">{Q[greeting(new Date().getHours())]}</h1>
        <p className="mt-2 max-w-[13rem] text-sm text-text/85 drop-shadow sm:max-w-none sm:text-base">{Q.heroSub}</p>
      </div>
    </section>
  );
}

export interface Quest {
  eyebrow: "main" | "recover" | "welcome";
  regionName?: string;
  title: string;
  body: string;
  href: string;
  minutes: number;
  /** EXP if the quest is finished as planned. The real amount comes from the answers. */
  exp: number;
  secondary?: { href: string; label: string };
}

/** The one primary action on the screen, in the gold frame, overlapping the scene. */
export function QuestCard({ quest, quickHref }: { quest: Quest | null; quickHref: string }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  const comeback = quest && quest.eyebrow !== "main";
  return (
    <OrnateFrame className="p-5 sm:px-8 sm:py-6">
      <p className="flex flex-wrap items-center gap-x-3 text-sm">
        {comeback ? <RotateCcw className="size-5 text-[var(--gold)]" aria-hidden /> : <Feather className="size-5 text-[var(--gold)]" aria-hidden />}
        <span className="font-display text-lg text-[var(--gold)]">{quest?.eyebrow === "recover" ? Q.recoverQuest : quest?.eyebrow === "welcome" ? Q.welcomeQuest : Q.mainQuest}</span>
        {quest?.regionName && <span className="text-text/80">{quest.regionName}</span>}
      </p>
      {quest ? (
        <>
          <h2 className="font-display mt-2 text-2xl leading-snug text-text sm:text-3xl">{quest.title}</h2>
          <p className="mt-1.5 text-sm text-text/75">{quest.body}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="inline-flex items-center gap-2 text-base text-text/85">
              <Clock className="size-5" aria-hidden />
              {fmt(Q.aboutMinutes, { n: quest.minutes })}
            </span>
            <span className="h-5 w-px bg-white/20" aria-hidden />
            <span className="inline-flex items-center gap-1.5 text-base text-text/85 tabular-nums" title={Q.expAboutHint}>
              <Zap className="size-5 fill-[var(--gold)] text-[var(--gold)]" aria-hidden />
              {fmt(Q.expAbout, { n: quest.exp })}
            </span>
            <Link
              href={comeback ? quickHref : quest.href}
              className="btn-parchment ml-auto inline-flex h-12 w-full items-center justify-center gap-1 rounded-full px-10 text-lg transition-transform duration-100 active:scale-[0.97] sm:w-auto"
            >
              {comeback ? Q.start5 : Q.startQuest}
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap justify-end gap-x-4 gap-y-1 text-sm">
            {comeback ? (
              <Link href={quest.href} className="text-[var(--mist)] hover:underline">
                {Q.fullQuest}
              </Link>
            ) : (
              <Link href={quickHref} className="text-[var(--mist)] hover:underline">
                {t.learn.evidence.quick}
              </Link>
            )}
            {quest.secondary && (
              <Link href={quest.secondary.href} className="text-[var(--mist)] hover:underline">
                {quest.secondary.label}
              </Link>
            )}
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm">{t.learn.today.nothingNext}</p>
          <Link href={quickHref} className="mt-3 inline-flex h-11 items-center gap-1.5 text-sm font-medium text-[var(--mist)]">
            <Zap className="size-4" aria-hidden />
            {t.learn.evidence.quick}
          </Link>
        </>
      )}
    </OrnateFrame>
  );
}

/** A section heading in the board's style: a gold sparkle, serif title and an optional English subtitle. */
export function BoardHeading({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="flex min-w-0 items-baseline gap-2.5 whitespace-nowrap">
        <Sparkles className="size-5 translate-y-0.5 text-[var(--gold)]" aria-hidden />
        <span className="font-display text-xl text-text">{title}</span>
        {sub && <span className="hidden text-sm text-muted sm:inline">{sub}</span>}
      </h2>
      {action}
    </div>
  );
}

const SLOTS = 4;

/** Recent cards as portrait cards. Empty slots are face-down cards that lead to discovery. */
export function RecentCards({ cards, mastery }: { cards: Vocabulary[]; mastery: Map<string, CardMastery> }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  const empty = Math.max(0, SLOTS - cards.length);
  return (
    <section className="@container">
      <BoardHeading
        title={Q.recentCards}
        sub={Q.recentCardsEn}
        action={
          <Link href="/collection/" className="shrink-0 text-sm text-text/80 hover:text-text">
            {Q.seeAll} ›
          </Link>
        }
      />
      <div className="grid grid-cols-2 gap-3 @lg:grid-cols-4">
        {cards.map((c) => {
          const m = mastery.get(c.id);
          const stage = m?.stage ?? "encountered";
          const s = m?.scores;
          const avg = s ? Math.round((s.recognition + s.recall + s.application + s.retention) / 4) : 0;
          return (
            <Link
              key={c.id}
              href="/collection/"
              className="group relative flex aspect-[3/4] min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--gold)]/50 bg-[#141d2b] p-1.5 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.9)] transition-transform duration-100 hover:border-[var(--gold)] active:scale-[0.98]"
            >
              <span className="absolute top-0.5 left-1/2 z-10 size-2.5 -translate-x-1/2 rotate-45 border border-[var(--gold)] bg-[#0e1522]" aria-hidden />
              {/* Portrait area: the stage sigil glows over a night sky until the card portraits arrive. */}
              <span className="relative flex flex-1 items-center justify-center overflow-hidden rounded-xl bg-[radial-gradient(80%_70%_at_50%_35%,#34406a,#18213a_60%,#0f1626)] ring-1 ring-white/10">
                <span className="realm-motes absolute inset-0 opacity-70" aria-hidden />
                <StageSigil stage={stage} className="relative -mt-10 size-14 drop-shadow-[0_0_12px_rgba(235,201,143,0.45)] sm:size-16" />
                <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0e1522] via-[#0e1522]/80 to-transparent" aria-hidden />
              </span>
              <span className="absolute inset-x-1.5 bottom-2 px-1.5 text-center">
                <span className={`block font-semibold break-words text-text drop-shadow ${c.word.length > 9 ? "text-base" : "text-lg"}`}>{c.word}</span>
                <span className="block truncate text-xs text-muted">{c.translation}</span>
                <span className="mt-0.5 block text-xs">
                  <span className="text-text/80">Lv.{MASTERY_STAGES.indexOf(stage) + 1}</span> · <StageLabel stage={stage} />
                </span>
                <span className="mx-auto mt-1.5 block h-1.5 w-4/5 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-[var(--success)]" style={{ width: `${Math.max(avg, 4)}%` }} />
                </span>
              </span>
            </Link>
          );
        })}
        {Array.from({ length: empty }, (_, i) => (
          <Link
            key={`slot-${i}`}
            href="/world/"
            title={Q.cardSlotHint}
            className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-2xl border border-dashed @lg:aspect-[3/4] border-[var(--gold)]/30 bg-[repeating-linear-gradient(45deg,rgba(235,201,143,0.04)_0_8px,transparent_8px_16px)] text-center transition-transform duration-100 hover:border-[var(--gold)]/60 active:scale-[0.98]"
          >
            <span className="font-display flex size-12 items-center justify-center rounded-full border border-[var(--gold)]/40 text-2xl text-[var(--gold)]/80">?</span>
            <span className="text-sm text-muted">{Q.cardSlot}</span>
            {i === 0 && <span className="text-xs text-[var(--mist)]">{Q.cardSlotHint} ›</span>}
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Today's progress and what is waiting for review, stacked in one tall tile. */
export function TodayTile({ verified, total, due }: { verified: number; total: number; due: number }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  return (
    <OrnateFrame tone="soft" className="flex h-full flex-col p-4">
      <p className="font-display flex items-center gap-2 text-lg">
        <Sparkles className="size-4 text-[var(--gold)]" aria-hidden />
        {Q.todayProgress}
      </p>
      <p className="font-display mt-3 text-center text-xl tabular-nums">{fmt(Q.tasksDone, { n: verified, total })}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-[#6f8fd8] to-[var(--mist)]" style={{ width: `${total ? (verified / total) * 100 : 0}%` }} />
      </div>
      <Link href="/review/?start=due" className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3 transition-colors hover:text-[var(--gold)] lg:mt-auto">
        <Layers className="size-7 shrink-0 text-text/80" aria-hidden />
        <span>
          <span className="font-display block text-lg">{Q.toReview}</span>
          <span className="block text-sm text-text/80 tabular-nums">{fmt(Q.reviewCards, { n: due })}</span>
        </span>
      </Link>
    </OrnateFrame>
  );
}

const ISLAND: Record<string, "cavern" | "hollow" | "archive"> = { "forgotten-cavern": "cavern", "verdant-hollow": "hollow", "sunken-archive": "archive" };

/** Regions as floating islands on a dotted path: the open one glows, the rest wait behind locks. */
export function WorldMini({ cleared }: { cleared: Set<string> }) {
  const { t } = useI18n();
  return (
    <OrnateFrame crest className="p-5">
      <Link href="/world/" className="group block">
        <BoardHeading title={t.learn.quest.worldMap} action={<ChevronRight className="size-5 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />} />
        <ol className="relative mt-1 grid grid-cols-3 items-end gap-1">
          <svg viewBox="0 0 300 60" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-[16%] top-[30%] h-10 w-[68%]" aria-hidden>
            <path d="M0 40 C60 0 100 0 150 25 S240 60 300 30" fill="none" stroke="#c9cfd6" strokeOpacity="0.45" strokeWidth="1.6" strokeDasharray="2 6" strokeLinecap="round" />
          </svg>
          {REGIONS.map((r, i) => (
            <li key={r.id} className={`relative flex flex-col items-center text-center ${i === 1 ? "-translate-y-3" : ""}`}>
              <Island kind={ISLAND[r.id] ?? "cavern"} locked={!r.available} className={`h-24 w-28 sm:h-28 sm:w-36 ${r.available ? "drop-shadow-[0_0_16px_rgba(235,201,143,0.4)]" : "opacity-80"}`} />
              <span className={`font-display text-sm ${r.available ? "text-text" : "text-muted"}`}>
                {r.name}
                {r.available && r.bossId && cleared.has(r.bossId) && <Check className="ml-1 inline size-4 text-[var(--success)]" aria-label="✓" />}
              </span>
              <span className="text-xs text-muted">（{r.subject}）</span>
            </li>
          ))}
        </ol>
      </Link>
    </OrnateFrame>
  );
}

/** What the boss still needs, with a way to go and get it (never a dead, disabled button). */
export function BossPanel({ boss, theme, region }: { boss: BossDef; theme: ThemeDef; region: RegionState }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  const G = t.learn.game;
  const rows = region.gate.requirements.filter((r) => r.key !== "deck");
  const labels = { collect: G.reqCollect, trained: G.reqTrained, skilled: G.reqSkilled, deck: G.reqDeck };
  const collectMet = rows[0]?.met;
  const open = region.gate.open;
  const action = open
    ? { href: `/boss/?id=${boss.id}`, label: Q.bossReady }
    : collectMet
      ? { href: `/train/?theme=${theme.id}`, label: Q.bossTrainMissing }
      : { href: "/world/", label: Q.bossDiscoverMissing };
  return (
    <OrnateFrame crest className="overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -top-4 -right-6 h-56 w-56 bg-[radial-gradient(closest-side,rgba(198,179,240,0.28),transparent)]" aria-hidden />
      <GuardianArt className="pointer-events-none absolute top-0 right-0 h-44 w-36 opacity-90 drop-shadow-[0_0_24px_rgba(198,179,240,0.35)] sm:h-52 sm:w-44" />
      <div className="relative">
        <p className="font-display flex items-center gap-2 text-lg">
          <Sparkles className="size-4 text-[var(--gold)]" aria-hidden />
          {Q.regionBoss}
        </p>
        <h2 className="font-display mt-2 text-3xl text-text">{boss.nameZh}</h2>
        <p className="mt-0.5 text-sm text-text/80">{boss.name}</p>
      </div>
      <div className="relative mt-6 rounded-xl border border-white/10 bg-[#0e1522]/80 p-4">
        <Crest className="absolute -top-2 left-1/2 -translate-x-1/2" />
        <p className="font-display text-base">
          {Q.bossConditions}
          <span className="ml-1 text-sm font-normal text-muted">{Q.bossProgressNow}</span>
        </p>
        <ul className="mt-2 divide-y divide-white/10 text-sm">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center gap-3 py-2.5">
              {r.met ? <Check className="size-5 rounded-full bg-[var(--success)] p-0.5 text-[#0e1522]" aria-label="✓" /> : <Circle className="size-5 text-muted" aria-hidden />}
              <span className="flex-1">{labels[r.key]}</span>
              <span className="tabular-nums">
                {r.have} / {r.need}
              </span>
            </li>
          ))}
        </ul>
      </div>
      {open ? (
        <Link href={action.href} className="btn-parchment mt-5 flex h-12 items-center justify-center gap-1 rounded-full text-base transition-transform duration-100 active:scale-[0.98]">
          {action.label}
          <ChevronRight className="size-5" aria-hidden />
        </Link>
      ) : (
        <div className="mt-5 text-center">
          <p className="mx-auto flex h-12 max-w-xs items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] text-base text-text/70">
            <Lock className="size-4" aria-hidden />
            {Q.bossLocked}
          </p>
          <Link href={action.href} className="mt-2 inline-flex h-10 items-center gap-1 text-sm text-[var(--mist)] hover:underline">
            {action.label} ›
          </Link>
        </div>
      )}
    </OrnateFrame>
  );
}

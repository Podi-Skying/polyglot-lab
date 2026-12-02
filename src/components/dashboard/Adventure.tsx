"use client";

import Link from "next/link";
import { Check, ChevronRight, Circle, Clock, Feather, Layers, Lock, RotateCcw, Sparkles, Zap } from "lucide-react";
import type { Language, Vocabulary } from "@/types";
import { fmt, useI18n } from "@/i18n";
import { REGIONS, type BossDef, type ThemeDef } from "@/data/realms";
import type { PlayerProgress } from "@/lib/game/progress";
import type { CardMastery } from "@/lib/cards/mastery";
import type { RegionState } from "@/lib/cards/region";
import { CaveBackdrop, CatExplorer, GuardianArt, StageSigil, StoneGate } from "@/components/game/Art";
import { StageLabel } from "@/components/game/ui";

const greeting = (h: number) => (h < 12 ? "morning" : h < 18 ? "afternoon" : "evening");

/** Greeting, who you are and how far to the next level, over the cave scene. */
export function Hero({ player, languages, menu }: { player: PlayerProgress; languages: Language[]; menu?: React.ReactNode }) {
  const { t, locale } = useI18n();
  const Q = t.learn.quest;
  const { level, rank, today, streak } = player;
  const pct = Math.min(100, Math.round((level.into / level.need) * 100));
  const n = (v: number) => v.toLocaleString(locale);
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#101a28]">
      <CaveBackdrop className="pointer-events-none absolute inset-0 h-full w-full opacity-80" />
      <StoneGate className="pointer-events-none absolute right-2 bottom-0 h-40 w-36 opacity-90 sm:right-8 sm:h-52 sm:w-44" />
      <CatExplorer className="pointer-events-none absolute right-28 bottom-1 h-24 w-24 sm:right-48 sm:h-32 sm:w-32" />
      {/* Readability: a dark wash behind the text, fading out over the art. */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0e1522] via-[#0e1522]/80 to-transparent sm:bg-gradient-to-r sm:via-[#0e1522]/85" aria-hidden />
      <div className="relative p-5 pb-28 sm:p-7 sm:pb-8 sm:pr-72">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm">
            <span className="rounded-full border border-[var(--gold)]/50 px-2 py-0.5 font-semibold text-[var(--gold)]">{fmt(Q.level, { n: level.level })}</span>
            <span className="ml-2 text-text">{Q.ranks[rank]}</span>
          </p>
          {menu}
        </div>
        <h1 className="mt-3 text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">{Q[greeting(new Date().getHours())]}</h1>
        <p className="mt-1 text-sm text-muted">{Q.heroSub}</p>
        <div className="mt-4 max-w-sm">
          <div className="flex justify-between text-xs text-muted tabular-nums">
            <span>EXP {fmt(Q.expLine, { into: n(level.into), need: n(level.need) }).replace(" EXP", "")}</span>
            <span>{fmt(Q.toNext, { n: n(level.need - level.into) })}</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={level.need} aria-valuenow={level.into} aria-label="EXP">
            <div className="h-full rounded-full bg-gradient-to-r from-[var(--mist)] to-[var(--gold)] transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-2 flex flex-wrap gap-1.5 text-xs">
            {today.total > 0 && <span className="rounded-full bg-[var(--success)]/15 px-2 py-0.5 text-[var(--success)] tabular-nums">{fmt(Q.todayExp, { n: n(today.total) })}</span>}
            {streak.days > 0 && <span className="rounded-full bg-white/10 px-2 py-0.5 tabular-nums">{Q.statStreak} {fmt(Q.days, { n: streak.days })}</span>}
            {player.skills.length > 1 &&
              player.skills.map((s) => (
                <span key={s.languageId} className="rounded-full bg-white/10 px-2 py-0.5 tabular-nums">
                  {fmt(Q.skill, { name: languages.find((l) => l.id === s.languageId)?.name ?? s.languageId, n: s.level.level })}
                </span>
              ))}
          </p>
        </div>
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
  secondary?: { href: string; label: string };
}

/** The one gold button on the screen. */
export function QuestCard({ quest, quickHref }: { quest: Quest | null; quickHref: string }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  const comeback = quest && quest.eyebrow !== "main";
  return (
    <section className="relative rounded-3xl border border-[var(--gold)]/45 bg-gradient-to-b from-[#1b2737] to-[#141d2a] p-5 shadow-[0_0_30px_-12px_rgba(235,201,143,0.45)] sm:p-6">
      <p className="flex flex-wrap items-center gap-x-2 text-sm">
        {comeback ? <RotateCcw className="size-4 text-[var(--gold)]" aria-hidden /> : <Feather className="size-4 text-[var(--gold)]" aria-hidden />}
        <span className="font-semibold text-[var(--gold)]">{quest?.eyebrow === "recover" ? Q.recoverQuest : quest?.eyebrow === "welcome" ? Q.welcomeQuest : Q.mainQuest}</span>
        {quest?.regionName && <span className="text-muted">{quest.regionName}</span>}
      </p>
      {quest ? (
        <>
          <h2 className="mt-2 text-xl leading-snug font-semibold sm:text-2xl">{quest.title}</h2>
          <p className="mt-1 text-sm text-muted">{quest.body}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm text-muted">
              <Clock className="size-4" aria-hidden />
              {fmt(Q.aboutMinutes, { n: quest.minutes })}
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm text-muted">
              <Zap className="size-4 text-[var(--gold)]" aria-hidden />
              {Q.expByAnswers}
            </span>
            <Link
              href={comeback ? quickHref : quest.href}
              className="ml-auto inline-flex h-12 w-full items-center justify-center gap-1 rounded-xl bg-primary px-6 text-base font-semibold text-on-primary shadow-sm transition-transform duration-100 hover:brightness-105 active:scale-[0.97] sm:w-auto"
            >
              {comeback ? Q.start5 : Q.startQuest}
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap justify-end gap-x-4 gap-y-1 text-sm">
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
    </section>
  );
}

/** Recent cards: the word and its meaning first, the frame and sigil second. */
export function RecentCards({ cards, mastery }: { cards: Vocabulary[]; mastery: Map<string, CardMastery> }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between">
        <h2 className="flex items-center gap-2 font-semibold">
          <Sparkles className="size-4 text-[var(--gold)]" aria-hidden />
          {Q.recentCards}
        </h2>
        <Link href="/collection/" className="text-sm text-muted hover:text-text">
          {Q.seeAll} ›
        </Link>
      </div>
      {cards.length === 0 ? (
        <p className="rounded-2xl border border-white/10 p-4 text-sm text-muted">{Q.noCardsYet}</p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {cards.map((c) => {
            const m = mastery.get(c.id);
            const stage = m?.stage ?? "encountered";
            const s = m?.scores;
            const avg = s ? Math.round((s.recognition + s.recall + s.application + s.retention) / 4) : 0;
            return (
              <Link
                key={c.id}
                href="/collection/"
                className="group relative flex min-w-0 flex-col rounded-2xl border border-white/10 bg-gradient-to-b from-[#1c2a3a] to-[#131c28] p-3 transition-transform duration-100 hover:border-[var(--gold)]/40 active:scale-[0.98]"
              >
                <StageSigil stage={stage} className="absolute top-2.5 right-2.5 size-6" />
                <span className={`pr-7 font-semibold break-words ${c.word.length > 9 ? "text-base" : "text-lg"}`}>{c.word}</span>
                <span className="text-sm text-muted">{c.translation}</span>
                <span className="mt-2">
                  <StageLabel stage={stage} />
                </span>
                <span className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                  <span className="block h-full rounded-full bg-[var(--success)]" style={{ width: `${avg}%` }} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function TodayTile({ verified, total, due }: { verified: number; total: number; due: number }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  return (
    <section className="grid grid-cols-2 gap-2">
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-xs text-muted">{Q.todayProgress}</p>
        <p className="mt-1 text-lg font-semibold tabular-nums">{fmt(Q.tasksDone, { n: verified, total })}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-[var(--mist)]" style={{ width: `${total ? (verified / total) * 100 : 0}%` }} />
        </div>
      </div>
      <Link href="/review/?start=due" className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-transform duration-100 hover:border-white/20 active:scale-[0.98]">
        <p className="flex items-center gap-1.5 text-xs text-muted">
          <Layers className="size-3.5" aria-hidden />
          {Q.toReview}
        </p>
        <p className="mt-1 text-lg font-semibold tabular-nums">{fmt(Q.reviewCards, { n: due })}</p>
      </Link>
    </section>
  );
}

/** Regions as a lit path: the open one glows, the rest wait behind locks. */
export function WorldMini({ cleared }: { cleared: Set<string> }) {
  const { t } = useI18n();
  return (
    <Link href="/world/" className="block rounded-3xl border border-white/10 bg-white/[0.03] p-5 transition-transform duration-100 hover:border-white/20 active:scale-[0.99]">
      <h2 className="flex items-center justify-between font-semibold">
        {t.learn.quest.worldMap}
        <ChevronRight className="size-4 text-muted" aria-hidden />
      </h2>
      <ol className="mt-4 flex items-start justify-between gap-2">
        {REGIONS.map((r, i) => (
          <li key={r.id} className="relative flex flex-1 flex-col items-center text-center">
            {i > 0 && <span className="absolute top-5 right-1/2 w-full border-t border-dashed border-white/20" aria-hidden />}
            <span
              className={`relative z-10 flex size-10 items-center justify-center rounded-full border ${
                r.available ? "border-[var(--gold)] bg-[#2a2516] text-[var(--gold)] shadow-[0_0_16px_-2px_rgba(235,201,143,0.6)]" : "border-white/15 bg-[#121a26] text-muted"
              }`}
            >
              {r.available ? cleared.has(r.bossId ?? "") ? <Check className="size-5" aria-hidden /> : <Sparkles className="size-5" aria-hidden /> : <Lock className="size-4" aria-hidden />}
            </span>
            <span className={`mt-1.5 text-xs ${r.available ? "text-text" : "text-muted"}`}>{r.name}</span>
          </li>
        ))}
      </ol>
    </Link>
  );
}

/** Secondary: what the boss still needs, with a way to go and get it (never a dead, disabled button). */
export function BossPanel({ boss, theme, region }: { boss: BossDef; theme: ThemeDef; region: RegionState }) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  const G = t.learn.game;
  const rows = region.gate.requirements.filter((r) => r.key !== "deck");
  const labels = { collect: G.reqCollect, trained: G.reqTrained, skilled: G.reqSkilled, deck: G.reqDeck };
  const collectMet = rows[0]?.met;
  const action = region.gate.open
    ? { href: `/boss/?id=${boss.id}`, label: Q.bossReady }
    : collectMet
      ? { href: `/train/?theme=${theme.id}`, label: Q.bossTrainMissing }
      : { href: "/world/", label: Q.bossDiscoverMissing };
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5">
      <GuardianArt className="pointer-events-none absolute -top-2 -right-3 h-32 w-24 opacity-60" />
      <p className="text-xs text-muted">{Q.regionBoss}</p>
      <h2 className="mt-0.5 text-lg font-semibold">{boss.nameZh}</h2>
      <p className="text-xs text-muted">{boss.name}</p>
      <p className="mt-4 text-xs font-medium text-muted">{Q.bossConditions}</p>
      <ul className="mt-1 divide-y divide-white/5 text-sm">
        {rows.map((r) => (
          <li key={r.key} className="flex items-center gap-2 py-2">
            {r.met ? <Check className="size-4 text-[var(--success)]" aria-label="✓" /> : <Circle className="size-4 text-muted" aria-hidden />}
            <span className="flex-1">{labels[r.key]}</span>
            <span className="tabular-nums">
              {r.have} / {r.need}
            </span>
          </li>
        ))}
      </ul>
      <Link
        href={action.href}
        className="mt-3 flex h-11 items-center justify-center rounded-xl border border-white/15 text-sm font-medium transition-transform duration-100 hover:border-[var(--gold)]/50 active:scale-[0.98]"
      >
        {action.label}
      </Link>
    </section>
  );
}

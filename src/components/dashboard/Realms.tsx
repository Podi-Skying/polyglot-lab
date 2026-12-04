"use client";

import Link from "next/link";
import { openPortal } from "@/components/fx/PortalTransition";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { useHallText } from "@/components/english/text";
import { LEVEL_UP_EVENT } from "@/components/fx/LevelUpWatcher";
import { ChevronRight, Clock, Flame, Settings, Swords, Target, Zap } from "lucide-react";
import type { ProficiencyRecord } from "@/types";
import { fmt, useI18n } from "@/i18n";
import type { PlayerProgress } from "@/lib/game/progress";
import type { PlacementEstimate } from "@/lib/game/proficiency";
import { art } from "@/components/game/Art";
import { OrnateFrame } from "@/components/game/Ornament";
import { SinMedallion } from "@/components/game/SinMedallion";
import type { SinDef } from "@/data/realms";
import type { Quest } from "./Adventure";

/** Character name, character level and EXP. Game progress only: no language level appears here. */
export function HomeHeader({ player, name, menu }: { player: PlayerProgress; name: string; menu?: React.ReactNode }) {
  const { t, locale } = useI18n();
  const H = t.learn.home;
  const Q = t.learn.quest;
  const { level, rank, today, streak } = player;
  const n = (v: number) => v.toLocaleString(locale);
  const pct = Math.min(100, Math.round((level.into / level.need) * 100));
  const toNext = fmt(Q.toNext, { n: n(level.need - level.into) });
  // On a genuine level-up (the watcher's event), the badge's seal and the EXP-bar sweep play once.
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    const on = () => setFlash(Date.now());
    window.addEventListener(LEVEL_UP_EVENT, on);
    return () => window.removeEventListener(LEVEL_UP_EVENT, on);
  }, []);
  return (
    <header className={`flex items-center gap-3 sm:gap-4 ${flash ? "home-levelup" : ""}`} key={flash || undefined}>
      <span className="relative shrink-0">
        {flash > 0 && (
          <svg className="home-levelup__seal" viewBox="-50 -50 100 100" aria-hidden>
            <circle r="44" />
            <circle r="36" className="thin" />
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} transform={`rotate(${i * 30}) translate(0 -44)`} d="M0 -3 L2 0 L0 3 L-2 0Z" />
            ))}
          </svg>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("avatar-cat")} alt="" className="relative size-14 rounded-full border border-[var(--gold)]/60 bg-[#0e1522] object-cover shadow-[0_0_18px_-6px_rgba(235,201,143,0.8)] sm:size-16" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <span className="font-display truncate text-xl text-text">{name}</span>
          <span className="text-sm text-[var(--gold)] tabular-nums" title={H.characterHint}>
            {fmt(H.characterLevel, { n: level.level })} · {Q.ranks[rank]}
          </span>
        </p>
        <div className="mt-1.5 flex items-center gap-3">
          <div className="home-levelup__bar relative h-2 flex-1 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/5" role="progressbar" aria-valuemin={0} aria-valuemax={level.need} aria-valuenow={level.into} aria-label={`EXP · ${toNext}`}>
            <div className="h-full rounded-full bg-gradient-to-r from-[#6f8fd8] via-[var(--mist)] to-[#cfe4f5] transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${Math.max(pct, 2)}%` }} />
          </div>
          <span className="shrink-0 text-xs text-muted tabular-nums">
            EXP {n(level.into)}/{n(level.need)}
          </span>
        </div>
        <p className="mt-1.5 flex flex-wrap gap-x-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Zap className="size-3.5 text-[var(--gold)]" aria-hidden />
            {fmt(Q.todayExp, { n: n(today.total) })}
          </span>
          {streak.days > 0 && (
            <span className="inline-flex items-center gap-1 tabular-nums" title={Q.streakHint}>
              <Flame className="size-3.5 text-[#e8a87c]" aria-hidden />
              {Q.statStreak} {fmt(streak.days === 1 ? Q.day : Q.days, { n: streak.days })}
            </span>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        {menu}
        <Link href="/settings/" aria-label={H.settings} title={H.settings} className="hidden size-11 lg:inline-flex items-center justify-center rounded-full text-text/80 hover:bg-white/5 hover:text-text focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
          <Settings className="size-5" aria-hidden />
        </Link>
      </div>
    </header>
  );
}

export interface LeitnerSummary {
  due: number;
  pending: number;
  /** Cards in Box 1–7 (re-tested cards only). */
  boxes: number[];
}

export interface RealmInfo {
  lang: "en" | "ja";
  href: string;
  self?: ProficiencyRecord;
  exams: ProficiencyRecord[];
  placement?: PlacementEstimate;
  leitner: LeitnerSummary;
  /** Grammar (and, for Japanese, kana and word) progress, each row a way in. */
  workshop?: { grammarDone: number; grammarTotal: number; grammarHref: string; vocab?: number; vocabHref?: string; kana?: boolean };
}


function WorkshopLink({ href, children }: { href?: string; children: ReactNode }) {
  if (!href) return <>{children}</>;
  return (
    <Link href={href} className="underline decoration-white/25 underline-offset-4 hover:text-[var(--primary)] hover:decoration-[var(--primary)]">
      {children} →
    </Link>
  );
}

const QUEST_GLOW: Record<NonNullable<Quest["kind"]>, string> = { review: "#8fc3ff", learn: "#ebc98f", boss: "#b79cf0" };

/**
 * The portal hall: one language world, one way in. The portal glows in the colour of today's step (blue
 * review, gold learning, violet boss), carries its count like a quest marker, and touching it draws you
 * straight into that step. Under it, the step itself; below that, quiet progress. Levels live on the
 * growth page; here only one line points there.
 */
export function RealmCard({ realm, quest, quickHref }: { realm: RealmInfo; quest: Quest | null; quickHref: string }) {
  const { t } = useI18n();
  const portalRef = useRef<HTMLImageElement>(null);
  const H = t.learn.home;
  const Q = t.learn.quest;
  const HG = useHallText();
  const en = realm.lang === "en";
  const href = quest?.href ?? realm.href;
  const enter = (e: ReactMouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    openPortal({ lang: realm.lang, from: portalRef.current, href });
  };
  const glow = QUEST_GLOW[quest?.kind ?? "learn"];
  const titleId = `realm-${realm.lang}`;
  const { leitner } = realm;
  const maxBox = Math.max(1, ...leitner.boxes);
  const placed = leitner.boxes.reduce((a, b) => a + b, 0);
  const level = realm.self ? `${realm.self.framework} ${realm.self.value}` : null;
  return (
    <OrnateFrame tone="soft" className="overflow-hidden p-0">
      <article aria-labelledby={titleId} data-world={realm.lang}>
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-4 sm:px-6 sm:pt-5">
          <h2 id={titleId} className="font-display text-lg leading-tight text-text sm:text-xl" lang="en">
            {en ? H.enRealm : H.jaRealm}
            <span className="ml-2 font-sans text-sm text-text/70" lang={en ? undefined : "ja"}>
              {en ? H.enRealmSub : H.jaRealmSub}
            </span>
          </h2>
          <Link href="/stats/" className="inline-flex min-h-11 items-center text-sm text-muted hover:text-text">
            {level ? fmt(H.levelLine, { level }) : H.levelUnset} →
          </Link>
        </header>

        {/* The way in. */}
        <section aria-labelledby="main-quest" className="flex flex-col items-center px-4 pb-6 text-center sm:px-8" style={{ ["--quest" as string]: glow }}>
          <Link
            href={href}
            onClick={enter}
            aria-label={quest ? `${H.enterStart} · ${quest.title}` : H.enterStart}
            className="realm-portal realm-portal--hero relative mt-1 rounded-[2rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)]"
          >
            <span aria-hidden className="realm-portal__aura" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={portalRef} src={art(en ? "portal-en" : "portal-ja")} alt="" className="relative h-44 w-36 object-contain sm:h-56 sm:w-44" />
            {quest && (
              <span aria-hidden className="realm-portal__badge">
                {quest.count ?? "!"}
              </span>
            )}
          </Link>
          <p className="mt-1 text-sm text-[var(--quest)]">{H.touchPortal}</p>
          {quest ? (
            <>
              <h3 id="main-quest" className="mt-3 text-xs tracking-wide text-muted">
                {H.questTitle}
                {quest.regionName && <span className="text-text/70"> · {quest.regionName}</span>}
              </h3>
              <p className="font-display mt-1 text-2xl leading-snug text-text sm:text-3xl">{quest.title}</p>
              <p className="mt-2 max-w-md text-sm text-text/80">{quest.body}</p>
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm text-text/85">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="size-4 text-text/70" aria-hidden />
                  {fmt(Q.aboutMinutes, { n: quest.minutes })}
                </span>
                <span className="inline-flex items-center gap-1.5 tabular-nums" title={Q.expAboutHint}>
                  <Zap className="size-4 fill-[var(--gold)] text-[var(--gold)]" aria-hidden />
                  {fmt(Q.expAbout, { n: quest.exp })}
                </span>
              </p>
            </>
          ) : (
            <p id="main-quest" className="mt-3 text-sm text-text/80">{t.learn.today.nothingNext}</p>
          )}
          <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 text-sm">
            <Link href={quickHref} className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[var(--mist)] hover:bg-white/5">
              <Zap className="size-4" aria-hidden />
              {H.fiveMin}
            </Link>
            {quest?.secondary && (
              <Link href={quest.secondary.href} className="inline-flex min-h-11 items-center rounded-full px-3 text-[var(--mist)] hover:bg-white/5">
                {quest.secondary.label}
              </Link>
            )}
          </p>
        </section>

        {/* Quiet progress: the workshop or hall, and the seven boxes. */}
        <div className="grid gap-4 border-t border-white/10 p-4 sm:grid-cols-2 sm:p-5">
          {realm.workshop && (
            <section aria-label={H.workshopTitle}>
              <h3 className="text-xs font-semibold tracking-wide text-muted">{en ? HG.title : H.workshopTitle}</h3>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                {realm.workshop.kana && (
                  <>
                    <dt className="text-text/70">{H.kana}</dt>
                    <dd className="text-muted">{H.kanaSoon}</dd>
                  </>
                )}
                {realm.workshop.vocab !== undefined && (
                  <>
                    <dt className="text-text/70">{H.vocab}</dt>
                    <dd className="tabular-nums">
                      <WorkshopLink href={realm.workshop.vocabHref}>{fmt(H.vocabCount, { n: realm.workshop.vocab })}</WorkshopLink>
                    </dd>
                  </>
                )}
                <dt className="text-text/70">{H.grammar}</dt>
                <dd className="tabular-nums">
                  <WorkshopLink href={realm.workshop.grammarHref}>{fmt(H.grammarCount, { n: realm.workshop.grammarDone, total: realm.workshop.grammarTotal })}</WorkshopLink>
                </dd>
              </dl>
            </section>
          )}
          <section aria-label={H.leitnerTitle}>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wide text-muted">{H.leitnerTitle}</h3>
              <p className={`text-sm font-medium tabular-nums ${leitner.due ? "text-[var(--gold)]" : "text-text/70"}`}>{leitner.due ? fmt(H.dueToday, { n: leitner.due }) : H.nothingDue}</p>
            </div>
            {placed > 0 ? (
              <ol className="mt-2 flex h-12 items-end gap-1" aria-label={H.boxes}>
                {leitner.boxes.map((n, i) => (
                  <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-0.5" aria-label={fmt(H.boxLabel, { b: i + 1, n })}>
                    <span aria-hidden className="w-full rounded-t-sm bg-[var(--mist)]" style={{ height: `${(n / maxBox) * 70}%`, minHeight: n ? 3 : 1, opacity: 0.35 + (i / 6) * 0.65 }} />
                    <span aria-hidden className="text-xs leading-none text-muted tabular-nums">
                      {i + 1}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1 text-sm text-muted">{H.noCards}</p>
            )}
            {leitner.pending > 0 && <p className="mt-1.5 text-xs text-muted tabular-nums">{fmt(H.pending, { n: leitner.pending })}</p>}
          </section>
        </div>
      </article>
    </OrnateFrame>
  );
}

export interface WorldRow {
  key: string;
  name: string;
  sin?: SinDef;
  cards: number;
  explored: boolean;
  boss: "cleared" | "open" | "locked" | "notBuilt";
  /** Gate progress shown as text, e.g. "10/10 · Lv.3+ 2/5". */
  progress?: string;
  href: string;
}

/** Regions explored and still locked, cards collected, each region's boss and the next goal. */
export function WorldProgress({ rows, collected, next }: { rows: WorldRow[]; collected: number; next: { label: string; href: string } }) {
  const { t } = useI18n();
  const H = t.learn.home;
  const explored = rows.filter((r) => r.explored).length;
  const bossText = { cleared: H.bossCleared, open: H.bossOpen, locked: H.bossLocked, notBuilt: H.bossNotBuilt };
  return (
    <OrnateFrame tone="soft" className="p-5">
      <section aria-labelledby="world-progress">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="world-progress" className="font-display text-xl text-text">
            {H.worldTitle}
          </h2>
          <p className="flex flex-wrap gap-x-3 text-sm text-muted tabular-nums">
            <span>{fmt(H.explored, { n: explored })}</span>
            <span>{fmt(H.locked, { n: rows.length - explored })}</span>
            <span>{fmt(H.collected, { n: collected })}</span>
          </p>
        </div>
        <Link href={next.href} className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/[0.06] px-4 py-2 transition-colors hover:bg-[var(--gold)]/[0.12] focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
          <Target className="size-5 shrink-0 text-[var(--gold)]" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-muted">{H.nextGoal}</span>
            <span className="block text-sm text-text">{next.label}</span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
        </Link>
        <ul className="mt-3 grid gap-1 sm:grid-cols-2">
          {rows.map((r) => (
            <li key={r.key}>
              <Link href={r.href} className={`flex min-h-12 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-[var(--gold)] ${r.explored ? "" : "opacity-60"}`}>
                {r.sin ? <SinMedallion sin={r.sin} dim={!r.explored} className="size-9 shrink-0 text-sm" /> : <Swords className="size-9 shrink-0 rounded-full border border-[var(--gold)]/50 p-2 text-[var(--gold)]" aria-hidden />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-text">{r.name}</span>
                  <span className="block truncate text-xs text-muted tabular-nums">
                    {fmt(H.collected, { n: r.cards })}
                    {r.progress ? ` · ${r.progress}` : ""}
                  </span>
                </span>
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs ${r.boss === "cleared" ? "border-[var(--success)]/60 text-[var(--success)]" : r.boss === "open" ? "border-[var(--gold)]/60 text-[var(--gold)]" : "border-white/15 text-muted"}`}>
                  {bossText[r.boss]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </OrnateFrame>
  );
}

"use client";

import Link from "next/link";
import { openPortal } from "@/components/fx/PortalTransition";
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { useHallText } from "@/components/english/text";
import { LEVEL_UP_EVENT } from "@/components/fx/LevelUpWatcher";
import { Check, ChevronRight, Clock, Flame, Moon, ScrollText, Settings, Swords, Target, Zap } from "lucide-react";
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
/** The rest state: quiet moonlight instead of a call to act. */
const MOON = "#cdd6e6";

export interface SideQuest {
  kind: "grammar" | "sleep" | "boss";
  title: string;
  detail: string;
  href: string;
}

const SIDE_ICON = { grammar: ScrollText, sleep: Moon, boss: Swords } as const;
const SIDE_TONE = { grammar: "#ebc98f", sleep: "#9fb4d8", boss: "#b79cf0" } as const;

/** Remembered when the portal is entered, so coming home can show what the trip earned. */
const TRIP_KEY = "pl-portal-trip";
interface Trip {
  lang: string;
  day: string;
  exp: number;
}

/**
 * Coming back from a quest: when today's EXP grew since the portal was entered, the portal shows a check
 * and the EXP gained, once; the next quest's glow then comes up. Returns the EXP gained while it shows.
 */
function useTripReturn(lang: string, today: string, todayExp: number): number {
  const [gain, setGain] = useState(0);
  useEffect(() => {
    let trip: Trip | null = null;
    try {
      trip = JSON.parse(sessionStorage.getItem(TRIP_KEY) ?? "null");
    } catch {
      trip = null;
    }
    if (!trip || trip.lang !== lang) return;
    sessionStorage.removeItem(TRIP_KEY);
    if (trip.day !== today || todayExp <= trip.exp) return;
    setGain(todayExp - trip.exp);
    const id = window.setTimeout(() => setGain(0), 2600);
    return () => window.clearTimeout(id);
    // Read once, when home opens with today's EXP known.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return gain;
}

/**
 * The portal hall: one language world, one way in. The portal glows in the colour of today's step (blue
 * review, gold learning, violet boss), carries its count like a quest marker, and touching it draws you
 * straight into that step. Under it, the step itself and up to three side quests; below that, the Memory
 * Tower. With nothing left today the portal rests in moonlight. Levels live on the growth page.
 */
export function RealmCard({
  realm,
  quest,
  quickHref,
  side = [],
  todayExp = 0,
  today = "",
  tomorrowDue = 0,
}: {
  realm: RealmInfo;
  quest: Quest | null;
  quickHref: string;
  side?: SideQuest[];
  todayExp?: number;
  today?: string;
  tomorrowDue?: number;
}) {
  const { t } = useI18n();
  const portalRef = useRef<HTMLImageElement>(null);
  const H = t.learn.home;
  const Q = t.learn.quest;
  const HG = useHallText();
  const en = realm.lang === "en";
  const href = quest?.href ?? realm.href;
  const gain = useTripReturn(realm.lang, today, todayExp);
  const resting = !quest;
  const enter = (e: ReactMouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    try {
      sessionStorage.setItem(TRIP_KEY, JSON.stringify({ lang: realm.lang, day: today, exp: todayExp } satisfies Trip));
    } catch {
      /* private mode: no return feedback */
    }
    openPortal({ lang: realm.lang, from: portalRef.current, href });
  };
  const glow = resting ? MOON : QUEST_GLOW[quest?.kind ?? "learn"];
  const titleId = `realm-${realm.lang}`;
  const level = realm.self ? `${realm.self.framework} ${realm.self.value}` : null;
  // Grammar appears once: as a side quest when there is one, otherwise in the workshop list.
  const grammarSide = side.some((x) => x.kind === "grammar");
  const workshop = realm.workshop && (!grammarSide || realm.workshop.kana || realm.workshop.vocab !== undefined) ? realm.workshop : undefined;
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
            className={`realm-portal realm-portal--hero relative mt-1 rounded-[2rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--gold)] ${gain ? "realm-portal--done" : ""} ${resting ? "realm-portal--rest" : ""}`}
          >
            <span aria-hidden className="realm-portal__aura" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={portalRef} src={art(en ? "portal-en" : "portal-ja")} alt="" className="realm-portal__img relative h-44 w-36 object-contain sm:h-56 sm:w-44" />
            {gain > 0 ? (
              <span aria-hidden className="realm-portal__badge realm-portal__badge--done">
                <Check className="size-5" strokeWidth={3} />
              </span>
            ) : (
              quest && (
                <span aria-hidden className="realm-portal__badge">
                  {quest.count ?? "!"}
                </span>
              )
            )}
            {gain > 0 && (
              <span aria-hidden className="realm-portal__gain">
                +{gain} EXP
              </span>
            )}
          </Link>
          {gain > 0 && (
            <p role="status" className="sr-only">
              {H.questDone} · +{gain} EXP
            </p>
          )}
          {resting ? (
            <>
              <p id="main-quest" className="font-display mt-3 text-xl leading-snug text-text sm:text-2xl">
                {H.restTitle}
              </p>
              <p className="mt-2 text-sm text-muted tabular-nums">{tomorrowDue ? fmt(H.restTomorrow, { n: tomorrowDue }) : H.restNone}</p>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-[var(--quest)]">{gain ? H.questDone : H.touchPortal}</p>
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

        {side.length > 0 && (
          <section aria-label={H.sideTitle} className="border-t border-white/10 px-4 py-4 sm:px-5">
            <h3 className="sr-only">{H.sideTitle}</h3>
            <ul className={`grid gap-2 ${side.length === 1 ? "" : side.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
              {side.map((x) => {
                const Icon = SIDE_ICON[x.kind];
                return (
                  <li key={x.kind}>
                    <Link
                      href={x.href}
                      className="side-quest flex min-h-14 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--gold)]"
                      style={{ ["--side" as string]: SIDE_TONE[x.kind] }}
                    >
                      <Icon className="size-5 shrink-0 text-[var(--side)]" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-text">{x.title}</span>
                        <span className="block truncate text-xs text-muted tabular-nums">{x.detail}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Quiet progress: the workshop or hall, and the Memory Tower. */}
        <div className={`grid gap-4 border-t border-white/10 p-4 sm:p-5 ${workshop ? "sm:grid-cols-2" : ""}`}>
          {workshop && (
            <section aria-label={H.workshopTitle}>
              <h3 className="text-xs font-semibold tracking-wide text-muted">{en ? HG.title : H.workshopTitle}</h3>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                {workshop.kana && (
                  <>
                    <dt className="text-text/70">{H.kana}</dt>
                    <dd className="text-muted">{H.kanaSoon}</dd>
                  </>
                )}
                {workshop.vocab !== undefined && (
                  <>
                    <dt className="text-text/70">{H.vocab}</dt>
                    <dd className="tabular-nums">
                      <WorkshopLink href={workshop.vocabHref}>{fmt(H.vocabCount, { n: workshop.vocab })}</WorkshopLink>
                    </dd>
                  </>
                )}
                {!grammarSide && (
                  <>
                    <dt className="text-text/70">{H.grammar}</dt>
                    <dd className="tabular-nums">
                      <WorkshopLink href={workshop.grammarHref}>{fmt(H.grammarCount, { n: workshop.grammarDone, total: workshop.grammarTotal })}</WorkshopLink>
                    </dd>
                  </>
                )}
              </dl>
            </section>
          )}
          <MemoryTower leitner={realm.leitner} href={en ? "/collection/" : (realm.workshop?.vocabHref ?? "/grammar/words/")} showPending={!en} />
        </div>
      </article>
    </OrnateFrame>
  );
}

/**
 * The seven Leitner boxes as a seven-floor tower: Box 1 at the base, Box 7 at the top. Each floor glows
 * by how many cards live there. Touching it opens the card album.
 */
function MemoryTower({ leitner, href, showPending }: { leitner: LeitnerSummary; href: string; showPending: boolean }) {
  const { t } = useI18n();
  const H = t.learn.home;
  const max = Math.max(1, ...leitner.boxes);
  const placed = leitner.boxes.reduce((a, b) => a + b, 0);
  const floors = leitner.boxes.map((n, i) => ({ n, b: i + 1 })).reverse();
  return (
    <section aria-label={H.towerTitle}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold tracking-wide text-muted">{H.towerTitle}</h3>
        <p className={`text-sm font-medium tabular-nums ${leitner.due ? "text-[var(--gold)]" : "text-text/70"}`}>{leitner.due ? fmt(H.dueToday, { n: leitner.due }) : H.nothingDue}</p>
      </div>
      {placed > 0 ? (
        <Link href={href} aria-label={`${H.towerTitle} · ${H.towerOpen}`} className="memory-tower mt-2 flex items-end gap-3 rounded-xl px-1 py-1 focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
          <ol className="flex w-24 shrink-0 flex-col items-center gap-[3px]" aria-hidden>
            <li className="memory-tower__spire" />
            {floors.map(({ n, b }) => {
              const lit = n / max;
              return (
                <li
                  key={b}
                  className="memory-tower__floor"
                  title={fmt(H.towerFloor, { b, n })}
                  style={{ width: `${56 + (7 - b) * 7}%`, ["--lit" as string]: n ? 0.22 + lit * 0.78 : 0.06 }}
                />
              );
            })}
          </ol>
          <span className="min-w-0 flex-1">
            <ul className="space-y-0.5 text-xs text-text/80 tabular-nums">
              {floors
                .filter(({ n }) => n > 0)
                .map(({ n, b }) => (
                  <li key={b}>{fmt(H.towerFloor, { b, n })}</li>
                ))}
            </ul>
            <span className="mt-1.5 inline-flex items-center gap-0.5 text-xs text-[var(--mist)]">
              {H.towerOpen}
              <ChevronRight className="size-3.5" aria-hidden />
            </span>
          </span>
        </Link>
      ) : (
        <p className="mt-1 text-sm text-muted">{H.noCards}</p>
      )}
      {showPending && leitner.pending > 0 && <p className="mt-1.5 text-xs text-muted tabular-nums">{fmt(H.pending, { n: leitner.pending })}</p>}
    </section>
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
export function WorldProgress({ rows, collected, next }: { rows: WorldRow[]; collected: number; next?: { label: string; href: string } }) {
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
        {next && (
          <Link href={next.href} className="mt-3 flex min-h-12 items-center gap-3 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/[0.06] px-4 py-2 transition-colors hover:bg-[var(--gold)]/[0.12] focus-visible:outline-2 focus-visible:outline-[var(--gold)]">
            <Target className="size-5 shrink-0 text-[var(--gold)]" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-muted">{H.nextGoal}</span>
              <span className="block text-sm text-text">{next.label}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
          </Link>
        )}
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

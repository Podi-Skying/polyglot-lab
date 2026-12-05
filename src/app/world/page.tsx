"use client";

import { Loading } from "@/components/ui/Loading";
import { fx } from "@/lib/fx";
import { SinAura, type SinElement } from "@/components/fx/SinAura";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { BookMarked, Castle, Footprints, Home, Library, Lock, Sparkles, Swords, Tent, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { art, CatExplorer } from "@/components/game/Art";
import { BOSSES, DISCOVERY_BATCH, REGIONS, SIN_GATE, themeById, type SinDef } from "@/data/realms";
import { discoverCards } from "@/lib/db/cards";
import { regionState, type RegionNode } from "@/lib/cards/region";
import { sinStates } from "@/lib/cards/sins";
import { SinMedallion } from "@/components/game/SinMedallion";
import { CardTile, RealmFrame, realmPrimary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";
import { useNames } from "@/lib/names";
import { useHallText } from "@/components/english/text";
import { EG_POINTS, isEnglishGrammarId } from "@/data/englishGrammar";
import { dueEnglishGrammar, egLearned } from "@/lib/english/grammar";
import { useArchiveInfo, useArchiveText } from "@/components/game/ArchiveLandmark";

/** The map's own words, in the interface language. */
const TEXT = {
  "zh-Hant": { hint: "點地圖上的地點看看", close: "關閉", here: "你在這裡", mist: "迷霧森林", town: "出發的小鎮", townBody: "今天的主要任務從這裡開始。", townGo: "回到今日探索", sea: "七宗罪之海", hollow: "被濃霧蓋住的森林，還沒有人走進去過。" },
  en: { hint: "Tap a place on the map", close: "Close", here: "You are here", mist: "The Misty Forest", town: "The starting town", townBody: "Today's main quest starts here.", townGo: "Back to today's quest", sea: "The Sea of Seven Sins", hollow: "A forest under thick fog. Nobody has gone in yet." },
} as const;

/**
 * The world map is a night sky of separate floating islands, each its own painting, laid out on a tall
 * stage that has no frame of its own, so the islands float over the page's backdrop. Each place is
 * [x, y, width] in % of the stage's width and height (the stage is STAGE_H times as tall as wide):
 * the town at the top, the Grammar Hall and the Archive either side, the Forgotten Cavern's four places
 * in the middle (the guardian's cave, the crystal cave, the training grounds and the camp), the fogged
 * forest, and the sealed gate of the seven sins at the bottom.
 */
const STAGE_H = 1.6;
const AT = {
  town: [50, 12, 36, "land-town"],
  hall: [18, 27, 31, "land-hall"],
  archive: [82, 27, 31, "island-archive"],
  gate: [50, 38, 30, "island-cavern"],
  discovery: [17, 51, 28, "land-discovery"],
  training: [83, 51, 28, "land-training"],
  rest: [50, 58.5, 28, "land-rest"],
  hollow: [16, 69, 26, "island-hollow"],
  seven: [50, 82, 44, "land-seven"],
} as const satisfies Record<string, readonly [number, number, number, string]>;
const place = (k: keyof typeof AT) => ({ x: AT[k][0], y: AT[k][1], w: AT[k][2], art: AT[k][3] as string });

/** The seven sin islands float in the open sky around the sealed gate. */
const ISLE_W = 17;
const ISLES: Record<SinDef["id"], [number, number]> = {
  lust: [86, 67],
  envy: [89, 81],
  wrath: [11, 83],
  pride: [10, 95],
  sloth: [90, 95],
  greed: [27, 98],
  gluttony: [73, 98],
};

/** The glowing trails between places, drawn under the islands. */
const TRAILS: [keyof typeof AT, keyof typeof AT, number, boolean?][] = [
  ["town", "hall", -8],
  ["town", "archive", 8],
  ["hall", "gate", 5],
  ["archive", "gate", -5],
  ["gate", "discovery", 6],
  ["gate", "training", -6],
  ["discovery", "rest", -4],
  ["training", "rest", 4],
  ["discovery", "hollow", 3, true],
  ["rest", "seven", 0],
];
/** A soft curve from a to b in the stage's own units (width 100, height 100 * STAGE_H), bowed by `bend`. */
function trail(a: keyof typeof AT, b: keyof typeof AT, bend: number) {
  const [x1, y1] = [AT[a][0], AT[a][1] * STAGE_H];
  const [x2, y2] = [AT[b][0], AT[b][1] * STAGE_H];
  const [mx, my] = [(x1 + x2) / 2, (y1 + y2) / 2];
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [cx, cy] = [mx + (-(y2 - y1) / len) * bend, my + ((x2 - x1) / len) * bend];
  return `M${x1} ${y1} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2} ${y2}`;
}

type Spot = {
  id: string;
  x: number;
  y: number;
  label: string;
  /** A small picture on the name plate. */
  icon?: ReactNode;
  /** The island's painting and its width in % of the stage. */
  art: string;
  w: number;
  /** One of the seven small sin islands. */
  isle?: boolean;
  locked?: boolean;
  dim?: boolean;
  /** Something waits there: a soft gold pulse. */
  call?: boolean;
  badge?: number;
  panel: ReactNode;
};

export default function WorldPage() {
  const { t, locale } = useI18n();
  const M = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const N = useNames();
  const G = t.learn.game;
  const HG = useHallText();
  const A = useArchiveText();
  const archive = useArchiveInfo();
  const { data, today, english, dueIds } = useGameData();
  const [found, setFound] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const popRef = useRef<HTMLDivElement>(null);
  // Picking a place opens its card beside it (a sheet on phones); picking it again closes it.
  const pick = (id: string) => setPicked((p) => (p === id ? null : id));
  useEffect(() => {
    if (!picked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPicked(null);
    };
    // A tap anywhere outside the card closes it; a tap on another place is that place's own click.
    const onDown = (e: PointerEvent) => {
      const el = e.target as Element | null;
      if (!el || popRef.current?.contains(el) || el.closest(".wm__spot")) return;
      setPicked(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [picked]);
  // New cards are dealt where you can see them.
  const revealRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }, []);

  if (!data) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  const spots: Spot[] = [];
  let here = "town";

  spots.push({
    id: "town",
    ...place("town"),
    label: M.town,
    icon: <Home className="size-3.5 shrink-0" aria-hidden />,
    panel: (
      <Panel title={M.town} body={M.townBody}>
        <Link href="/" className={nodeLink}>
          {M.townGo}
        </Link>
      </Panel>
    ),
  });

  // The Grammar Hall: the English realm's grammar, beside its word regions.
  {
    const eg = data.cardAttempts.filter((a) => isEnglishGrammarId(a.cardId));
    const dueN = dueEnglishGrammar(eg, today).length;
    spots.push({
      id: "hall",
      ...place("hall"),
      label: HG.entryTitle,
      icon: <BookMarked className="size-3.5 shrink-0" aria-hidden />,
      call: dueN > 0,
      badge: dueN,
      panel: (
        <Panel title={HG.entryTitle} body={fmt(HG.entryBody, { done: egLearned(eg).size, total: EG_POINTS.length })} note={dueN > 0 ? fmt(HG.due, { n: dueN }) : undefined}>
          <Link href="/english-grammar/" className={dueN > 0 ? realmPrimary : nodeLink}>
            {HG.entryTitle} ›
          </Link>
        </Panel>
      ),
    });
  }

  spots.push({
    id: "archive",
    ...place("archive"),
    label: A.title,
    icon: <Library className="size-3.5 shrink-0" aria-hidden />,
    panel: (
      <Panel
        title={A.title}
        body={A.body}
        note={archive ? `${archive.active > 0 ? fmt(A.active, { n: archive.active }) : A.none}${archive.last ? ` · ${fmt(A.last, { title: archive.last })}` : ""}` : undefined}
      >
        <Link href="/materials/" className={nodeLink}>
          {A.enter} ›
        </Link>
      </Panel>
    ),
  });

  for (const region of REGIONS) {
    if (!region.available || !region.themeId || !region.bossId) {
      spots.push({
        id: region.id,
        ...place("hollow"),
        label: N.region(region),
        icon: <Lock className="size-3.5 shrink-0" aria-hidden />,
        locked: true,
        panel: <Panel title={N.region(region)} body={`${N.lore(region)} ${M.hollow}`} note={G.comingSoon} />,
      });
      continue;
    }

    const theme = themeById(region.themeId)!;
    const boss = BOSSES.find((b) => b.id === region.bossId)!;
    const { cards, undiscovered, due, mistakes, gate, cleared, recommended } = regionState(theme, boss, data, dueIds, today);
    here = recommended;

    const discover = async () => {
      if (!english) return;
      setBusy(true);
      try {
        const ids = await discoverCards(theme.id, english.id, today);
        setFound(ids);
        setPicked(null);
        // Violet is for rare finds: each newly dealt card gets a short glyph and star motes as it lands.
        ids.forEach((id, i) => window.setTimeout(() => fx.discover(document.querySelector(`[data-fx-card="${CSS.escape(id)}"]`)), 260 + i * 90));
      } finally {
        setBusy(false);
      }
    };

    const where = `${N.region(region)} · ${N.theme(theme)} · ${fmt(G.cards, { n: `${cards.length}/${theme.words.length}` })}`;
    const node = (key: RegionNode, icon: ReactNode, title: string, body: string, action: ReactNode, badge = 0): Spot => ({
      id: key,
      ...place(key),
      label: title,
      icon,
      call: key === recommended,
      badge,
      panel: (
        <Panel kicker={where} title={title} body={body} recommended={key === recommended ? G.recommended : undefined}>
          {action}
        </Panel>
      ),
    });

    spots.push(
      node(
        "discovery",
        <Sparkles className="size-3.5 shrink-0" aria-hidden />,
        G.nodes.discovery,
        undiscovered > 0 ? fmt(G.nodes.discoveryBody, { n: Math.min(DISCOVERY_BATCH, undiscovered) }) : G.nodes.discoveryDone,
        undiscovered > 0 ? (
          <button type="button" onClick={discover} disabled={busy} className={recommended === "discovery" ? realmPrimary : nodeLink}>
            {G.discover}
          </button>
        ) : null,
      ),
      node(
        "training",
        <Footprints className="size-3.5 shrink-0" aria-hidden />,
        G.nodes.training,
        fmt(G.nodes.trainingBody, { n: cards.length }),
        cards.length > 0 ? (
          <Link href={`/train/?theme=${theme.id}`} className={recommended === "training" ? realmPrimary : nodeLink}>
            {G.train}
          </Link>
        ) : null,
      ),
      node(
        "rest",
        <Tent className="size-3.5 shrink-0" aria-hidden />,
        G.nodes.rest,
        due + mistakes > 0 ? fmt(G.nodes.restBody, { n: due, m: mistakes }) : G.nodes.restEmpty,
        due + mistakes > 0 ? (
          <Link href="/review/?start=due" className={recommended === "rest" ? realmPrimary : nodeLink}>
            {t.learn.today.startReview}
          </Link>
        ) : null,
        due + mistakes,
      ),
      node(
        "gate",
        cleared ? <Castle className="size-3.5 shrink-0" aria-hidden /> : <Swords className="size-3.5 shrink-0" aria-hidden />,
        `${G.nodes.gate} · ${N.boss(boss)}`,
        cleared
          ? G.cleared
          : `${G.reqCollect} ${gate.requirements[0].have}/${gate.requirements[0].need} · ${fmt(G.reqTrained, { l: gate.requirements[1].level ?? 0 })} ${gate.requirements[1].have}/${gate.requirements[1].need} · ${fmt(G.reqSkilled, { l: gate.requirements[2].level ?? 0 })} ${gate.requirements[2].have}/${gate.requirements[2].need}`,
        <Link href={`/boss/?id=${boss.id}`} className={recommended === "gate" ? realmPrimary : nodeLink}>
          {G.toGate}
        </Link>,
      ),
    );
    // The boss marker reads better with the guardian's name short.
    spots[spots.length - 1].label = N.boss(boss);
  }

  // The fogged forest: a region still to come, drawn so the map has somewhere left to explore.
  if (!spots.some((s) => s.locked))
    spots.push({
      id: "mist",
      ...place("hollow"),
      label: M.mist,
      icon: <Lock className="size-3.5 shrink-0" aria-hidden />,
      locked: true,
      panel: <Panel title={M.mist} body={M.hollow} note={G.comingSoon} />,
    });

  // The seven sins: Kai's own word collections, one island each, around the sealed gate.
  const sins = sinStates(data, dueIds);
  const active = sins.filter((st) => st.cards.length > 0);
  const lead = (active.find((st) => st.pending > 0) ?? active[0])?.sin.id;
  const importLink = (
    <Link href="/collection/?import=1" className={active.length ? nodeLink : realmPrimary}>
      {G.import.open}
    </Link>
  );
  spots.push({
    id: "seven",
    ...place("seven"),
    label: G.sins.title,
    icon: <Castle className="size-3.5 shrink-0" aria-hidden />,
    panel: (
      <Panel title={G.sins.title} body={G.sins.subtitle}>
        {importLink}
      </Panel>
    ),
  });
  for (const st of sins) {
    const { sin, cards, pending, due, levels, gate } = st;
    const empty = cards.length === 0;
    const placed = levels.reduce((a, b) => a + b, 0);
    const action = pending > 0 ? { href: `/train/?theme=${sin.id}&retest=1`, label: G.sins.retest } : { href: `/train/?theme=${sin.id}`, label: G.train };
    spots.push({
      id: sin.id,
      x: ISLES[sin.id][0],
      y: ISLES[sin.id][1],
      w: ISLE_W,
      label: N.sin(sin),
      art: `island-${sin.id}`,
      isle: true,
      dim: empty,
      call: sin.id === lead && pending > 0,
      badge: pending + due,
      panel: (
        <section className="relative overflow-hidden rounded-2xl border bg-black/35 p-4 backdrop-blur-sm" style={{ borderColor: `${sin.color}55` }}>
          {!empty && <SinAura sin={sin.id as SinElement} />}
          <div className="relative flex items-center gap-3">
            <SinMedallion sin={sin} dim={empty} className="size-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-lg">
                {N.sin(sin)} {!N.en && <span className="text-sm text-muted">{sin.nameEn}</span>}
              </h2>
              <p className="text-xs text-muted">
                {sin.character} · {fmt(G.sins.element, { e: N.element(sin) })} · {N.topics(sin)}
              </p>
            </div>
          </div>
          {!empty && (
            <>
              <p className="relative mt-3 text-sm tabular-nums">
                {fmt(G.cards, { n: cards.length })}
                {pending > 0 && <span className="text-[var(--warning)]"> · {fmt(G.sins.pending, { n: pending })}</span>}
                {due > 0 && <span className="text-[var(--mist)]"> · {fmt(G.sins.due, { n: due })}</span>}
              </p>
              {placed > 0 && (
                <div className="relative mt-2 flex h-2 overflow-hidden rounded-full bg-white/10" title={levels.map((n, i) => `Lv.${i + 1}: ${n}`).join(" · ")}>
                  {levels.map((n, i) => (
                    <span key={i} style={{ width: `${(n / cards.length) * 100}%`, background: sin.color, opacity: 0.35 + i * 0.1 }} />
                  ))}
                </div>
              )}
              <p className="relative mt-2 text-xs text-muted">
                {fmt(G.sins.gate, { boss: sin.character, c: Math.min(gate.collect, SIN_GATE.collect), cn: SIN_GATE.collect, l: SIN_GATE.level, a: Math.min(gate.atLevel, SIN_GATE.atLevel), an: SIN_GATE.atLevel })}
              </p>
            </>
          )}
          <div className="relative mt-3 flex flex-wrap gap-2">
            {empty ? (
              importLink
            ) : (
              <>
                <Link href={action.href} className={sin.id === lead ? realmPrimary : nodeLink}>
                  {action.label}
                </Link>
                {due > 0 && (
                  <Link href="/review/?start=due" className={nodeLink}>
                    {t.learn.today.startReview}
                  </Link>
                )}
              </>
            )}
          </div>
        </section>
      ),
    });
  }

  const current = picked ? spots.find((s) => s.id === picked) : undefined;
  const theme = themeById(REGIONS.find((r) => r.available && r.themeId)?.themeId ?? "");

  return (
    <RealmFrame backdrop={false}>
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="font-display text-2xl">{G.worldTitle}</h1>
        <p className="text-xs text-muted">{M.hint}</p>
      </div>

      {/* The map: separate painted islands floating over the page, joined by glowing trails. Each island
          is a button; its card opens beside it, one at a time. */}
      <div className="wm-stage mt-3">
      <div className="wm" style={{ aspectRatio: `1 / ${STAGE_H}` }}>
        <svg className="wm__trails" viewBox={`0 0 100 ${100 * STAGE_H}`} aria-hidden>
          {TRAILS.map(([a, b, bend, faint]) => (
            <g key={`${a}-${b}`} className={faint ? "is-faint" : undefined}>
              <path d={trail(a, b, bend)} className="wm__trail-glow" />
              <path d={trail(a, b, bend)} className="wm__trail-dots" />
            </g>
          ))}
        </svg>
        <span className="wm__fog" style={{ left: `${AT.hollow[0]}%`, top: `${AT.hollow[1]}%`, width: `${AT.hollow[2] * 1.3}%` }} aria-hidden />
        {spots.map((s, i) => {
          const on = s.id === current?.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              aria-expanded={on}
              aria-label={s.label}
              className={`wm__spot ${s.isle ? "wm__spot--isle" : ""} ${on ? "is-on" : ""} ${s.locked ? "is-locked" : ""} ${s.dim ? "is-dim" : ""} ${s.call ? "is-call" : ""}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, "--d": `${(i % 5) * -0.9}s` } as CSSProperties}
            >
              {/* The island drifts on its own compositor layer; its shadow is painted once, not every frame. */}
              <span className="wm__float">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={art(s.art)} alt="" aria-hidden draggable={false} decoding="async" className="wm__land" />
              </span>
              <span className="wm__label">
                {!s.isle && s.icon}
                <span className="truncate">{s.label}</span>
                {/* A sin island only says that something waits there; its card has the numbers. */}
                {!!s.badge && (s.isle ? <span className="wm__dot" aria-hidden /> : <span className="wm__badge tabular-nums">{s.badge > 99 ? "99+" : s.badge}</span>)}
              </span>
              {s.id === here && (
                <span className="wm__cat" title={M.here} aria-hidden>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={art("avatar-cat")} alt="" draggable={false} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {current && (
        <div
          key={current.id}
          ref={popRef}
          role="dialog"
          aria-label={current.label}
          className={`wm-pop ${current.y < 50 ? "is-below" : "is-above"}`}
          style={{ "--x": `${current.x}%`, "--y": `${current.y}%`, "--off": `${(current.w * 0.5) / STAGE_H}%` } as CSSProperties}
        >
          {current.panel}
          <button type="button" onClick={() => setPicked(null)} className="wm-pop__close" aria-label={M.close}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      </div>

      {found.length > 0 && theme && (
        <div key={found[0]} ref={revealRef} className="realm-rise mt-5 scroll-mt-24 rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="mb-3 flex items-center gap-3">
            <CatExplorer pose="discover" className="-my-3 h-20 w-16 shrink-0" />
            <p className="text-sm font-medium text-[var(--gold)]">{fmt(G.discovered, { n: found.length })}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {found.map((id, i) => {
              const card = data.vocabulary.find((v) => v.id === id);
              if (!card) return null;
              return (
                <div key={id} data-fx-card={id} className="realm-deal" style={{ animationDelay: `${i * 90}ms` }}>
                  <div>
                    <CardTile card={card} mastery={data.mastery.get(id)} />
                  </div>
                  {card.exampleSentence && <p className="mt-1.5 px-1 text-xs text-muted">{card.exampleSentence}</p>}
                </div>
              );
            })}
          </div>
          <Link href={`/train/?theme=${theme.id}`} className={`${realmPrimary} mt-4 w-full`}>
            {G.train}
          </Link>
        </div>
      )}
    </RealmFrame>
  );
}

/** The details of the picked place: a short title, one line, and its action. */
function Panel({ kicker, title, body, note, recommended, children }: { kicker?: string; title: string; body: string; note?: string; recommended?: string; children?: ReactNode }) {
  return (
    <section className="rune-panel rounded-2xl border border-[var(--gold)]/25 bg-black/35 p-4 backdrop-blur-sm sm:p-5">
      {kicker && <p className="text-xs text-muted">{kicker}</p>}
      <h2 className="mt-0.5 flex flex-wrap items-center gap-2 font-display text-lg">
        {title}
        {recommended && <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 font-sans text-xs text-[var(--primary)]">{recommended}</span>}
      </h2>
      <p className="mt-1 text-sm text-text/85">{body}</p>
      {note && <p className="mt-1 text-sm text-[var(--warning)]">{note}</p>}
      {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
    </section>
  );
}

const nodeLink =
  "inline-flex h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-text transition-transform duration-100 hover:border-[var(--primary)]/50 active:scale-[0.97] disabled:opacity-40";

"use client";

import { Loading } from "@/components/ui/Loading";
import { fx } from "@/lib/fx";
import { SinAura, type SinElement } from "@/components/fx/SinAura";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { BookMarked, Clock, Flame, Gem, Home, Lock, ScrollText, Swords, Target, Tent, Trophy, UtensilsCrossed, X, Zap } from "lucide-react";
import { useToday } from "@/components/dashboard/useToday";
import { fmt, useI18n } from "@/i18n";
import { art, CatExplorer } from "@/components/game/Art";
import { BOSSES, DISCOVERY_BATCH, REGIONS, SIN_GATE, sinById, themeById, type SinDef } from "@/data/realms";
import { discoverNext } from "@/lib/db/cards";
import { regionState } from "@/lib/cards/region";
import { canFight } from "@/lib/cards/battle";
import { discoveryQueue } from "@/lib/cards/discovery";
import { sinStates } from "@/lib/cards/sins";
import { SinMedallion } from "@/components/game/SinMedallion";
import { CardTile, RealmFrame, realmPrimary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";
import { useNames } from "@/lib/names";
import { useHallText } from "@/components/english/text";
import { EG_POINTS, isEnglishGrammarId } from "@/data/englishGrammar";
import { dueEnglishGrammar, egLearned } from "@/lib/english/grammar";
import { useArchiveInfo, useArchiveText } from "@/components/game/ArchiveLandmark";
import { Mailbox } from "@/components/world/Mailbox";
import { useSchemaText } from "@/components/schemas/text";

/** The map's own words, in the interface language. */
const TEXT = {
  "zh-Hant": {
    hint: "點地圖上的地點看看", close: "關閉", here: "你在這裡", mist: "迷霧森林", town: "出發的小鎮", townBody: "冒險者休息的地方：看看今天的進度和支線任務。今天的主要任務在右上角的懸賞令。", townStats: "成長紀錄", streak: "連續 {n} 天", todayExp: "今天 +{n} EXP", side: "支線任務", sea: "七宗罪之海", hollow: "被濃霧蓋住的森林，還沒有人走進去過。",
    base: "據點", baseTier: "據點：每天的學習", challenge: "挑戰", challengeTier: "挑戰之境：攻略島嶼",
    poolAwl: "IELTS 學術核心字（AWL 第 1 組）", poolTopics: "IELTS 寫作常考主題字", poolTutorial: "新手洞窟的情緒字", poolIelts: "IELTS 常考字",
    poolLeft: "單字池還剩 {n} 字", poolDone: "IELTS 單字池都找到了。之後新增的字會從這裡出現。",
    trainingBody: "挑最需要練的 6 張", trainingEmpty: "還沒有卡可以練，先去探索。", trainFor: "練{theme}",
    joins: "收進 {place}",
    discover: "探索新字", mailbox: "投遞郵箱",
    restaurant: "港灣餐廳", restaurantKicker: "挑戰 · 英文情境", restaurantBody: "到 Kwan Ho 當一班服務生：招呼客人、處理過敏和特殊要求、推薦菜和酒。", restaurantGo: "去上班",
    animals: "塔州動物圖鑑", baseline: "基準測試（每 4 週）",
    core: "英文核心 30 字（每日）",
    bounty: "每日任務", bountyGo: "接下任務", bountyNone: "今天的懸賞都完成了，明天再來看看。", bountyTimeUp: "今天的 {n} 分鐘完成了。到這裡就好，剩下的明天再說。", todayMinutes: "今天 {used} / {target} 分鐘",
    legend: "圖示說明",
    lgBase: "據點：每天學習的地方", lgFight: "挑戰：可以攻略的島", lgCleared: "已攻略", lgLocked: "尚未開放",
    lgNext: "金光＝推薦下一步", lgCount: "數字＝等你處理的題數", lgDot: "光點＝島上有卡在等你",
  },
  en: {
    hint: "Tap a place on the map", close: "Close", here: "You are here", mist: "The Misty Forest", town: "The starting town", townBody: "Where explorers rest: today's progress and side quests. Today's main quest is the bounty poster, top right.", townStats: "Growth log", streak: "{n}-day streak", todayExp: "+{n} EXP today", side: "Side quests", sea: "The Sea of Seven Sins", hollow: "A forest under thick fog. Nobody has gone in yet.",
    base: "Home base", baseTier: "Home base: everyday study", challenge: "Challenge", challengeTier: "Challenge realm: islands to conquer",
    poolAwl: "IELTS core academic words (AWL sublist 1)", poolTopics: "IELTS Writing topic words", poolTutorial: "The cavern's feeling words", poolIelts: "IELTS words",
    poolLeft: "{n} words left in the pool", poolDone: "You've found every IELTS word. New words will appear here.",
    trainingBody: "the 6 that need it most", trainingEmpty: "No cards to train yet. Discover some first.", trainFor: "Train {theme}",
    joins: "Joins {place}",
    discover: "Find new words", mailbox: "Word mailbox",
    restaurant: "Harbour Restaurant", restaurantKicker: "Challenge · English in real life", restaurantBody: "Work a shift as a waiter at Kwan Ho: greet guests, handle allergies and special requests, recommend dishes and wine.", restaurantGo: "Start a shift",
    animals: "Tasmanian animals", baseline: "Baseline test (every 4 weeks)",
    core: "The Core 30 (daily)",
    bounty: "Daily quest", bountyGo: "Take the quest", bountyNone: "Every bounty is done for today. Come back tomorrow.", bountyTimeUp: "Today's {n} minutes are done. Stop here; the rest can wait for tomorrow.", todayMinutes: "Today {used} / {target} min",
    legend: "Map key",
    lgBase: "Home base: everyday study", lgFight: "Challenge: an island to conquer", lgCleared: "Conquered", lgLocked: "Not open yet",
    lgNext: "Gold glow = suggested next step", lgCount: "Number = items waiting", lgDot: "Ember = cards waiting on the island",
  },
} as const;

/**
 * The world map has two tiers, so what each place is for reads at a glance:
 * - The home base, at the top: one painted mainland (it runs off the top and sides, so it reads as
 *   solid ground, not an island) with the town, the Grammar Hall, the Archive, the crystal grotto
 *   (Discovery), the training ground and the camp. Everyday study happens here.
 * - The challenge realm, below the base's cliff: floating islands, each a place to conquer — the
 *   Forgotten Cavern's guardian, the fogged forest still to come, and the seven sin islands around
 *   their sealed gate.
 * Places are [x, y, width] in % of the stage's width and height (the stage is STAGE_H times as tall
 * as wide). Base places mark a spot on the mainland painting; islands carry their own painting.
 */
const STAGE_H = 1.75;
/** The mainland painting is 3:2 and spans the stage's width, so it covers this % of the stage's height. */
const BASE_H = 100 / 1.5 / STAGE_H;
/** Where each landmark sits on the mainland painting, in % of the painting. */
const ON_BASE = {
  town: [49, 21, 26],
  hall: [17, 21, 26],
  archive: [86, 20, 24],
  discovery: [20, 51, 24],
  training: [83, 54, 24],
  rest: [48, 66, 24],
} as const satisfies Record<string, readonly [number, number, number]>;
type BaseKey = keyof typeof ON_BASE;
const AT = {
  ...(Object.fromEntries(Object.entries(ON_BASE).map(([k, [x, y, w]]) => [k, [x, (y * BASE_H) / 100, w, ""] as const])) as unknown as Record<BaseKey, readonly [number, number, number, string]>),
  gate: [27, 51, 30, "island-cavern"],
  hollow: [75, 53, 26, "island-hollow"],
  restaurant: [86, 41, 25, "island-restaurant"],
  seven: [50, 77, 42, "land-seven"],
} as const satisfies Record<string, readonly [number, number, number, string]>;
const place = (k: keyof typeof AT) => ({ x: AT[k][0], y: AT[k][1], w: AT[k][2], art: AT[k][3] as string, base: k in ON_BASE });

/** The seven sin islands float in the open sky around the sealed gate. */
const ISLE_W = 17;
const ISLES: Record<SinDef["id"], [number, number]> = {
  lust: [87, 67],
  envy: [89, 81],
  wrath: [11, 68],
  pride: [10, 83],
  sloth: [90, 95],
  greed: [27, 97],
  gluttony: [73, 97],
};

/** The glowing trails from the camp at the cliff's edge down to the challenge islands. */
const TRAILS: [keyof typeof AT, keyof typeof AT, number, boolean?][] = [
  ["rest", "gate", 6],
  ["gate", "hollow", -4, true],
  ["rest", "seven", -3],
  ["training", "restaurant", -4],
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
  /** The island's painting and its width in % of the stage. Base places have no painting of their own. */
  art: string;
  w: number;
  /** A landmark on the home base's mainland, not an island. */
  base?: boolean;
  /** Not drawn on the map: it has its own fixed button (the Discovery cave in the corner). */
  fixed?: boolean;
  /** One of the seven small sin islands. */
  isle?: boolean;
  locked?: boolean;
  dim?: boolean;
  /** Something waits there: a soft gold pulse. */
  call?: boolean;
  badge?: number;
  panel: ReactNode;
};

export function WorldMap() {
  const { t, locale } = useI18n();
  const M = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const N = useNames();
  const G = t.learn.game;
  const HG = useHallText();
  const SW = useSchemaText();
  const A = useArchiveText();
  const archive = useArchiveInfo();
  const { data, today, english, dueIds } = useGameData();
  // Today's main quest (useToday), pinned up as a bounty poster.
  const todayModel = useToday();
  const bounty = todayModel && !todayModel.rest ? todayModel.quest : null;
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
      if (!el || popRef.current?.contains(el) || el.closest(".wm__spot, .wm-cave, .wm-bounty, .wm-mail")) return;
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
        {/* What the old "today" page held: the streak, today's EXP and the side quests. */}
        {todayModel && (
          <div className="w-full space-y-2">
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Flame className="size-4 text-[var(--warning)]" aria-hidden />
                {fmt(M.streak, { n: todayModel.player.streak.days })}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Zap className="size-4 fill-[var(--gold)] text-[var(--gold)]" aria-hidden />
                {fmt(M.todayExp, { n: todayModel.player.today.total })}
              </span>
            </p>
            {todayModel.sideQuests.length > 0 && (
              <div>
                <p className="text-xs text-muted">{M.side}</p>
                <ul className="mt-1 space-y-1.5">
                  {todayModel.sideQuests.map((x) => (
                    <li key={x.href}>
                      <Link href={x.href} className="block rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-sm hover:border-[var(--gold)]/40">
                        <span className="block font-medium">{x.title}</span>
                        <span className="block text-xs text-muted">{x.detail}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <Link href="/stats/" className={nodeLink}>
          {M.townStats}
        </Link>
        <Link href="/animals/" className={nodeLink}>
          {M.animals}
        </Link>
        <Link href="/baseline/" className={nodeLink}>
          {M.baseline}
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
          <Link href="/schemas/" className={nodeLink}>
            {SW.title} ›
          </Link>
          <Link href="/core/" className={nodeLink}>
            {M.core} ›
          </Link>
        </Panel>
      ),
    });
  }

  spots.push({
    id: "archive",
    ...place("archive"),
    label: A.title,
    icon: <ScrollText className="size-3.5 shrink-0" aria-hidden />,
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

  // The home base's Discovery, training ground and camp serve every collection, not one region.
  const queue = discoveryQueue(data.vocabulary);
  const englishCards = data.vocabulary.filter((v) => v.languageId === "lang-en");
  // Imported cards still waiting for their re-test have their own round on their sin island.
  const settled = englishCards.filter((v) => !data.mastery.get(v.id)?.needsPlacement);
  const fresh = settled.filter((v) => !data.mastery.get(v.id)?.attempts).length;
  const dueN = settled.filter((v) => dueIds.has(v.id)).length;
  const mistakes = data.openMistakes.filter((m) => m.context === "boss").length;

  // The challenge regions (the Forgotten Cavern): an island with a guardian.
  let gateCall = false;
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
    const { cards, gate, cleared } = regionState(theme, boss, data, dueIds, today);
    gateCall = canFight(gate) && !cleared;
    spots.push({
      id: "gate",
      ...place("gate"),
      label: N.boss(boss),
      icon: cleared ? <Trophy className="size-3.5 shrink-0" aria-hidden /> : <Swords className="size-3.5 shrink-0" aria-hidden />,
      call: gateCall,
      panel: (
        <Panel
          kicker={`${M.challenge} · ${N.region(region)} · ${fmt(G.cards, { n: `${cards.length}/${theme.words.length}` })}`}
          title={`${G.nodes.gate} · ${N.boss(boss)}`}
          body={
            cleared
              ? G.cleared
              : `${G.reqCollect} ${gate.requirements[0].have}/${gate.requirements[0].need} · ${fmt(G.reqTrained, { l: gate.requirements[1].level ?? 0 })} ${gate.requirements[1].have}/${gate.requirements[1].need} · ${fmt(G.reqSkilled, { l: gate.requirements[2].level ?? 0 })} ${gate.requirements[2].have}/${gate.requirements[2].need}`
          }
        >
          <Link href={`/boss/?id=${boss.id}`} className={gateCall ? realmPrimary : nodeLink}>
            {G.toGate}
          </Link>
          {cards.length > 0 && !cleared && (
            <Link href={`/train/?theme=${theme.id}`} className={nodeLink}>
              {fmt(M.trainFor, { theme: N.theme(theme) })}
            </Link>
          )}
        </Panel>
      ),
    });
  }

  // The one next step, for the cat marker and the gold call: new cards to train, then reviews,
  // then a guardian that's ready, then new words to find.
  const recommended: string = fresh > 0 ? "training" : dueN + mistakes > 0 ? "rest" : gateCall ? "gate" : queue.length > 0 ? "discovery" : "training";
  here = recommended;

  const discover = async () => {
    if (!english) return;
    setBusy(true);
    try {
      const ids = await discoverNext(english.id, today);
      setFound(ids);
      setPicked(null);
      // Violet is for rare finds: each newly dealt card gets a short glyph and star motes as it lands.
      ids.forEach((id, i) => window.setTimeout(() => fx.discover(document.querySelector(`[data-fx-card="${CSS.escape(id)}"]`)), 260 + i * 90));
    } finally {
      setBusy(false);
    }
  };
  const nextTier = queue[0]?.tier;
  const baseSpot = (key: "discovery" | "training" | "rest", icon: ReactNode, title: string, kicker: string, body: string, action: ReactNode, badge = 0): Spot => ({
    id: key,
    ...place(key),
    label: title,
    icon,
    call: key === recommended,
    badge,
    panel: (
      <Panel kicker={kicker} title={title} body={body} recommended={key === recommended ? G.recommended : undefined}>
        {action}
      </Panel>
    ),
  });
  spots.push(
    { ...baseSpot(
      "discovery",
      <Gem className="size-3.5 shrink-0" aria-hidden />,
      M.discover,
      `${M.base} · ${nextTier === 1 ? M.poolAwl : nextTier === 2 ? M.poolTopics : queue.length ? M.poolTutorial : M.poolIelts}`,
      queue.length > 0 ? `${fmt(G.nodes.discoveryBody, { n: Math.min(DISCOVERY_BATCH, queue.length) })} · ${fmt(M.poolLeft, { n: queue.length })}` : M.poolDone,
      queue.length > 0 ? (
        <button type="button" onClick={discover} disabled={busy} className={recommended === "discovery" ? realmPrimary : nodeLink}>
          {G.discover}
        </button>
      ) : null,
    ), fixed: true },
    baseSpot(
      "training",
      <Target className="size-3.5 shrink-0" aria-hidden />,
      G.nodes.training,
      M.base,
      settled.length > 0 ? `${fmt(G.nodes.trainingBody, { n: settled.length })} · ${M.trainingBody}` : M.trainingEmpty,
      settled.length > 0 ? (
        <Link href="/train/" className={recommended === "training" ? realmPrimary : nodeLink}>
          {G.train}
        </Link>
      ) : null,
    ),
    baseSpot(
      "rest",
      <Tent className="size-3.5 shrink-0" aria-hidden />,
      G.nodes.rest,
      M.base,
      dueN + mistakes > 0 ? fmt(G.nodes.restBody, { n: dueN, m: mistakes }) : G.nodes.restEmpty,
      dueN + mistakes > 0 ? (
        <Link href="/review/?start=due" className={recommended === "rest" ? realmPrimary : nodeLink}>
          {t.learn.today.startReview}
        </Link>
      ) : null,
      dueN + mistakes,
    ),
  );

  // The harbour restaurant: an English challenge island, open to everyone from the start.
  spots.push({
    id: "restaurant",
    ...place("restaurant"),
    label: M.restaurant,
    icon: <UtensilsCrossed className="size-3.5 shrink-0" aria-hidden />,
    panel: (
      <Panel kicker={M.restaurantKicker} title={M.restaurant} body={M.restaurantBody}>
        <Link href="/restaurant/" className={nodeLink}>
          {M.restaurantGo}
        </Link>
      </Panel>
    ),
  });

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
    // The sin guardians aren't open yet: the gate is sealed, so it carries the lock.
    icon: <Lock className="size-3.5 shrink-0" aria-hidden />,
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
  const cave = spots.find((s) => s.id === "discovery");
  // Where a found card goes: its sin island, or the tutorial region.
  const placeOf = (themeIds: string[] = []) => {
    for (const id of [...themeIds].reverse()) {
      const sin = sinById(id);
      if (sin) return N.sin(sin);
      const region = REGIONS.find((r) => r.themeId === id);
      if (region) return N.region(region);
    }
    return undefined;
  };

  return (
    <RealmFrame backdrop={false}>
      {/* Right padding keeps the hint clear of the bounty poster pinned in the corner. */}
      <div className="flex items-baseline justify-between gap-3 pr-20 sm:pr-24 2xl:pr-0">
        <h1 className="font-display text-2xl">{G.worldTitle}</h1>
        <p className="text-xs text-muted">{M.hint}</p>
      </div>

      {/* The map: the home base's mainland on top, the challenge islands floating below its cliff. Each
          place is a button; its card opens beside it, one at a time. */}
      <div className="wm-stage mt-3">
      <div className="wm" style={{ aspectRatio: `1 / ${STAGE_H}` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("base-mainland")} alt="" aria-hidden draggable={false} decoding="async" className="wm__base" style={{ height: `${BASE_H}%` }} />
        <p className="wm__tier" style={{ top: "0.5%" }}>{M.baseTier}</p>
        <p className="wm__tier" style={{ top: `${BASE_H + 2.5}%` }}>{M.challengeTier}</p>
        <svg className="wm__trails" viewBox={`0 0 100 ${100 * STAGE_H}`} aria-hidden>
          {TRAILS.map(([a, b, bend, faint]) => (
            <g key={`${a}-${b}`} className={faint ? "is-faint" : undefined}>
              <path d={trail(a, b, bend)} className="wm__trail-glow" />
              <path d={trail(a, b, bend)} className="wm__trail-dots" />
            </g>
          ))}
        </svg>
        <span className="wm__fog" style={{ left: `${AT.hollow[0]}%`, top: `${AT.hollow[1]}%`, width: `${AT.hollow[2] * 1.3}%` }} aria-hidden />
        {spots.filter((s) => !s.fixed).map((s, i) => {
          const on = s.id === current?.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              aria-expanded={on}
              aria-label={s.label}
              className={`wm__spot ${s.isle ? "wm__spot--isle" : ""} ${s.base ? "wm__spot--base" : ""} ${on ? "is-on" : ""} ${s.locked ? "is-locked" : ""} ${s.dim ? "is-dim" : ""} ${s.call ? "is-call" : ""}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.w}%`, "--d": `${(i % 5) * -0.9}s` } as CSSProperties}
            >
              {s.base ? (
                // A landmark on the mainland stays put: only a soft ring of light marks it when picked.
                <span className="wm__mark" aria-hidden />
              ) : (
                // The island drifts on its own compositor layer; its shadow is painted once, not every frame.
                <span className="wm__float">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={art(s.art)} alt="" aria-hidden draggable={false} decoding="async" className="wm__land" />
                </span>
              )}
              <span className={`wm__label ${s.base ? "" : "wm__label--fight"}`}>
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
          className={current.fixed ? "wm-pop wm-pop--cave" : `wm-pop ${current.y < 50 ? "is-below" : "is-above"}`}
          style={current.fixed ? undefined : ({ "--x": `${current.x}%`, "--y": `${current.y}%`, "--off": `${(current.w * 0.5) / STAGE_H}%` } as CSSProperties)}
        >
          {current.panel}
          <button type="button" onClick={() => setPicked(null)} className="wm-pop__close" aria-label={M.close}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}
      </div>

      {/* Today's main quest is a bounty poster pinned to the top-right corner: what to do today, one tap away. */}
      {todayModel && (
        <button
          type="button"
          onClick={() => pick("bounty")}
          aria-expanded={picked === "bounty"}
          aria-label={`${M.bounty}${bounty ? `：${bounty.title}` : ""}`}
          className={`wm-bounty ${picked === "bounty" ? "is-on" : ""} ${bounty ? "is-call" : "is-dim"}`}
        >
          <span className="wm-bounty__swing">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art("bounty-poster")} alt="" aria-hidden draggable={false} decoding="async" />
          </span>
          <span className="wm__label wm-bounty__label">
            <span>{M.bounty}</span>
            {bounty?.count ? <span className="wm__badge tabular-nums">{bounty.count > 99 ? "99+" : bounty.count}</span> : null}
          </span>
        </button>
      )}
      {picked === "bounty" && todayModel && (
        <div ref={popRef} role="dialog" aria-label={M.bounty} className="wm-pop wm-pop--bounty">
          <section className="rune-panel rounded-2xl border border-[var(--gold)]/25 p-4 sm:p-5">
            <p className="text-xs text-muted">
              {M.bounty}
              {bounty?.regionName && <span className="text-text/70"> · {bounty.regionName}</span>}
              {todayModel.settings.stopAtTarget !== false && todayModel.targetMinutes > 0 && (
                <span className="float-right tabular-nums">{fmt(M.todayMinutes, { used: todayModel.usedMinutes, target: todayModel.targetMinutes })}</span>
              )}
            </p>
            {bounty ? (
              <>
                <h2 className="mt-0.5 font-display text-lg">{bounty.title}</h2>
                <p className="mt-1 text-sm text-text/85">{bounty.body}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-text/85">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-4 text-text/70" aria-hidden />
                    {fmt(t.learn.quest.aboutMinutes, { n: bounty.minutes })}
                  </span>
                  <span className="inline-flex items-center gap-1.5 tabular-nums">
                    <Zap className="size-4 fill-[var(--gold)] text-[var(--gold)]" aria-hidden />
                    {fmt(t.learn.quest.expAbout, { n: bounty.exp })}
                  </span>
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={bounty.href} className={realmPrimary}>
                    {M.bountyGo}
                  </Link>
                  {bounty.secondary && (
                    <Link href={bounty.secondary.href} className={nodeLink}>
                      {bounty.secondary.label}
                    </Link>
                  )}
                </div>
              </>
            ) : (
              <p className="mt-1 text-sm text-text/85">{todayModel.timeUp ? fmt(M.bountyTimeUp, { n: todayModel.targetMinutes }) : M.bountyNone}</p>
            )}
          </section>
          <button type="button" onClick={() => setPicked(null)} className="wm-pop__close" aria-label={M.close}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      {/* Discovery lives in a cave fixed to the bottom-right corner: always in reach, and its floating word
          cards say what it is for before you read the name. */}
      {cave && (
        <button
          type="button"
          onClick={() => pick("discovery")}
          aria-expanded={picked === "discovery"}
          aria-label={cave.label}
          className={`wm-cave ${picked === "discovery" ? "is-on" : ""} ${cave.call ? "is-call" : ""} ${queue.length === 0 ? "is-dim" : ""}`}
        >
          <span className="wm-cave__float">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art("cave-discovery")} alt="" aria-hidden draggable={false} decoding="async" />
          </span>
          <span className="wm__label wm-cave__label">
            {cave.icon}
            <span>{cave.label}</span>
          </span>
          {here === "discovery" && (
            <span className="wm__cat" title={M.here} aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art("avatar-cat")} alt="" draggable={false} />
            </span>
          )}
        </button>
      )}

      {/* The word mailbox stands beside the cave: post a word to check it and learn it first. */}
      <button
        type="button"
        onClick={() => pick("mailbox")}
        aria-expanded={picked === "mailbox"}
        aria-label={M.mailbox}
        className={`wm-mail ${picked === "mailbox" ? "is-on" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("mailbox")} alt="" aria-hidden draggable={false} decoding="async" />
        <span className="wm__label wm-mail__label">
          <span>{M.mailbox}</span>
        </span>
      </button>
      {picked === "mailbox" && (
        <div ref={popRef} role="dialog" aria-label={M.mailbox} className="wm-pop wm-pop--cave">
          <Mailbox vocabulary={data.vocabulary} mastery={data.mastery} languageId={english?.id} today={today} />
          <button type="button" onClick={() => setPicked(null)} className="wm-pop__close" aria-label={M.close}>
            <X className="size-4" aria-hidden />
          </button>
        </div>
      )}

      {/* The map key: one meaning per icon and colour, the same everywhere on the map. */}
      <details className="wm-key">
        <summary>{M.legend}</summary>
        <ul>
          <li><span className="wm__label wm-key__plate"><Home className="size-3.5" aria-hidden />{M.lgBase}</span></li>
          <li><span className="wm__label wm__label--fight wm-key__plate"><Swords className="size-3.5" aria-hidden />{M.lgFight}</span></li>
          <li><span className="wm__label wm__label--fight wm-key__plate"><Trophy className="size-3.5" aria-hidden />{M.lgCleared}</span></li>
          <li><span className="wm__label wm-key__plate is-muted"><Lock className="size-3.5" aria-hidden />{M.lgLocked}</span></li>
          <li><span className="wm-key__glow" aria-hidden />{M.lgNext}</li>
          <li><span className="wm__badge" aria-hidden>3</span>{M.lgCount}</li>
          <li><span className="wm__dot" aria-hidden />{M.lgDot}</li>
        </ul>
      </details>

      {found.length > 0 && (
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
                  {placeOf(card.themeIds) && <p className="mt-0.5 px-1 text-xs text-[var(--gold)]/80">{fmt(M.joins, { place: placeOf(card.themeIds)! })}</p>}
                </div>
              );
            })}
          </div>
          <Link href={`/train/?ids=${found.map(encodeURIComponent).join(",")}`} className={`${realmPrimary} mt-4 w-full`}>
            {G.train}
          </Link>
        </div>
      )}
      {/* Room at the end so the fixed cave never covers the last islands or cards. */}
      <div className="h-28" aria-hidden />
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

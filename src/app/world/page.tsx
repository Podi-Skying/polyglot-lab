"use client";

import { Loading } from "@/components/ui/Loading";
import { fx } from "@/lib/fx";
import { SinAura, type SinElement } from "@/components/fx/SinAura";
import { useCallback, useState } from "react";
import Link from "next/link";
import { Castle, Footprints, Lock, Sparkles, Swords, Tent } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { art } from "@/components/game/Art";
import { BOSSES, DISCOVERY_BATCH, REGIONS, SIN_GATE, themeById } from "@/data/realms";
import { discoverCards } from "@/lib/db/cards";
import { regionState, type RegionNode } from "@/lib/cards/region";
import { sinStates } from "@/lib/cards/sins";
import { SinMedallion } from "@/components/game/SinMedallion";
import { CardTile, RealmFrame, realmPrimary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";
import { useNames } from "@/lib/names";
import { WorldTabs } from "@/components/grammar/WorldTabs";
import { useHallText } from "@/components/english/text";
import { EG_POINTS, isEnglishGrammarId } from "@/data/englishGrammar";
import { dueEnglishGrammar, egLearned } from "@/lib/english/grammar";
import { BookMarked } from "lucide-react";
import { ArchiveLandmark } from "@/components/game/ArchiveLandmark";


export default function WorldPage() {
  const { t } = useI18n();
  const N = useNames();
  const G = t.learn.game;
  const HG = useHallText();
  const { data, today, english, dueIds } = useGameData();
  const [found, setFound] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // New cards are dealt where you can see them.
  const revealRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" });
  }, []);

  if (!data) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  return (
    <RealmFrame backdrop={false}>
      <WorldTabs current="en" />
      <h1 className="text-2xl font-semibold">{G.worldTitle}</h1>
      <p className="mt-1 text-sm text-muted">{G.worldSubtitle}</p>

      {/* The English realm's grammar: the Grammar Hall, next to its word regions. */}
      {(() => {
        const eg = data.cardAttempts.filter((a) => isEnglishGrammarId(a.cardId));
        const dueN = dueEnglishGrammar(eg, today).length;
        return (
          <Link href="/english-grammar/" className="group mt-5 flex items-center gap-4 rounded-2xl border border-[var(--primary)]/30 bg-black/25 p-4 transition-colors hover:border-[var(--primary)]/60">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/40 text-[var(--gold)]">
              <BookMarked className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{HG.entryTitle}</span>
              <span className="block text-sm text-muted">
                {fmt(HG.entryBody, { done: egLearned(eg).size, total: EG_POINTS.length })}
                {dueN > 0 && <span className="text-[var(--warning)]"> · {fmt(HG.due, { n: dueN })}</span>}
              </span>
            </span>
            <span aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5">›</span>
          </Link>
        );
      })()}

      <ArchiveLandmark />

      <div className="mt-6 space-y-4">
        {REGIONS.map((region) => {
          if (!region.available || !region.themeId || !region.bossId)
            return (
              <section key={region.id} className="relative flex min-h-28 items-center gap-4 overflow-hidden rounded-2xl border border-white/10 p-4">
                {/* The region's painted scene, dimmed until it opens. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={art(region.id === "verdant-hollow" ? "scene-hollow" : "scene-archive")} alt="" aria-hidden className="absolute inset-0 size-full object-cover brightness-[0.45] grayscale-[0.4]" />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0e1522]/90 via-[#0e1522]/60 to-transparent" aria-hidden />
                <Lock className="relative size-5 shrink-0 text-text/80" aria-hidden />
                <div className="relative min-w-0">
                  <h2 className="font-semibold">
                    {N.region(region)} {!N.en && <span className="text-sm font-normal text-muted">{region.nameEn}</span>}
                  </h2>
                  <p className="text-sm text-muted">
                    {N.lore(region)} {G.comingSoon}
                  </p>
                </div>
              </section>
            );

          const theme = themeById(region.themeId)!;
          const boss = BOSSES.find((b) => b.id === region.bossId)!;
          const { cards, undiscovered, due, mistakes, gate, cleared, recommended } = regionState(theme, boss, data, dueIds, today);

          const discover = async () => {
            if (!english) return;
            setBusy(true);
            try {
              const ids = await discoverCards(theme.id, english.id, today);
              setFound(ids);
              // Violet is for rare finds: each newly dealt card gets a short glyph and star motes as it lands.
              ids.forEach((id, i) => window.setTimeout(() => fx.discover(document.querySelector(`[data-fx-card="${CSS.escape(id)}"]`)), 260 + i * 90));
            } finally {
              setBusy(false);
            }
          };

          const nodes: { key: RegionNode; icon: React.ReactNode; title: string; body: string; action: React.ReactNode }[] = [
            {
              key: "discovery",
              icon: <Sparkles className="size-5" aria-hidden />,
              title: G.nodes.discovery,
              body: undiscovered > 0 ? fmt(G.nodes.discoveryBody, { n: Math.min(DISCOVERY_BATCH, undiscovered) }) : G.nodes.discoveryDone,
              action:
                undiscovered > 0 ? (
                  <button type="button" onClick={discover} disabled={busy} className={recommended === "discovery" ? realmPrimary : nodeLink}>
                    {G.discover}
                  </button>
                ) : null,
            },
            {
              key: "training",
              icon: <Footprints className="size-5" aria-hidden />,
              title: G.nodes.training,
              body: fmt(G.nodes.trainingBody, { n: cards.length }),
              action:
                cards.length > 0 ? (
                  <Link href={`/train/?theme=${theme.id}`} className={recommended === "training" ? realmPrimary : nodeLink}>
                    {G.train}
                  </Link>
                ) : null,
            },
            {
              key: "rest",
              icon: <Tent className="size-5" aria-hidden />,
              title: G.nodes.rest,
              body: due + mistakes > 0 ? fmt(G.nodes.restBody, { n: due, m: mistakes }) : G.nodes.restEmpty,
              action:
                due + mistakes > 0 ? (
                  <Link href="/review/?start=due" className={recommended === "rest" ? realmPrimary : nodeLink}>
                    {t.learn.today.startReview}
                  </Link>
                ) : null,
            },
            {
              key: "gate",
              icon: cleared ? <Castle className="size-5" aria-hidden /> : <Swords className="size-5" aria-hidden />,
              title: `${G.nodes.gate} · ${N.boss(boss)}`,
              body: cleared
                ? G.cleared
                : `${G.reqCollect} ${gate.requirements[0].have}/${gate.requirements[0].need} · ${fmt(G.reqTrained, { l: gate.requirements[1].level ?? 0 })} ${gate.requirements[1].have}/${gate.requirements[1].need} · ${fmt(G.reqSkilled, { l: gate.requirements[2].level ?? 0 })} ${gate.requirements[2].have}/${gate.requirements[2].need}`,
              action: (
                <Link href={`/boss/?id=${boss.id}`} className={recommended === "gate" ? realmPrimary : nodeLink}>
                  {G.toGate}
                </Link>
              ),
            },
          ];

          return (
            <section key={region.id} className="rounded-3xl border border-white/10 bg-black/25 p-5 backdrop-blur-sm sm:p-6">
              {!N.en && <p className="text-xs font-semibold tracking-widest text-[var(--gold)] uppercase">{region.nameEn}</p>}
              <h2 className="mt-1 text-xl font-semibold">{N.region(region)}</h2>
              <p className="mt-1 text-sm text-muted">{N.lore(region)}</p>
              <p className="mt-2 text-xs text-muted">
                {N.theme(theme)} · {fmt(G.cards, { n: `${cards.length}/${theme.words.length}` })}
              </p>

              <ol className="relative mt-5 space-y-3 before:absolute before:top-4 before:bottom-4 before:left-[1.2rem] before:border-l before:border-dashed before:border-[var(--gold)]/30">
                {nodes.map((node) => {
                  const rec = node.key === recommended;
                  return (
                    <li key={node.key} className={`relative flex flex-wrap items-center gap-3 rounded-2xl p-3 ${rec ? "bg-white/5 ring-1 ring-[var(--primary)]/40" : ""}`}>
                      <span
                        className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border ${
                          rec ? "border-[var(--primary)] bg-[#16202b] text-[var(--primary)]" : "border-white/15 bg-[#121820] text-muted"
                        }`}
                      >
                        {node.icon}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 font-medium">
                          {node.title}
                          {rec && <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs text-[var(--primary)]">{G.recommended}</span>}
                        </span>
                        <span className="block text-sm text-muted">{node.body}</span>
                      </span>
                      {node.action && <span className="w-full pl-13 sm:w-auto sm:pl-0">{node.action}</span>}
                    </li>
                  );
                })}
              </ol>

              {found.length > 0 && (
                <div key={found[0]} ref={revealRef} className="realm-rise mt-5 scroll-mt-24 border-t border-white/10 pt-5">
                  <p className="mb-3 text-sm font-medium text-[var(--gold)]">{fmt(G.discovered, { n: found.length })}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {found.map((id, i) => {
                      const card = data.vocabulary.find((v) => v.id === id);
                      if (!card) return null;
                      return (
                        <div key={id} data-fx-card={id} className="realm-deal" style={{ animationDelay: `${i * 90}ms` }}>
                          <div>
                            <CardTile card={card} mastery={data.mastery.get(id)} />
                          </div>
                          {card.exampleSentence && (
                            <p className="mt-1.5 px-1 text-xs text-muted">
                              {card.exampleSentence}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <Link href={`/train/?theme=${theme.id}`} className={`${realmPrimary} mt-4 w-full`}>
                    {G.train}
                  </Link>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* The seven sins: Kai's own word collections, one region each. */}
      <section className="mt-10">
        <div className="flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-2xl">{G.sins.title}</h2>
            <p className="mt-1 text-sm text-muted">{G.sins.subtitle}</p>
          </div>
          {/* The sealed gate: the seven sin bosses wait behind it. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art("gate-seven")} alt="" aria-hidden draggable={false} decoding="async" className="h-24 w-auto shrink-0 select-none drop-shadow-[0_0_18px_rgba(235,201,143,0.25)] sm:h-28" />
        </div>
        {(() => {
          const all = sinStates(data, dueIds);
          const active = all.filter((st) => st.cards.length > 0);
          const empty = all.filter((st) => st.cards.length === 0);
          // One gold action on the screen: the first sin that still has cards to re-test (Pride first).
          const lead = (active.find((st) => st.pending > 0) ?? active[0])?.sin.id;
          return (
            <>
              {active.length > 0 && (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {active.map((st) => {
                    const { sin, cards, pending, due, levels, gate } = st;
                    const placed = levels.reduce((a, b) => a + b, 0);
                    const action = pending > 0 ? { href: `/train/?theme=${sin.id}&retest=1`, label: G.sins.retest } : { href: `/train/?theme=${sin.id}`, label: G.train };
                    return (
                      <section key={sin.id} className="relative overflow-hidden rounded-2xl border bg-black/25 p-4" style={{ borderColor: `${sin.color}55` }}>
                        <SinAura sin={sin.id as SinElement} />
                        {/* The sin's island, the land these words come from. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={art(`island-${sin.id}`)}
                          alt=""
                          aria-hidden
                          draggable={false}
                          decoding="async"
                          className="pointer-events-none absolute -top-3 -right-4 w-36 select-none opacity-90 drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)] sm:w-40"
                        />
                        <div className="relative flex items-center gap-3">
                          <SinMedallion sin={sin} className="size-12 shrink-0" />
                          <div className="min-w-0 flex-1 pr-28 sm:pr-32">
                            <h3 className="font-display text-lg">
                              {N.sin(sin)} {!N.en && <span className="text-sm text-muted">{sin.nameEn}</span>}
                            </h3>
                            <p className="text-xs text-muted">
                              {sin.character} · {fmt(G.sins.element, { e: N.element(sin) })} · {N.topics(sin)}
                            </p>
                          </div>
                        </div>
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
                        <div className="relative mt-3 flex flex-wrap gap-2">
                          <Link href={action.href} className={sin.id === lead ? realmPrimary : nodeLink}>
                            {action.label}
                          </Link>
                          {due > 0 && (
                            <Link href="/review/?start=due" className={nodeLink}>
                              {t.learn.today.startReview}
                            </Link>
                          )}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
              {empty.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-dashed border-white/10 p-4">
                  <ul className="flex flex-1 flex-wrap gap-x-4 gap-y-3">
                    {empty.map(({ sin }) => (
                      <li key={sin.id} className="flex items-center gap-2" title={`${sin.character} · ${N.topics(sin)}`}>
                        <SinMedallion sin={sin} dim className="size-9 shrink-0" />
                        <span className="text-sm text-muted">{N.sin(sin)}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/collection/?import=1" className={active.length ? nodeLink : realmPrimary}>
                    {G.import.open}
                  </Link>
                </div>
              )}
            </>
          );
        })()}
      </section>
    </RealmFrame>
  );
}

const nodeLink =
  "inline-flex h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-text transition-transform duration-100 hover:border-[var(--primary)]/50 active:scale-[0.97] disabled:opacity-40";

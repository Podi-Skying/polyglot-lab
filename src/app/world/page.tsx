"use client";

import { useState } from "react";
import Link from "next/link";
import { Castle, Footprints, Lock, Sparkles, Swords, Tent } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { art } from "@/components/game/Art";
import { BOSSES, DISCOVERY_BATCH, REGIONS, themeById } from "@/data/realms";
import { discoverCards } from "@/lib/db/cards";
import { regionState, type RegionNode } from "@/lib/cards/region";
import { CardTile, GameSwitch, RealmFrame, realmPrimary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";


export default function WorldPage() {
  const { t } = useI18n();
  const G = t.learn.game;
  const { data, today, english, dueIds } = useGameData();
  const [found, setFound] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  if (!data) return <RealmFrame>{t.loading}</RealmFrame>;

  return (
    <RealmFrame>
      <GameSwitch current="world" />
      <h1 className="text-2xl font-semibold">{G.worldTitle}</h1>
      <p className="mt-1 text-sm text-muted">{G.worldSubtitle}</p>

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
                    {region.name} <span className="text-sm font-normal text-muted">{region.nameEn}</span>
                  </h2>
                  <p className="text-sm text-muted">
                    {region.lore} {G.comingSoon}
                  </p>
                </div>
              </section>
            );

          const theme = themeById(region.themeId)!;
          const boss = BOSSES.find((b) => b.id === region.bossId)!;
          const { cards, undiscovered, due, mistakes, gate, cleared, recommended } = regionState(theme, boss, data, dueIds);

          const discover = async () => {
            if (!english) return;
            setBusy(true);
            try {
              setFound(await discoverCards(theme.id, english.id, today));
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
              title: `${G.nodes.gate} · ${boss.nameZh}`,
              body: cleared
                ? G.cleared
                : `${G.reqCollect} ${gate.requirements[0].have}/${gate.requirements[0].need} · ${G.reqTrained} ${gate.requirements[1].have}/${gate.requirements[1].need} · ${G.reqSkilled} ${gate.requirements[2].have}/${gate.requirements[2].need}`,
              action: (
                <Link href={`/boss/?id=${boss.id}`} className={recommended === "gate" ? realmPrimary : nodeLink}>
                  {G.toGate}
                </Link>
              ),
            },
          ];

          return (
            <section key={region.id} className="rounded-3xl border border-white/10 bg-black/25 p-5 backdrop-blur-sm sm:p-6">
              <p className="text-xs font-semibold tracking-widest text-[var(--gold)] uppercase">{region.nameEn}</p>
              <h2 className="mt-1 text-xl font-semibold">{region.name}</h2>
              <p className="mt-1 text-sm text-muted">{region.lore}</p>
              <p className="mt-2 text-xs text-muted">
                {theme.name} · {fmt(G.cards, { n: `${cards.length}/${theme.words.length}` })}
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
                          {rec && <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-[11px] text-[var(--primary)]">{G.recommended}</span>}
                        </span>
                        <span className="block text-sm text-muted">{node.body}</span>
                      </span>
                      {node.action && <span className="w-full pl-13 sm:w-auto sm:pl-0">{node.action}</span>}
                    </li>
                  );
                })}
              </ol>

              {found.length > 0 && (
                <div className="realm-rise mt-5 border-t border-white/10 pt-5">
                  <p className="mb-3 text-sm font-medium text-[var(--gold)]">{fmt(G.discovered, { n: found.length })}</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {found.map((id) => {
                      const card = data.vocabulary.find((v) => v.id === id);
                      if (!card) return null;
                      return (
                        <div key={id}>
                          <CardTile card={card} mastery={data.mastery.get(id)} />
                          {card.exampleSentence && (
                            <p className="mt-1.5 px-1 text-xs text-muted">
                              {card.exampleSentence}
                              <br />
                              {card.exampleTranslation}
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
    </RealmFrame>
  );
}

const nodeLink =
  "inline-flex h-10 items-center justify-center rounded-xl border border-white/10 px-4 text-sm font-medium text-text transition-transform duration-100 hover:border-[var(--primary)]/50 active:scale-[0.97] disabled:opacity-40";

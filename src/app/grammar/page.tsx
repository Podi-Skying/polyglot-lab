"use client";

import Link from "next/link";
import { Lock } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { art } from "@/components/game/Art";
import { GameSwitch, RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { WorldTabs } from "@/components/grammar/WorldTabs";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { grammarPoint } from "@/data/japanese";
import { chapterStates, dueGrammar, grammarStage, learnedCards, workshopNext } from "@/lib/japanese/progress";

export default function GrammarPage() {
  const { t, locale } = useI18n();
  const G = t.grammar;
  const en = locale === "en";
  const { attempts, japanese, today } = useGrammarData();

  if (!attempts) return <RealmFrame>{t.loading}</RealmFrame>;

  const chapters = chapterStates(attempts);
  const due = new Set(dueGrammar(attempts, today));
  const learned = learnedCards(attempts);
  const next = workshopNext(attempts, today);
  const nextHref = next.kind === "review" ? "/grammar/play/?review=1" : next.kind === "chapter" ? `/grammar/play/?chapter=${next.chapter.id}` : null;
  const nextLabel = next.kind === "review" ? fmt(G.reviewDue, { n: next.due }) : next.kind === "chapter" ? fmt(G.continueChapter, { chapter: en ? next.chapter.nameEn : next.chapter.name }) : null;

  return (
    <RealmFrame>
      <GameSwitch current="world" />
      <WorldTabs current="ja" />

      <section className="relative overflow-hidden rounded-3xl border border-[var(--gold)]/25">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("scene-archive")} alt="" aria-hidden className="absolute inset-0 size-full object-cover brightness-[0.55]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0e1522]/95 via-[#0e1522]/70 to-transparent" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("cat-explorer")} alt="" aria-hidden className="absolute -right-4 bottom-0 hidden h-[115%] object-contain sm:block" />
        <div className="relative max-w-md p-5 sm:p-7">
          <h1 className="font-display text-2xl sm:text-3xl">
            {G.region} {!en && <span className="block text-sm font-normal text-muted">{G.regionEn}</span>}
          </h1>
          <p className="mt-2 text-sm text-text/85">{G.lore}</p>
          {!japanese ? (
            <>
              <p className="mt-4 text-sm text-[var(--warning)]">{G.needJapanese}</p>
              <Link href="/languages/" className={`${realmPrimary} mt-3`}>
                {G.addJapanese}
              </Link>
            </>
          ) : nextHref && nextLabel ? (
            <Link href={nextHref} className={`${realmPrimary} mt-5`}>
              {nextLabel}
            </Link>
          ) : (
            <p className="mt-4 text-sm text-muted">{G.allDone}</p>
          )}
        </div>
      </section>

      <ol className="mt-6 space-y-4">
        {chapters.map((c, i) => (
          <li key={c.chapter.id}>
            <section className={`rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm sm:p-5 ${c.unlocked ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs tracking-wide text-muted">{fmt(G.chapter, { n: i + 1 })}</p>
                  <h2 className="mt-0.5 flex items-center gap-2 text-lg font-semibold">
                    {!c.unlocked && <Lock className="size-4 shrink-0" aria-hidden />}
                    {en ? c.chapter.nameEn : c.chapter.name}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{c.unlocked ? (en ? c.chapter.loreEn : c.chapter.lore) : G.locked}</p>
                </div>
                <span className={`shrink-0 text-sm tabular-nums ${c.cleared ? "text-[var(--success)]" : "text-muted"}`}>{fmt(G.progress, { done: c.done, total: c.total })}</span>
              </div>

              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {c.points.map(({ id, mastery }) => {
                  const p = grammarPoint(id)!;
                  const stage = grammarStage(mastery, learned.has(id));
                  return (
                    <li key={id} className={`flex items-center gap-3 rounded-xl border bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-2 ${stage === "new" ? "border-dashed border-white/10" : "border-white/15"}`}>
                      <span lang="ja" className={`flex h-10 min-w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 px-1.5 font-semibold whitespace-nowrap text-[var(--gold)] ${p.label.length > 2 ? "text-xs" : "text-sm"}`}>
                        {p.label}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{en ? p.titleEn : p.title}</span>
                        <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
                          {stage === "new" ? <span className="text-muted">{G.stages.new}</span> : <StageLabel level={mastery.level} />}
                          {stage !== "new" && <span className="text-muted">· {G.stages[stage]}</span>}
                          {due.has(id) && <span className="text-[var(--warning)]">· {t.learn.game.due}</span>}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>

              {c.unlocked && japanese && (
                <Link href={`/grammar/play/?chapter=${c.chapter.id}`} className={`${realmSecondary} mt-3`}>
                  {c.cleared ? G.practiseAgain : G.play}
                </Link>
              )}
            </section>
          </li>
        ))}
      </ol>
    </RealmFrame>
  );
}

"use client";

import { Loading } from "@/components/ui/Loading";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Check, Tent } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { useHallText } from "@/components/english/text";
import { useWhen } from "@/components/learning/RoundReport";
import { getDB } from "@/lib/db";
import { EG_POINTS, EG_PREFIX } from "@/data/englishGrammar";
import { SayButton } from "@/components/game/SayButton";
import { dueEnglishGrammar, egChapterStates, egLearned, nextChapter } from "@/lib/english/grammar";

export default function EnglishGrammarPage() {
  const { t, locale } = useI18n();
  const H = useHallText();
  const en = locale === "en";
  const { languages, today } = useAppData();
  const when = useWhen(today);
  const english = languages.find((l) => l.code === "en");
  const attempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(EG_PREFIX).toArray(), []);

  if (!attempts) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  const chapters = egChapterStates(attempts);
  const due = new Set(dueEnglishGrammar(attempts, today));
  const learned = egLearned(attempts);
  const nextId = nextChapter(attempts);
  const next = chapters.find((c) => c.chapter.id === nextId)!.chapter;
  const recommended = due.size > 0 ? "review" : "learn";
  const nodes = [
    { key: "learn", icon: BookOpen, title: fmt(H.continue, { chapter: en ? next.nameEn : next.name }), body: en ? next.loreEn : next.lore, href: `/english-grammar/play/?chapter=${next.id}` },
    { key: "review", icon: Tent, title: H.review, body: due.size ? fmt(H.due, { n: due.size }) : H.reviewNone, href: due.size ? "/english-grammar/play/?review=1" : null },
  ];

  return (
    <RealmFrame backdrop={false}>
      <Link href="/world/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {H.world}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">
          {H.title} {H.titleEn && <span className="block text-sm font-normal text-muted">{H.titleEn}</span>}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{H.lore}</p>
        <p className="mt-3 text-sm text-muted">{fmt(H.progress, { done: learned.size, total: EG_POINTS.length })}</p>
        {!english && <p className="mt-3 text-sm text-[var(--warning)]">{H.needEnglish}</p>}
      </section>

      {english && (
        <section className="mt-5 rounded-3xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm sm:p-5">
          <ol className="space-y-2">
            {nodes.map((node) => {
              const rec = node.key === recommended;
              return (
                <li key={node.key} className={`flex flex-wrap items-center gap-3 rounded-2xl p-3 ${rec ? "bg-white/5 ring-1 ring-[var(--primary)]/40" : ""} ${node.href ? "" : "opacity-60"}`}>
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-full border ${rec ? "border-[var(--primary)] text-[var(--primary)]" : "border-white/15 text-muted"}`}>
                    <node.icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">
                      {node.title}
                      {rec && node.href && <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs text-[var(--primary)]">{t.learn.game.recommended}</span>}
                    </span>
                    <span className="block text-sm text-muted">{node.body}</span>
                  </span>
                  {node.href && (
                    <Link href={node.href} className={`${rec ? realmPrimary : realmSecondary} w-full sm:w-auto`}>
                      {H.practise}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <ol className="mt-6 space-y-4">
        {chapters.map((c, i) => (
          <li key={c.chapter.id}>
            <section className="rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs tracking-wide text-muted">{fmt(H.hall, { n: i + 1 })}</p>
                  <h2 className="mt-0.5 text-lg font-semibold">{en ? c.chapter.nameEn : c.chapter.name}</h2>
                  <p className="mt-1 text-sm text-muted">{en ? c.chapter.loreEn : c.chapter.lore}</p>
                </div>
                <span className={`flex shrink-0 flex-col items-end text-sm tabular-nums ${c.done === c.total ? "text-[var(--success)]" : "text-muted"}`}>
                  <span className="flex items-center gap-1">
                    {c.done === c.total && <Check className="size-4" aria-hidden />}
                    {fmt(H.count, { done: c.done, total: c.total })}
                  </span>
                  <span className="text-xs">{c.done === c.total ? H.cleared : fmt(H.leftToClear, { n: c.total - c.done })}</span>
                </span>
              </div>
              {/* The hall being worked on says how it is cleared. */}
              {c.chapter.id === nextId && c.done < c.total && <p className="mt-2 rounded-lg bg-white/5 px-3 py-2 text-xs text-text/85">{H.clearHow}</p>}
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {c.points.map(({ point, mastery }) => (
                  <li key={point.id} className={`rounded-xl border bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-2 ${mastery.attempts ? "border-white/15" : "border-dashed border-white/10"}`}>
                    <p className="text-sm font-medium">{point.titleEn}</p>
                    {!en && <p className="text-xs text-muted">{point.title}</p>}
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs">
                      {mastery.attempts ? <StageLabel level={mastery.level} /> : <span className="text-muted">{H.new}</span>}
                      {due.has(point.id) ? (
                        <span className="text-[var(--warning)]">· {t.learn.game.due}</span>
                      ) : mastery.attempts > 0 && mastery.level < 7 ? (
                        <span className="text-muted">· {fmt(H.canLevel, { when: when(mastery.nextDue) })}</span>
                      ) : null}
                    </p>
                    <details className="mt-1 text-xs text-muted">
                      <summary className="cursor-pointer select-none py-1">{H.rule}</summary>
                      <p className="mt-1">{en ? point.ruleEn : point.rule}</p>
                      <p className="mt-1 flex items-center gap-1">
                        <span lang="en" className="flex-1 italic">{point.example}</span>
                        <SayButton text={point.example} className="size-9" />
                      </p>
                    </details>
                  </li>
                ))}
              </ul>
              {english && (
                <Link href={`/english-grammar/play/?chapter=${c.chapter.id}`} className={`${c.chapter.id === nextId && c.done < c.total ? realmPrimary : realmSecondary} mt-3`}>
                  {c.done === c.total ? H.again : H.practise}
                </Link>
              )}
            </section>
          </li>
        ))}
      </ol>
    </RealmFrame>
  );
}

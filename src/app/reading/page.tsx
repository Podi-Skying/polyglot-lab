"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Headphones } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { useReadingText } from "@/components/reading/text";
import { READING_ARTICLES, wordCount } from "@/data/reading";
import { loadReading, READING_GOAL, totalWordsRead, type ReadingProgress } from "@/lib/reading";

/**
 * The Reading Room (Kai, 2026-12-08): new words come from reading, not from cards dealt by the app. The
 * articles, easier first, with what was read and added, and the running total towards a million words.
 */
export default function ReadingPage() {
  const { locale } = useI18n();
  const R = useReadingText();
  const { languages } = useAppData();
  const english = languages.find((l) => l.code === "en");
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  useEffect(() => setProgress(loadReading()), []);
  const total = progress ? totalWordsRead(progress) : 0;
  const nf = new Intl.NumberFormat(locale === "en" ? "en-GB" : "zh-TW");

  return (
    <RealmFrame backdrop={false}>
      <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {R.world}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">
          {R.title} {R.titleEn && <span className="block text-sm font-normal text-muted">{R.titleEn}</span>}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{R.lore}</p>
        <div className="mt-4 rounded-2xl bg-white/5 p-3">
          <p className="text-xs text-muted">{R.total}</p>
          <p className="mt-1 font-display text-2xl tabular-nums">{fmt(R.totalOf, { n: nf.format(total) })}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
            <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.min(100, (total / READING_GOAL) * 100)}%`, minWidth: total ? 4 : 0 }} />
          </div>
          <p className="mt-2 text-xs text-muted">{R.totalNote}</p>
        </div>
        {!english && <p className="mt-3 text-sm text-[var(--warning)]">{R.needEnglish}</p>}
      </section>

      {english && (
        <ol className="mt-5 grid gap-3 sm:grid-cols-2">
          {READING_ARTICLES.map((a, i) => {
            const read = progress?.read[a.id];
            const added = progress?.added[a.id]?.length ?? 0;
            const words = wordCount(a);
            const next = !read && READING_ARTICLES.slice(0, i).every((x) => progress?.read[x.id]);
            return (
              <li key={a.id} className={`flex flex-col rounded-3xl border bg-black/25 p-4 backdrop-blur-sm ${next ? "border-[var(--primary)]/50" : "border-white/10"}`}>
                <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="rounded-md border border-white/15 px-1.5 py-0.5 font-semibold text-text/85">{a.level}</span>
                  <span>{a.topic}</span>
                  <span>· {fmt(R.words, { n: words })}</span>
                  <span>· {fmt(R.minutes, { n: Math.max(1, Math.round(words / 150)) })}</span>
                </p>
                <h2 className="mt-2 font-display text-xl" lang="en">
                  {a.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm text-text/75" lang="en">
                  {a.paragraphs[0]}
                </p>
                {(read || added > 0) && (
                  <p className="mt-2 flex items-center gap-2 text-xs text-[var(--primary)]">
                    {read && (
                      <span className="inline-flex items-center gap-1">
                        <Check className="size-3" aria-hidden /> {R.read}
                      </span>
                    )}
                    {added > 0 && <span>{fmt(R.addedN, { n: added })}</span>}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap gap-2 pt-3">
                  <Link href={`/reading/read/?id=${a.id}`} className={next ? realmPrimary : realmSecondary}>
                    {read ? R.again : R.open}
                  </Link>
                  <Link href={`/reading/listen/?id=${a.id}`} className={realmGhost}>
                    <Headphones className="size-4" aria-hidden />
                    {R.listen}
                    {!!progress?.listens[a.id] && <span className="tabular-nums text-muted">· {progress.listens[a.id]}</span>}
                  </Link>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </RealmFrame>
  );
}

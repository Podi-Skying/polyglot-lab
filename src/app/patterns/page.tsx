"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { Loading } from "@/components/ui/Loading";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { usePatternText } from "@/components/patterns/text";
import { getDB } from "@/lib/db";
import { masteryMap } from "@/lib/cards/mastery";
import { loadPatternProgress, patternState, patternStats, type PatternProgress } from "@/lib/patterns";
import { PATTERNS, kidPairs, type PatternLayer } from "@/data/patterns";

const LAYERS: PatternLayer[] = ["word-family", "word-building", "sound-spelling"];

/**
 * The Pattern Workshop (P16, docs/PATTERN_SYSTEM.md): rules that turn a word you know into a word you
 * don't. This page lists them by layer with their progress and two measures: words worked out right on
 * first sight, and real families told apart from look-alikes.
 */
export default function PatternsPage() {
  const { t, locale } = useI18n();
  const P = usePatternText();
  const zh = locale !== "en";
  const { languages } = useAppData();
  const english = languages.find((l) => l.code === "en");
  const cards = useLiveQuery(() => getDB().vocabulary.where("languageId").equals("lang-en").toArray(), []);
  const attempts = useLiveQuery(() => getDB().cardAttempts.toArray(), []);
  const [progress, setProgress] = useState<PatternProgress>({ guesses: [] });
  useEffect(() => setProgress(loadPatternProgress()), []);

  const states = useMemo(() => {
    if (!cards || !attempts) return null;
    const mine = new Set(cards.map((c) => c.id));
    const mastery = masteryMap(cards, attempts.filter((a) => mine.has(a.cardId)), []);
    return PATTERNS.map((p) => ({ pattern: p, ...patternState(p, cards, (id) => mastery.get(id)?.level) }));
  }, [cards, attempts]);

  if (!states) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  const stats = patternStats(progress);
  const masteredN = states.filter((s) => s.mastered).length;
  const layerTitle = { "word-family": P.layer_word_family, "word-building": P.layer_word_building, "sound-spelling": P.layer_sound_spelling };

  return (
    <RealmFrame backdrop={false}>
      <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {P.world}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">
          {P.title} {P.titleEn && <span className="block text-sm font-normal text-muted">{P.titleEn}</span>}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{P.lore}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/5 p-3">
            <dt className="text-xs text-muted">{P.mastered}</dt>
            <dd className="mt-1 font-display text-2xl tabular-nums">
              {masteredN} <span className="text-base text-muted">/ {PATTERNS.length}</span>
            </dd>
            <dd className="mt-1 text-xs text-muted">{P.masteredNote}</dd>
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <dt className="text-xs text-muted">{P.guessed}</dt>
            {stats.total ? (
              <dd className="mt-1 font-display text-2xl tabular-nums">
                {stats.rate}% <span className="text-base text-muted">({stats.correct} / {stats.total})</span>
              </dd>
            ) : (
              <dd className="mt-1 text-sm text-muted">{P.guessedNone}</dd>
            )}
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <dt className="text-xs text-muted">{P.family}</dt>
            {stats.familyTotal ? (
              <dd className="mt-1 font-display text-2xl tabular-nums">
                {stats.familyRate}% <span className="text-base text-muted">({stats.familyTotal})</span>
              </dd>
            ) : (
              <dd className="mt-1 text-sm text-muted">{P.familyNone}</dd>
            )}
          </div>
        </dl>
        {!english && <p className="mt-3 text-sm text-[var(--warning)]">{P.needEnglish}</p>}
      </section>

      {english &&
        LAYERS.map((layer) => (
          <section key={layer} className="mt-6">
            <h2 className="font-display text-lg">{layerTitle[layer]}</h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {states
                .filter((s) => s.pattern.layer === layer)
                .sort((a, b) => Number(!!b.pattern.kid) - Number(!!a.pattern.kid))
                .map(({ pattern, cards: held, started, complete, mastered, atLevel, kidDone, twoDone, twoHave }) => (
                  <li key={pattern.id} className="flex flex-col rounded-3xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm">
                    <h3 className="flex flex-wrap items-center gap-2 font-display text-xl tracking-wide" lang="en">
                      {pattern.title}
                      {mastered && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                          <Check className="size-3" aria-hidden /> {P.masteredBadge}
                        </span>
                      )}
                    </h3>
                    <p className="mt-1 text-sm text-text/85" lang="en">
                      {(kidPairs(pattern).length ? kidPairs(pattern) : pattern.examples)
                        .slice(0, 3)
                        .map((e) => `${e.from} → ${e.to}`)
                        .join(" · ")}
                    </p>
                    {zh && <p className="mt-1 text-xs text-muted">{pattern.zh.rule}</p>}
                    <p className="mt-3 text-xs text-muted">
                      {fmt(P.words, { have: held.length, total: pattern.examples.length })}
                      {started && <> · {fmt(P.atLevel, { n: atLevel })}</>}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pattern.kid && (
                        <Link href={`/patterns/kid/?id=${pattern.id}`} className={kidDone ? realmSecondary : realmPrimary}>
                          {kidDone ? P.level1Done : P.level1}
                        </Link>
                      )}
                      {!twoDone &&
                        (kidDone ? (
                          <Link href={`/patterns/play/?id=${pattern.id}`} className={pattern.kid ? realmPrimary : twoHave ? realmSecondary : realmPrimary}>
                            {pattern.kid ? P.level2 : twoHave ? P.continue : P.start}
                          </Link>
                        ) : (
                          <span className="inline-flex min-h-11 items-center rounded-full border border-white/10 px-4 text-xs text-muted">
                            {P.level2} · {P.level2Locked}
                          </span>
                        ))}
                      {started && (
                        <Link href={`/train/?ids=${held.map((c) => c.id).join(",")}`} className={complete ? realmPrimary : realmSecondary}>
                          {P.review}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          </section>
        ))}
    </RealmFrame>
  );
}

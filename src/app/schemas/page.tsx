"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { Loading } from "@/components/ui/Loading";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { SchemaPicture } from "@/components/schemas/SchemaPicture";
import { useSchemaText } from "@/components/schemas/text";
import { getDB } from "@/lib/db";
import { masteryMap } from "@/lib/cards/mastery";
import { guessStats, loadSchemaProgress, schemaState, type SchemaProgress } from "@/lib/schemas";
import { SCHEMAS } from "@/data/schemas";

/**
 * The Schema Workshop (Kai, 2026-12-08): eight image schemas, each a picture that turns small words into
 * guessable phrases. This page lists them with their progress and the two compounding measures: schemas
 * mastered, and how often an unseen phrase is guessed right from its picture.
 */
export default function SchemasPage() {
  const { t, locale } = useI18n();
  const S = useSchemaText();
  const zh = locale !== "en";
  const { languages } = useAppData();
  const english = languages.find((l) => l.code === "en");
  const cards = useLiveQuery(() => getDB().vocabulary.where("languageId").equals("lang-en").toArray(), []);
  const attempts = useLiveQuery(() => getDB().cardAttempts.toArray(), []);
  const [progress, setProgress] = useState<SchemaProgress>({ guesses: [] });
  useEffect(() => setProgress(loadSchemaProgress()), []);

  const states = useMemo(() => {
    if (!cards || !attempts) return null;
    const mine = new Set(cards.map((c) => c.id));
    const mastery = masteryMap(cards, attempts.filter((a) => mine.has(a.cardId)), []);
    return SCHEMAS.map((s) => ({ schema: s, ...schemaState(s, cards, (id) => mastery.get(id)?.level) }));
  }, [cards, attempts]);

  if (!states) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  const stats = guessStats(progress);
  const masteredN = states.filter((s) => s.mastered).length;

  return (
    <RealmFrame backdrop={false}>
      <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {S.world}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">
          {S.title} {S.titleEn && <span className="block text-sm font-normal text-muted">{S.titleEn}</span>}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{S.lore}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-white/5 p-3">
            <dt className="text-xs text-muted">{S.mastered}</dt>
            <dd className="mt-1 font-display text-2xl tabular-nums">
              {masteredN} <span className="text-base text-muted">/ {SCHEMAS.length}</span>
            </dd>
            <dd className="mt-1 text-xs text-muted">{S.masteredNote}</dd>
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <dt className="text-xs text-muted">{S.guessed}</dt>
            {stats.total ? (
              <>
                <dd className="mt-1 font-display text-2xl tabular-nums">
                  {stats.rate}% <span className="text-base text-muted">({stats.correct} / {stats.total})</span>
                </dd>
                {stats.early !== null && <dd className="mt-1 text-xs text-muted">{fmt(S.trend, { early: stats.early, recent: stats.recent ?? 0 })}</dd>}
              </>
            ) : (
              <dd className="mt-1 text-sm text-muted">{S.guessedNone}</dd>
            )}
          </div>
        </dl>
        {!english && <p className="mt-3 text-sm text-[var(--warning)]">{S.needEnglish}</p>}
      </section>

      {english && (
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {states.map(({ schema, cards: held, started, complete, mastered, atLevel }) => (
            <li key={schema.id} className="flex flex-col rounded-3xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm">
              <div className="flex items-start gap-3">
                <SchemaPicture id={schema.id} className="h-16 w-24 shrink-0" />
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 font-display text-xl tracking-wide">
                    {schema.word}
                    {mastered && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs font-medium text-[var(--primary)]">
                        <Check className="size-3" aria-hidden /> {S.masteredBadge}
                      </span>
                    )}
                  </h2>
                  <p className="text-sm text-text/85" lang="en">{schema.rule}</p>
                  {zh && <p className="text-xs text-muted">{schema.zh.rule}</p>}
                </div>
              </div>
              <p className="mt-3 text-xs text-muted">
                {fmt(S.phrases, { have: held.length, total: schema.phrases.length })}
                {started && <> · {fmt(S.atLevel, { n: atLevel })}</>}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {!complete && (
                  <Link href={`/schemas/play/?id=${schema.id}`} className={started ? realmSecondary : realmPrimary}>
                    {started ? S.continue : S.start}
                  </Link>
                )}
                {started && (
                  <Link href={`/train/?ids=${held.map((c) => c.id).join(",")}`} className={complete ? realmPrimary : realmSecondary}>
                    {S.review}
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </RealmFrame>
  );
}

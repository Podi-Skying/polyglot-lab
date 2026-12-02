"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Play, Zap } from "lucide-react";
import { REVIEW_ITEM_TYPES } from "@/types";
import { useAppData } from "@/components/layout/AppProvider";
import { Button, Card, LanguageDot, PageHeader, Select } from "@/components/ui";
import { ReviewSession } from "@/components/review/ReviewSession";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { addDays } from "@/lib/dates";
import { interleave, resolveCards, type ReviewItem } from "@/lib/review/queue";

const HIDDEN_MOMENTS = [30, 60, 180, 300];

export default function ReviewPage() {
  return (
    <Suspense>
      <Review />
    </Suspense>
  );
}

function Review() {
  const { t } = useI18n();
  const L = t.learn;
  const { languages, settings, today } = useAppData();
  const params = useSearchParams();
  const [lang, setLang] = useState(params.get("lang") ?? "all");
  const [session, setSession] = useState<{ items: ReviewItem[]; deadlineMs?: number; short?: boolean } | null>(null);
  const autoStart = params.get("start");
  const autoStarted = useRef(false);

  const data = useLiveQuery(async () => {
    const all = await getDB().reviewCards.toArray();
    const resolved = await resolveCards(all);
    return resolved;
  }, []);

  // One-click start from the dashboard: ?start=due or ?start=quick (5-minute session).
  useEffect(() => {
    if (!data || !autoStart || autoStarted.current) return;
    autoStarted.current = true;
    start(autoStart === "quick" ? 300 : undefined, autoStart === "quick");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, autoStart]);

  if (!data) return <p className="text-sm text-muted">{t.loading}</p>;

  const inLang = data.filter((r) => lang === "all" || r.card.languageId === lang);
  const due = inLang.filter((r) => r.card.dueDate <= today);
  const weekEnd = addDays(today, 7);
  const upcoming = inLang.filter((r) => r.card.dueDate > today && r.card.dueDate <= weekEnd);

  function start(deadlineSeconds?: number, short = false) {
    if (!data) return;
    const inLang = data.filter((r) => lang === "all" || r.card.languageId === lang);
    const due = inLang.filter((r) => r.card.dueDate <= today);
    const sortByDue = (a: ReviewItem, b: ReviewItem) => a.card.dueDate.localeCompare(b.card.dueDate);
    let items = interleave([...due].sort(sortByDue));
    if (deadlineSeconds && items.length === 0) {
      // Hidden Moments with nothing due: review the soonest-due cards early.
      items = interleave([...inLang].sort(sortByDue).slice(0, 30));
    }
    if (items.length) setSession({ items, deadlineMs: deadlineSeconds ? deadlineSeconds * 1000 : undefined, short });
  }

  if (session) {
    return (
      <>
        <PageHeader title={L.review.title} />
        <ReviewSession
          items={session.items}
          languages={languages}
          today={today}
          ladder={settings.reviewIntervals}
          deadlineMs={session.deadlineMs}
          short={session.short}
          onExit={() => setSession(null)}
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        title={L.review.title}
        subtitle={L.review.subtitle}
        actions={
          <Select
            ariaLabel={L.review.filterLanguage}
            value={lang}
            onChange={setLang}
            className="w-44"
            options={[{ value: "all", label: L.review.allLanguages }, ...languages.map((l) => ({ value: l.id, label: l.name }))]}
          />
        }
      />

      {data.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="mx-auto max-w-md text-sm text-muted">{L.review.nothingAtAll}</p>
          <div className="mt-4 flex justify-center gap-3 text-sm font-medium">
            <Link href="/library/" className="text-primary hover:underline">
              {t.nav.library}
            </Link>
            <Link href="/materials/" className="text-primary hover:underline">
              {t.nav.materials}
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-5">
          <Card className="lg:col-span-3">
            <p className="text-sm text-muted">{L.review.dueNow}</p>
            <p className="text-5xl font-semibold tabular-nums">{due.length}</p>
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REVIEW_ITEM_TYPES.map((k) => (
                <li key={k} className="rounded-xl bg-surface-muted px-3 py-2">
                  <p className="text-xs text-muted">{L.itemTypes[k]}</p>
                  <p className="text-lg font-semibold tabular-nums">{due.filter((r) => r.kind === k).length}</p>
                </li>
              ))}
            </ul>
            {lang === "all" && languages.length > 1 && (
              <ul className="mt-4 flex flex-wrap gap-4 text-sm">
                {languages.map((l) => (
                  <li key={l.id} className="flex items-center gap-1.5">
                    <LanguageDot color={l.color} />
                    {l.name} <span className="tabular-nums text-muted">{due.filter((r) => r.card.languageId === l.id).length}</span>
                  </li>
                ))}
              </ul>
            )}
            <Button variant="primary" className="mt-6 w-full sm:w-auto" disabled={due.length === 0} onClick={() => start()}>
              <Play className="size-4" aria-hidden />
              {due.length ? `${L.review.start}（${due.length}）` : L.review.nothingDue}
            </Button>
            <p className="mt-4 text-xs text-muted">
              {L.review.upcoming}: <span className="tabular-nums">{upcoming.length}</span>
            </p>
          </Card>

          <Card className="lg:col-span-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Zap className="size-5 text-warning" aria-hidden />
              {L.review.hiddenMoments}
            </h2>
            <p className="mb-4 text-sm text-muted">{L.review.hiddenMomentsHint}</p>
            <div className="grid grid-cols-2 gap-2">
              {HIDDEN_MOMENTS.map((s) => (
                <Button key={s} variant="secondary" disabled={inLang.length === 0} onClick={() => start(s)}>
                  {s < 60 ? fmt(L.review.seconds, { n: s }) : fmt(L.review.minutes, { n: s / 60 })}
                </Button>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

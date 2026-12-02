"use client";

import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import type { Language } from "@/types";
import { Card, formatMinutes } from "@/components/ui";
import { WeekBars } from "@/components/progress/WeekBars";
import { useI18n } from "@/i18n";
import type { WeeklyStats } from "@/lib/analytics/stats";

export function WeekSummary({
  stats,
  languages,
  target,
  today,
  streak,
}: {
  stats: WeeklyStats;
  languages: Language[];
  target: number;
  today: string;
  streak: number | null;
}) {
  const { t } = useI18n();
  return (
    <Card aria-labelledby="week-title">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="week-title" className="text-lg font-semibold">
            {t.dashboard.thisWeek}
          </h2>
          <p className="text-2xl font-semibold tabular-nums">{formatMinutes(stats.totalMinutes, t)}</p>
          <p className="text-xs text-muted">
            {t.stats.daysStudied} {stats.daysStudied}/7 · {t.stats.consistencyGoal}
          </p>
        </div>
        {streak !== null && (
          <div className="rounded-xl bg-surface-muted px-3 py-2 text-right" title={t.dashboard.streakNote}>
            <p className="flex items-center justify-end gap-1 text-xs text-muted">
              <Flame className="size-3.5 text-warning" aria-hidden />
              {t.dashboard.streak}
            </p>
            <p className="text-lg font-semibold tabular-nums">
              {streak} <span className="text-xs font-normal text-muted">{t.dashboard.days}</span>
            </p>
          </div>
        )}
      </div>
      <WeekBars days={stats.days} languages={languages} target={target} today={today} height={120} />
      <Link href="/stats/" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
        {t.dashboard.seeStats}
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </Card>
  );
}

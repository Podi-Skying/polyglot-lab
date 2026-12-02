"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LEARNING_METHODS } from "@/types";
import { useAppData } from "@/components/layout/AppProvider";
import { Button, Card, LanguageDot, PageHeader, ProgressBar, formatMinutes } from "@/components/ui";
import { WeekBars } from "@/components/progress/WeekBars";
import { StudyLog } from "@/components/dashboard/StudyLog";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { addDays, parseDateKey, weekOf } from "@/lib/dates";
import { computeWeeklyStats, sumMinutes } from "@/lib/analytics/stats";

export default function StatsPage() {
  const { t, locale } = useI18n();
  const { settings, languages, today } = useAppData();
  const [anchor, setAnchor] = useState(today);
  const week = weekOf(anchor);
  const isCurrentWeek = week.includes(today);

  const data = useLiveQuery(async () => {
    const db = getDB();
    const [tasks, sessions, all] = await Promise.all([
      db.dailyTasks.where("date").between(week[0], week[6], true, true).toArray(),
      db.studySessions.where("date").between(week[0], week[6], true, true).toArray(),
      db.studySessions.toArray(),
    ]);
    return { tasks, sessions, allMinutes: sumMinutes(all) };
  }, [week[0]]);

  const fmtDay = (k: string) => parseDateKey(k).toLocaleDateString(locale, { month: "short", day: "numeric" });

  if (!data) return <p className="text-sm text-muted">{t.loading}</p>;
  const stats = computeWeeklyStats(week, data.sessions, data.tasks, today);
  const maxMethod = Math.max(1, ...LEARNING_METHODS.map((m) => stats.byMethod[m] ?? 0));

  return (
    <>
      <PageHeader
        title={t.stats.title}
        subtitle={t.stats.subtitle}
        actions={
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" aria-label={t.stats.prevWeek} onClick={() => setAnchor(addDays(week[0], -7))}>
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
            <span className="min-w-36 text-center text-sm font-medium tabular-nums">
              {fmt(t.stats.weekOf, { start: fmtDay(week[0]), end: fmtDay(week[6]) })}
            </span>
            <Button
              size="sm"
              variant="ghost"
              aria-label={t.stats.nextWeek}
              disabled={isCurrentWeek}
              onClick={() => setAnchor(addDays(week[0], 7))}
            >
              <ChevronRight className="size-4" aria-hidden />
            </Button>
            {!isCurrentWeek && (
              <Button size="sm" variant="secondary" onClick={() => setAnchor(today)}>
                {t.stats.thisWeek}
              </Button>
            )}
          </div>
        }
      />

      <dl className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={t.stats.totalTime} value={formatMinutes(stats.totalMinutes, t)} />
        <Tile label={t.stats.daysStudied} value={`${stats.daysStudied} / 7`} note={t.stats.consistencyGoal} />
        <Tile
          label={t.stats.completionRate}
          value={stats.completionRate === null ? "—" : `${Math.round(stats.completionRate * 100)}%`}
          note={`${t.stats.plannedTime} ${formatMinutes(stats.plannedMinutes, t)}`}
        />
        <Tile label={t.stats.totalHours} value={formatMinutes(data.allMinutes, t)} note={t.stats.allTime} />
      </dl>

      {isCurrentWeek && (
        <div className="mb-5">
          <StudyLog sessions={data.sessions.filter((x) => x.date === today)} languages={languages} date={today} />
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" aria-labelledby="by-day">
          <h2 id="by-day" className="mb-6 text-lg font-semibold">
            {t.stats.byDay}
          </h2>
          {stats.totalMinutes === 0 && <p className="mb-4 text-sm text-muted">{t.stats.noData}</p>}
          <WeekBars days={stats.days} languages={languages} target={settings.dailyTargetMinutes} today={today} height={200} />
          <ul className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
            {languages.map((l) => (
              <li key={l.id} className="flex items-center gap-1.5">
                <LanguageDot color={l.color} />
                {l.name}
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-5 lg:col-span-2">
          <Card aria-labelledby="by-lang">
            <h2 id="by-lang" className="mb-4 text-lg font-semibold">
              {t.stats.byLanguage}
            </h2>
            <ul className="space-y-3">
              {languages.map((l) => {
                const m = stats.byLanguage[l.id] ?? 0;
                const share = stats.totalMinutes ? Math.round((m / stats.totalMinutes) * 100) : 0;
                return (
                  <li key={l.id}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <LanguageDot color={l.color} />
                        {l.name}
                      </span>
                      <span className="tabular-nums text-muted">
                        {formatMinutes(m, t)} · {share}%
                        {l.isActive && <> ({t.stats.target} {l.priority}%)</>}
                      </span>
                    </div>
                    <ProgressBar value={m} max={stats.totalMinutes || 1} color={l.color} label={l.name} />
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card aria-labelledby="by-method">
            <h2 id="by-method" className="mb-4 text-lg font-semibold">
              {t.stats.byMethod}
            </h2>
            <ul className="space-y-3">
              {LEARNING_METHODS.map((m) => (
                <li key={m}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{t.methods[m]}</span>
                    <span className="tabular-nums text-muted">{formatMinutes(stats.byMethod[m] ?? 0, t)}</span>
                  </div>
                  <ProgressBar value={stats.byMethod[m] ?? 0} max={maxMethod} label={t.methods[m]} />
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
      {note && <dd className="mt-0.5 text-xs text-muted">{note}</dd>}
    </div>
  );
}

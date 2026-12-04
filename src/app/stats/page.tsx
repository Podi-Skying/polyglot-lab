"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { StudyLog } from "@/components/dashboard/StudyLog";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LEARNING_METHODS } from "@/types";
import { useAppData } from "@/components/layout/AppProvider";
import { Button, Card, LanguageDot, PageHeader, ProgressBar, formatMinutes } from "@/components/ui";
import { Loading } from "@/components/ui/Loading";
import { WeekBars } from "@/components/progress/WeekBars";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { addDays, parseDateKey, weekOf } from "@/lib/dates";
import { computeWeeklyStats } from "@/lib/analytics/stats";
import { masteryMap } from "@/lib/cards/mastery";
import { grammarMastery } from "@/lib/japanese/progress";
import { langIdOf, useActiveLang } from "@/lib/activeLang";
import { LevelPanel } from "@/components/progress/LevelPanel";
import { placementEstimate, recordsFor } from "@/lib/game/proficiency";
import { useCefr } from "@/lib/cefr";

const LEVELS = [1, 2, 3, 4, 5, 6, 7] as const;

/**
 * Growth log: charts only. Time per day, per language and per method for the chosen week, and where
 * the word cards stand on the Leitner ladder. Logging extra study lives on Today (⋯ → Log extra study).
 */
export default function StatsPage() {
  const { t, locale } = useI18n();
  const { settings, languages: allLanguages, today } = useAppData();
  // Only the language of the chosen portal: its time, its methods, its cards (words and grammar).
  const lang = useActiveLang();
  const langId = langIdOf(allLanguages, lang);
  const languages = allLanguages.filter((l) => l.id === langId);
  const cefr = useCefr();
  const [anchor, setAnchor] = useState(today);
  const week = weekOf(anchor);
  const isCurrentWeek = week.includes(today);

  const data = useLiveQuery(async () => {
    const db = getDB();
    const [tasks, sessions, vocabulary, attempts, logs] = await Promise.all([
      db.dailyTasks.where("date").between(week[0], week[6], true, true).toArray(),
      db.studySessions.where("date").between(week[0], week[6], true, true).toArray(),
      db.vocabulary.toArray(),
      db.cardAttempts.toArray(),
      db.reviewLogs.toArray(),
    ]);
    const levels = LEVELS.map(() => 0);
    const words = vocabulary.filter((v) => v.languageId === langId);
    for (const m of masteryMap(words, attempts, logs).values()) levels[m.level - 1]++;
    if (lang === "ja") for (const m of grammarMastery(attempts).values()) if (m.attempts > 0) levels[m.level - 1]++;
    const mine = <T extends { languageId: string }>(rows: T[]) => rows.filter((r) => r.languageId === langId);
    return { tasks: mine(tasks), sessions: mine(sessions), levels, words, attempts };
  }, [week[0], langId, lang]);

  const fmtDay = (k: string) => parseDateKey(k).toLocaleDateString(locale, { month: "short", day: "numeric" });

  if (!data) return <Loading label={t.loading} rows={3} />;
  const stats = computeWeeklyStats(week, data.sessions, data.tasks, today);
  const maxMethod = Math.max(1, ...LEARNING_METHODS.map((m) => stats.byMethod[m] ?? 0));
  const maxLevel = Math.max(1, ...data.levels);
  const cards = data.levels.reduce((a, b) => a + b, 0);

  return (
    <>
      <PageHeader
        title={t.stats.title}
        actions={
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" aria-label={t.stats.prevWeek} onClick={() => setAnchor(addDays(week[0], -7))}>
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
            <span className="min-w-36 text-center text-sm font-medium tabular-nums" aria-live="polite">
              {fmt(t.stats.weekOf, { start: fmtDay(week[0]), end: fmtDay(week[6]) })}
            </span>
            <Button size="sm" variant="ghost" aria-label={t.stats.nextWeek} disabled={isCurrentWeek} onClick={() => setAnchor(addDays(week[0], 7))}>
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

      {langId && (
        <Card className="mb-5" aria-labelledby="level">
          <h2 id="level" className="text-lg font-semibold">
            {t.learn.home.levelSection}
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">{t.learn.home.levelSectionNote}</p>
          <LevelPanel
            self={recordsFor(settings, langId, "self").at(-1)}
            exams={recordsFor(settings, langId, "official")}
            placement={lang === "en" ? placementEstimate(data.words, data.attempts, cefr) : undefined}
          />
        </Card>
      )}

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" aria-labelledby="by-day">
          <div className="mb-6 flex items-baseline justify-between gap-3">
            <h2 id="by-day" className="text-lg font-semibold">
              {t.stats.byDay}
            </h2>
            <span className="text-sm tabular-nums text-muted">
              {t.stats.totalTime} {formatMinutes(stats.totalMinutes, t)}
            </span>
          </div>
          {stats.totalMinutes === 0 && <p className="mb-4 text-sm text-muted">{t.stats.noData}</p>}
          <WeekBars days={stats.days} languages={languages} target={settings.dailyTargetMinutes} today={today} height={200} />
          <ul className="mt-4 flex flex-wrap gap-4 text-sm text-muted">
            {languages.map((l) => (
              <li key={l.id} className="flex items-center gap-1.5">
                <LanguageDot color={l.color} />
                {l.name}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-2" aria-labelledby="levels">
          <div className="mb-6 flex items-baseline justify-between gap-3">
            <h2 id="levels" className="text-lg font-semibold">
              {t.stats.cardLevels}
            </h2>
            <span className="text-sm tabular-nums text-muted">{fmt(t.stats.cardsUnit, { n: cards })}</span>
          </div>
          {cards === 0 && <p className="mb-4 text-sm text-muted">{t.stats.cardLevelsEmpty}</p>}
          <ul className="flex h-[200px] items-end gap-2" aria-label={t.stats.cardLevels}>
            {data.levels.map((n, i) => (
              <li key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1" aria-label={`Lv.${i + 1}: ${fmt(t.stats.cardsUnit, { n })}`}>
                <span className="text-xs tabular-nums text-muted" aria-hidden>
                  {n}
                </span>
                <span
                  aria-hidden
                  className="w-full rounded-t-md bg-[var(--primary)] transition-[height] duration-500 ease-out motion-reduce:transition-none"
                  style={{ height: `${(n / maxLevel) * 100}%`, minHeight: n ? 4 : 1, opacity: 0.45 + (i / 6) * 0.55 }}
                />
                <span className="text-xs text-muted" aria-hidden>
                  Lv.{i + 1}
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="lg:col-span-3" aria-labelledby="by-method">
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

        {languages.length > 1 && <Card className="lg:col-span-2" aria-labelledby="by-lang">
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
                    </span>
                  </div>
                  <ProgressBar value={m} max={stats.totalMinutes || 1} color={l.color} label={l.name} />
                </li>
              );
            })}
          </ul>
        </Card>}
      </div>
      {/* Study away from the app (a book, a class, a film) is logged here, next to the time it adds to. */}
      {isCurrentWeek && (
        <div className="mt-5">
          <StudyLog sessions={data.sessions.filter((x) => x.date === today)} languages={allLanguages} date={today} />
        </div>
      )}
    </>
  );
}

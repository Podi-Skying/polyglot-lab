"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Coffee, Languages as LanguagesIcon } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { Card, PageHeader } from "@/components/ui";
import { DailyProgress } from "@/components/dashboard/DailyProgress";
import { TaskList } from "@/components/dashboard/TaskList";
import { StudyLog } from "@/components/dashboard/StudyLog";
import { WeekSummary } from "@/components/dashboard/WeekSummary";
import { useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { parseDateKey, weekOf } from "@/lib/dates";
import { computeWeeklyStats, currentStreak } from "@/lib/analytics/stats";
import { isRestDay } from "@/lib/scheduling/plan";
import { buildTaskHints } from "@/lib/review/hints";
import { countEvidence, taskEvidence } from "@/lib/evidence/tasks";
import { quickHref, startHref } from "@/lib/evidence/start";
import { StartCard } from "@/components/dashboard/StartCard";

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const { settings, languages, today } = useAppData();
  const week = weekOf(today);

  const data = useLiveQuery(async () => {
    const db = getDB();
    const [tasks, weekTasks, weekSessions, allSessions, materials, units, cards, reviewLogs, activities] = await Promise.all([
      db.dailyTasks.where("date").equals(today).toArray(),
      db.dailyTasks.where("date").between(week[0], week[6], true, true).toArray(),
      db.studySessions.where("date").between(week[0], week[6], true, true).toArray(),
      settings.showStreak ? db.studySessions.toArray() : Promise.resolve([]),
      db.materials.toArray(),
      db.learningUnits.toArray(),
      db.reviewCards.toArray(),
      db.reviewLogs.where("date").equals(today).toArray(),
      db.learningActivities.where("date").equals(today).toArray(),
    ]);
    return { tasks, weekTasks, weekSessions, allSessions, materials, units, cards, reviewLogs, activities };
  }, [today, settings.showStreak]);

  const dateLabel = parseDateKey(today).toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  if (!data) return <p className="text-sm text-muted">{t.loading}</p>;

  const todaySessions = data.weekSessions.filter((s) => s.date === today);
  const stats = computeWeeklyStats(week, data.weekSessions, data.weekTasks, today);
  const streak = settings.showStreak ? currentStreak(data.allSessions, today) : null;
  const activeLanguages = languages.filter((l) => l.isActive);
  const rest = isRestDay(today, settings) && data.tasks.length === 0;
  const hints = buildTaskHints(languages, data.materials, data.units, data.cards, today, settings.newUnitsPerDay);
  const counts = countEvidence(data.reviewLogs, data.activities, today);
  const evidence = new Map(data.tasks.map((task) => [task.id, taskEvidence(task, todaySessions, counts)]));
  const activeIds = new Set(activeLanguages.map((l) => l.id));
  const hasCards = data.cards.some((c) => activeIds.has(c.languageId));

  return (
    <>
      <PageHeader title={t.dashboard.title} subtitle={dateLabel} />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="min-w-0 space-y-5 lg:col-span-3">
          {activeLanguages.length === 0 ? (
            <EmptyState
              icon={<LanguagesIcon className="size-6" aria-hidden />}
              title={t.dashboard.noLanguagesTitle}
              body={t.dashboard.noLanguagesBody}
              action={
                <Link href="/languages/" className="text-sm font-medium text-primary hover:underline">
                  {t.dashboard.goLanguages}
                </Link>
              }
            />
          ) : rest ? (
            <EmptyState icon={<Coffee className="size-6" aria-hidden />} title={t.dashboard.restDayTitle} body={t.dashboard.restDayBody} />
          ) : (
            <>
              <StartCard startHref={startHref(data.tasks, evidence, hints)} quickHref={quickHref(hasCards, hints)} />
              <DailyProgress tasks={data.tasks.filter((x) => x.status !== "skipped")} sessions={todaySessions} languages={languages} evidence={evidence} />
              <TaskList tasks={data.tasks} languages={languages} date={today} hints={hints} evidence={evidence} />
            </>
          )}
        </div>
        <div className="min-w-0 space-y-5 lg:col-span-2">
          <WeekSummary stats={stats} languages={languages} target={settings.dailyTargetMinutes} today={today} streak={streak} />
          <StudyLog sessions={todaySessions} languages={languages} date={today} />
        </div>
      </div>
    </>
  );
}

function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center py-10 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">{icon}</div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

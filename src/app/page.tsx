"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Coffee, Languages as LanguagesIcon } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { Card, Disclosure } from "@/components/ui";
import { Menu } from "@/components/ui/Menu";
import { TaskList } from "@/components/dashboard/TaskList";
import { ReviewPrompt, StartCard } from "@/components/dashboard/StartCard";
import { TodayProgress } from "@/components/dashboard/TodayProgress";
import { PlayerCard, QuestStats } from "@/components/dashboard/PlayerCard";
import { playerProgress } from "@/lib/game/progress";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { regenerateDailyPlan } from "@/lib/db/actions";
import { parseDateKey } from "@/lib/dates";
import { isRestDay } from "@/lib/scheduling/plan";
import { buildTaskHints } from "@/lib/review/hints";
import { countEvidence, taskEvidence } from "@/lib/evidence/tasks";
import { nextStep, quickHref } from "@/lib/evidence/start";

/**
 * Today answers one question: what should I do now? One primary action, a
 * review prompt only when something is due, a one-line progress, and the tasks.
 * Weekly charts and the study log live on the Progress page.
 */
export default function DashboardPage() {
  const { t, locale } = useI18n();
  const { settings, languages, today } = useAppData();
  const router = useRouter();

  const data = useLiveQuery(async () => {
    const db = getDB();
    // All history is needed for EXP and the streak; today's slices are filtered below.
    const [
      tasks,
      allSessions,
      materials,
      units,
      cards,
      allLogs,
      allActivities,
    ] = await Promise.all([
      db.dailyTasks.where("date").equals(today).toArray(),
      db.studySessions.toArray(),
      db.materials.toArray(),
      db.learningUnits.toArray(),
      db.reviewCards.toArray(),
      db.reviewLogs.toArray(),
      db.learningActivities.toArray(),
    ]);
    const isToday = (r: { date: string }) => r.date === today;
    return {
      tasks,
      materials,
      units,
      cards,
      allSessions,
      allLogs,
      allActivities,
      sessions: allSessions.filter(isToday),
      reviewLogs: allLogs.filter(isToday),
      activities: allActivities.filter(isToday),
    };
  }, [today]);

  const dateLabel = parseDateKey(today).toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  if (!data) return <p className="text-sm text-muted">{t.loading}</p>;

  const activeLanguages = languages.filter((l) => l.isActive);
  const activeIds = new Set(activeLanguages.map((l) => l.id));
  const rest = isRestDay(today, settings) && data.tasks.length === 0;
  const hints = buildTaskHints(
    languages,
    data.materials,
    data.units,
    data.cards,
    today,
    settings.newUnitsPerDay,
  );
  const counts = countEvidence(data.reviewLogs, data.activities, today);
  const evidence = new Map(
    data.tasks.map((task) => [
      task.id,
      taskEvidence(task, data.sessions, counts),
    ]),
  );
  const planned = data.tasks.filter((x) => x.status !== "skipped");
  const next = nextStep(data.tasks, evidence, hints);
  const due = data.cards.filter(
    (c) => activeIds.has(c.languageId) && c.dueDate <= today,
  ).length;
  const hasCards = data.cards.some((c) => activeIds.has(c.languageId));
  const player = playerProgress(
    {
      sessions: data.allSessions,
      reviewLogs: data.allLogs,
      activities: data.allActivities,
    },
    activeLanguages.map((l) => l.id),
    today,
  );
  // A brand-new learner gets the normal main quest, not a "welcome back".
  const questState =
    player.streak.state === "new" && player.streak.totalDays === 0
      ? "waiting"
      : player.streak.state;
  const verified = planned.filter(
    (x) => evidence.get(x.id)?.state === "verified",
  ).length;
  const goal = planned.reduce((sum, x) => sum + x.plannedMinutes, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="mb-3 text-xs text-muted">{dateLabel}</p>
          {activeLanguages.length > 0 && (
            <PlayerCard player={player} languages={activeLanguages} />
          )}
        </div>
        <Menu
          label={t.learn.today.pageMenu}
          items={[
            {
              label: t.dashboard.regenerate,
              onSelect: () => void regenerateDailyPlan(today),
            },
            {
              label: t.dashboard.logExtra,
              onSelect: () => router.push("/stats/?log=1"),
            },
          ]}
        />
      </div>
      {activeLanguages.length === 0 ? (
        <EmptyState
          icon={<LanguagesIcon className="size-6" aria-hidden />}
          title={t.dashboard.noLanguagesTitle}
          body={t.dashboard.noLanguagesBody}
          action={
            <Link
              href="/languages/"
              className="text-sm font-medium text-primary hover:underline"
            >
              {t.dashboard.goLanguages}
            </Link>
          }
        />
      ) : rest ? (
        <EmptyState
          icon={<Coffee className="size-6" aria-hidden />}
          title={t.dashboard.restDayTitle}
          body={t.dashboard.restDayBody}
        />
      ) : (
        <div className="space-y-5">
          <StartCard
            next={next}
            quickHref={quickHref(hasCards, hints)}
            allDone={planned.every((x) =>
              ["verified", "self_reported"].includes(
                evidence.get(x.id)?.state ?? "",
              ),
            )}
            streak={questState}
          />
          {due > 0 && next?.hint.kind !== "cards" && <ReviewPrompt due={due} />}
          <QuestStats
            player={player}
            verified={verified}
            total={planned.length}
          />
          {/* The full plan is still here, just not the first thing a procrastinator sees. */}
          <Disclosure title={fmt(t.learn.quest.fullPlan, { n: goal })}>
            <div className="space-y-4">
              <TodayProgress
                goal={goal}
                sessions={data.sessions}
                verified={verified}
                total={planned.length}
              />
              <TaskList
                tasks={data.tasks}
                languages={languages}
                hints={hints}
                evidence={evidence}
              />
            </div>
          </Disclosure>
          <Disclosure title={t.learn.quest.howExp}>
            <p className="text-sm text-muted">{t.learn.quest.howExpBody}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {t.learn.quest.rules.map((r) => (
                <li key={r}>· {r}</li>
              ))}
            </ul>
          </Disclosure>
        </div>
      )}
    </div>
  );
}

function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col items-center py-10 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        {icon}
      </div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

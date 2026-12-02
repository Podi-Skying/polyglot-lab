"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Coffee, Languages as LanguagesIcon } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { Card, PageHeader } from "@/components/ui";
import { Menu } from "@/components/ui/Menu";
import { TaskList } from "@/components/dashboard/TaskList";
import { ReviewPrompt, StartCard } from "@/components/dashboard/StartCard";
import { TodayProgress } from "@/components/dashboard/TodayProgress";
import { useI18n } from "@/i18n";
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
    const [tasks, sessions, materials, units, cards, reviewLogs, activities] = await Promise.all([
      db.dailyTasks.where("date").equals(today).toArray(),
      db.studySessions.where("date").equals(today).toArray(),
      db.materials.toArray(),
      db.learningUnits.toArray(),
      db.reviewCards.toArray(),
      db.reviewLogs.where("date").equals(today).toArray(),
      db.learningActivities.where("date").equals(today).toArray(),
    ]);
    return { tasks, sessions, materials, units, cards, reviewLogs, activities };
  }, [today]);

  const dateLabel = parseDateKey(today).toLocaleDateString(locale, { month: "long", day: "numeric", weekday: "long" });

  if (!data) return <p className="text-sm text-muted">{t.loading}</p>;

  const activeLanguages = languages.filter((l) => l.isActive);
  const activeIds = new Set(activeLanguages.map((l) => l.id));
  const rest = isRestDay(today, settings) && data.tasks.length === 0;
  const hints = buildTaskHints(languages, data.materials, data.units, data.cards, today, settings.newUnitsPerDay);
  const counts = countEvidence(data.reviewLogs, data.activities, today);
  const evidence = new Map(data.tasks.map((task) => [task.id, taskEvidence(task, data.sessions, counts)]));
  const planned = data.tasks.filter((x) => x.status !== "skipped");
  const next = nextStep(data.tasks, evidence, hints);
  const due = data.cards.filter((c) => activeIds.has(c.languageId) && c.dueDate <= today).length;
  const hasCards = data.cards.some((c) => activeIds.has(c.languageId));

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title={t.dashboard.title}
        subtitle={dateLabel}
        actions={
          <Menu
            label={t.learn.today.pageMenu}
            items={[
              { label: t.dashboard.regenerate, onSelect: () => void regenerateDailyPlan(today) },
              { label: t.dashboard.logExtra, onSelect: () => router.push("/stats/?log=1") },
            ]}
          />
        }
      />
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
        <div className="space-y-5">
          <StartCard
            next={next}
            quickHref={quickHref(hasCards, hints)}
            allDone={planned.every((x) => ["verified", "self_reported"].includes(evidence.get(x.id)?.state ?? ""))}
          />
          {due > 0 && next?.hint.kind !== "cards" && <ReviewPrompt due={due} />}
          <TodayProgress
            goal={planned.reduce((s, x) => s + x.plannedMinutes, 0)}
            sessions={data.sessions}
            verified={planned.filter((x) => evidence.get(x.id)?.state === "verified").length}
            total={planned.length}
          />
          <TaskList tasks={data.tasks} languages={languages} hints={hints} evidence={evidence} />
        </div>
      )}
    </div>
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

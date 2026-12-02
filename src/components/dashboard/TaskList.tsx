"use client";

import Link from "next/link";
import { ArrowRight, Check, RotateCcw, SkipForward, Undo2 } from "lucide-react";
import type { DailyTask, Language } from "@/types";
import { Button, Card, LanguageDot } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import type { TaskHint } from "@/lib/review/hints";
import { regenerateDailyPlan, setTaskStatus } from "@/lib/db/actions";

export function TaskList({ tasks, languages, date, hints }: { tasks: DailyTask[]; languages: Language[]; date: string; hints?: Map<string, TaskHint> }) {
  const { t } = useI18n();
  const groups = languages
    .map((lang) => ({ lang, items: tasks.filter((x) => x.languageId === lang.id).sort((a, b) => a.order - b.order) }))
    .filter((g) => g.items.length > 0);
  const allDone = tasks.length > 0 && tasks.every((x) => x.status !== "pending");

  return (
    <Card aria-labelledby="tasks-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="tasks-title" className="text-lg font-semibold">
            {t.dashboard.tasksTitle}
          </h2>
          <p className="text-sm text-muted">{t.dashboard.tasksHint}</p>
        </div>
        <Button size="sm" variant="ghost" title={t.dashboard.regenerateHint} onClick={() => regenerateDailyPlan(date)}>
          <RotateCcw className="size-4" aria-hidden />
          {t.dashboard.regenerate}
        </Button>
      </div>

      {allDone && (
        <p role="status" className="mb-4 rounded-xl bg-success/10 px-3 py-2 text-sm font-medium text-success">
          {t.dashboard.allDone}
        </p>
      )}

      <div className="space-y-5">
        {groups.map(({ lang, items }) => (
          <div key={lang.id}>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
              <LanguageDot color={lang.color} />
              {lang.name}
              <span className="font-normal text-muted">
                · {items.reduce((s, x) => s + x.plannedMinutes, 0)} {t.min}
              </span>
            </h3>
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
              {items.map((task) => (
                <TaskRow key={task.id} task={task} color={lang.color} hint={hints?.get(`${task.languageId}:${task.method}`)} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}

function TaskRow({ task, color, hint }: { task: DailyTask; color: string; hint?: TaskHint }) {
  const { t } = useI18n();
  const done = task.status === "done";
  const skipped = task.status === "skipped";
  const label = t.methods[task.method];

  return (
    <li className={`flex items-center gap-3 px-3 py-2 sm:px-4 ${skipped ? "opacity-60" : ""}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`${done ? t.dashboard.markUndone : t.dashboard.markDone}: ${label}`}
        disabled={skipped}
        onClick={() => setTaskStatus(task, done ? "pending" : "done")}
        className="flex size-11 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed"
      >
        <span
          className={`flex size-6 items-center justify-center rounded-full border-2 transition-colors ${
            done ? "border-transparent text-white" : "border-border"
          }`}
          style={done ? { background: color } : undefined}
        >
          {done && <Check className="size-4" strokeWidth={3} aria-hidden />}
        </span>
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate text-sm font-medium ${done || skipped ? "text-muted line-through" : ""}`}>{label}</p>
        {skipped && <p className="text-xs text-muted">{t.dashboard.skipped}</p>}
        {hint && !skipped && !done && <HintLink hint={hint} />}
      </div>
      <span className="shrink-0 text-sm tabular-nums text-muted">
        {task.plannedMinutes} {t.min}
      </span>
      {!done && (
        <button
          type="button"
          onClick={() => setTaskStatus(task, skipped ? "pending" : "skipped")}
          aria-label={`${skipped ? t.dashboard.unskip : t.dashboard.skip}: ${label}`}
          title={skipped ? t.dashboard.unskip : t.dashboard.skip}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-text"
        >
          {skipped ? <Undo2 className="size-4" aria-hidden /> : <SkipForward className="size-4" aria-hidden />}
        </button>
      )}
      {done && <span className="size-11 shrink-0" aria-hidden />}
    </li>
  );
}

function HintLink({ hint }: { hint: TaskHint }) {
  const { t } = useI18n();
  const H = t.learn.dashboardHints;
  const M = t.learn.materials;
  let text = "";
  switch (hint.kind) {
    case "cards":
      text = fmt(H.cardsDue, { n: hint.n ?? 0 });
      break;
    case "noCards":
      text = H.noCards;
      break;
    case "course": {
      const plan =
        hint.due && hint.range
          ? fmt(M.todayPlanBody, { due: hint.due, range: hint.range })
          : hint.due
            ? fmt(M.todayPlanDueOnly, { due: hint.due })
            : hint.range
              ? fmt(M.todayPlanNewOnly, { range: hint.range })
              : M.todayPlanNone;
      text = fmt(H.course, { title: hint.title ?? "", plan });
      break;
    }
    case "noCourse":
      text = H.noCourse;
      break;
    case "material":
      text = fmt(H.material, { title: hint.title ?? "" });
      break;
    case "noMaterial":
      text = fmt(H.noMaterial, { type: hint.materialType ? t.learn.materialTypes[hint.materialType] : "" });
      break;
  }
  const subtle = hint.kind === "noCards" || hint.kind === "noCourse" || hint.kind === "noMaterial";
  return (
    <Link href={hint.href} className={`mt-0.5 inline-flex max-w-full items-center gap-1 text-xs hover:underline ${subtle ? "text-muted" : "text-primary"}`}>
      <span className="truncate">{text}</span>
      <ArrowRight className="size-3 shrink-0" aria-hidden />
    </Link>
  );
}

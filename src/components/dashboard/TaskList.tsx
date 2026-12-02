"use client";

import Link from "next/link";
import { ChevronRight, CircleDashed, ShieldCheck } from "lucide-react";
import type { DailyTask, Language } from "@/types";
import { LanguageDot } from "@/components/ui";
import { Menu } from "@/components/ui/Menu";
import { fmt, useI18n } from "@/i18n";
import type { TaskHint } from "@/lib/review/hints";
import { setTaskStatus } from "@/lib/db/actions";
import type { TaskEvidence } from "@/lib/evidence/tasks";
import { taskHref } from "@/lib/evidence/start";

/**
 * Today's tasks as one tap target each: tapping a row starts that task.
 * Self-report and skip are secondary and live in the row's "⋯" menu.
 */
export function TaskList({
  tasks,
  languages,
  hints,
  evidence,
}: {
  tasks: DailyTask[];
  languages: Language[];
  hints?: Map<string, TaskHint>;
  evidence: Map<string, TaskEvidence>;
}) {
  const { t } = useI18n();
  const groups = languages
    .map((lang) => ({
      lang,
      items: tasks
        .filter((x) => x.languageId === lang.id)
        .sort((a, b) => a.order - b.order),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4" aria-label={t.learn.today.tasks}>
      {groups.map(({ lang, items }) => (
        <div key={lang.id}>
          <h3 className="mb-1.5 flex items-center gap-2 text-sm font-medium text-muted">
            <LanguageDot color={lang.color} />
            {lang.name}
          </h3>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {items.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                color={lang.color}
                hint={hints?.get(`${task.languageId}:${task.method}`)}
                evidence={evidence.get(task.id)}
              />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function TaskRow({
  task,
  color,
  hint,
  evidence,
}: {
  task: DailyTask;
  color: string;
  hint?: TaskHint;
  evidence?: TaskEvidence;
}) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const state = evidence?.state ?? "planned";
  const verified = state === "verified";
  const selfReported = state === "self_reported";
  const skipped = state === "skipped";
  const req = evidence?.requirement;
  const label = t.methods[task.method];

  // One short line under the title: progress if started, otherwise what verifies it.
  let detail = "";
  if (skipped) detail = "";
  else if (req && !req.verifiable) detail = E.selfReportOnly;
  else if (selfReported) detail = E.selfReportNote;
  else if (evidence && req && (state === "in_progress" || verified)) {
    const parts: string[] = [];
    if (req.minutes)
      parts.push(
        fmt(E.progressMinutes, {
          n: Math.round(evidence.activeMinutes * 10) / 10,
          target: req.minutes,
        }),
      );
    if (req.attempts)
      parts.push(
        fmt(E.progressAttempts, { n: evidence.attempts, target: req.attempts }),
      );
    detail = parts.join(" · ");
  } else if (req) {
    const parts: string[] = [];
    if (req.minutes) parts.push(fmt(E.needMinutes, { n: req.minutes }));
    const key = task.method as keyof typeof E.needAttempts;
    if (req.attempts && E.needAttempts[key])
      parts.push(fmt(E.needAttempts[key], { n: req.attempts }));
    detail = parts.join(" + ");
  }

  const icon = verified ? (
    <span
      className="flex size-6 items-center justify-center rounded-full text-white"
      style={{ background: color }}
    >
      <ShieldCheck className="size-4" strokeWidth={2.5} aria-hidden />
    </span>
  ) : state === "in_progress" ? (
    <CircleDashed className="size-6" style={{ color }} aria-hidden />
  ) : (
    <span
      className={`size-6 rounded-full border-2 ${selfReported ? "border-dashed border-warning" : "border-border"}`}
      aria-hidden
    />
  );

  const body = (
    <>
      <span className="flex size-6 shrink-0 items-center justify-center">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-sm font-medium ${skipped ? "text-muted line-through" : ""}`}
        >
          {label}
        </span>
        <span className="block truncate text-xs text-muted">
          <span
            className={
              verified
                ? "text-success"
                : state === "in_progress"
                  ? "text-primary"
                  : selfReported
                    ? "text-warning"
                    : ""
            }
          >
            {E.states[state]}
          </span>
          {detail && ` · ${detail}`}
        </span>
      </span>
      <span className="shrink-0 text-sm tabular-nums text-muted">
        {task.plannedMinutes} {t.min}
      </span>
    </>
  );

  const menu = [
    verified
      ? null
      : {
          label: selfReported ? E.undoSelfReport : E.selfReport,
          onSelect: () =>
            setTaskStatus(task, selfReported ? "pending" : "done"),
        },
    verified || selfReported
      ? null
      : {
          label: skipped ? t.dashboard.unskip : t.dashboard.skip,
          onSelect: () => setTaskStatus(task, skipped ? "pending" : "skipped"),
        },
  ].filter(
    (x): x is { label: string; onSelect: () => Promise<void> } => x !== null,
  );

  return (
    <li className={`flex items-center ${skipped ? "opacity-60" : ""}`}>
      {hint && !skipped && !verified ? (
        <Link
          href={taskHref(hint)}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-3 transition-colors hover:bg-surface-muted active:bg-surface-muted sm:pl-4"
        >
          {body}
          <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden />
        </Link>
      ) : (
        <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 pl-3 sm:pl-4">
          {body}
        </div>
      )}
      {menu.length > 0 ? (
        <Menu label={`${t.learn.today.taskMenu}: ${label}`} items={menu} />
      ) : (
        <span className="size-11 shrink-0" aria-hidden />
      )}
    </li>
  );
}

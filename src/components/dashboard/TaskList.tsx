"use client";

import Link from "next/link";
import { ArrowRight, Check, CircleDashed, RotateCcw, ShieldCheck, SkipForward, Undo2 } from "lucide-react";
import type { DailyTask, Language } from "@/types";
import { Button, Card, LanguageDot } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import type { TaskHint } from "@/lib/review/hints";
import { regenerateDailyPlan, setTaskStatus } from "@/lib/db/actions";
import type { TaskEvidence } from "@/lib/evidence/tasks";

export function TaskList({
  tasks,
  languages,
  date,
  hints,
  evidence,
}: {
  tasks: DailyTask[];
  languages: Language[];
  date: string;
  hints?: Map<string, TaskHint>;
  evidence: Map<string, TaskEvidence>;
}) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const groups = languages
    .map((lang) => ({ lang, items: tasks.filter((x) => x.languageId === lang.id).sort((a, b) => a.order - b.order) }))
    .filter((g) => g.items.length > 0);
  const allDone = tasks.length > 0 && tasks.every((x) => ["verified", "skipped"].includes(evidence.get(x.id)?.state ?? ""));

  return (
    <Card aria-labelledby="tasks-title">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="tasks-title" className="text-lg font-semibold">
            {t.dashboard.tasksTitle}
          </h2>
          <p className="text-sm text-muted">{E.tasksHint}</p>
        </div>
        <Button size="sm" variant="ghost" title={t.dashboard.regenerateHint} onClick={() => regenerateDailyPlan(date)}>
          <RotateCcw className="size-4" aria-hidden />
          {t.dashboard.regenerate}
        </Button>
      </div>

      {allDone && (
        <p role="status" className="mb-4 rounded-xl bg-success/10 px-3 py-2 text-sm font-medium text-success">
          {E.allVerified}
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
    </Card>
  );
}

function TaskRow({ task, color, hint, evidence }: { task: DailyTask; color: string; hint?: TaskHint; evidence?: TaskEvidence }) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const state = evidence?.state ?? "planned";
  const verified = state === "verified";
  const selfReported = state === "self_reported";
  const skipped = state === "skipped";
  const label = t.methods[task.method];
  const req = evidence?.requirement;

  const need: string[] = [];
  if (req?.minutes) need.push(fmt(E.needMinutes, { n: req.minutes }));
  if (req?.attempts) {
    const key = task.method as keyof typeof E.needAttempts;
    if (E.needAttempts[key]) need.push(fmt(E.needAttempts[key], { n: req.attempts }));
  }
  const progress: string[] = [];
  if (evidence && req?.minutes) progress.push(fmt(E.progressMinutes, { n: Math.round(evidence.activeMinutes * 10) / 10, target: req.minutes }));
  if (evidence && req?.attempts) progress.push(fmt(E.progressAttempts, { n: evidence.attempts, target: req.attempts }));
  if (evidence && evidence.autoChecked > 0) progress.push(fmt(E.autoAccuracy, { n: evidence.autoCorrect, total: evidence.autoChecked }));
  if (evidence && evidence.attempts > 0 && task.method !== "speaking") progress.push(fmt(E.accuracy, { n: Math.round((evidence.correct / evidence.attempts) * 100) }));

  return (
    <li className={`flex items-center gap-3 px-3 py-2 sm:px-4 ${skipped ? "opacity-60" : ""}`}>
      {verified ? (
        <span className="flex size-11 shrink-0 items-center justify-center" title={E.states.verified}>
          <span className="flex size-6 items-center justify-center rounded-full text-white" style={{ background: color }}>
            <ShieldCheck className="size-4" strokeWidth={2.5} aria-hidden />
          </span>
          <span className="sr-only">{E.states.verified}</span>
        </span>
      ) : (
        <button
          type="button"
          role="checkbox"
          aria-checked={selfReported}
          aria-label={`${selfReported ? E.undoSelfReport : E.selfReport}: ${label}`}
          title={selfReported ? E.undoSelfReport : E.selfReport}
          disabled={skipped}
          onClick={() => setTaskStatus(task, selfReported ? "pending" : "done")}
          className="flex size-11 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed"
        >
          <span
            className={`flex size-6 items-center justify-center rounded-full border-2 border-dashed transition-colors ${
              selfReported ? "text-muted" : state === "in_progress" ? "" : "border-border"
            }`}
            style={state === "in_progress" ? { borderColor: color } : undefined}
          >
            {selfReported && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
            {state === "in_progress" && <CircleDashed className="size-3.5" style={{ color }} aria-hidden />}
          </span>
        </button>
      )}
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
          <span className={`truncate ${skipped ? "text-muted line-through" : ""}`}>{label}</span>
          <span
            className={`text-xs font-normal ${verified ? "text-success" : state === "in_progress" ? "text-primary" : selfReported ? "text-warning" : "text-muted"}`}
          >
            {E.states[state]}
          </span>
        </p>
        {!skipped && !verified && req && !req.verifiable && <p className="text-xs text-muted">{E.notVerifiable}</p>}
        {selfReported && req?.verifiable && <p className="text-xs text-muted">{E.selfReportNote}</p>}
        {!skipped && req?.verifiable && (state === "in_progress" || verified) && progress.length > 0 && (
          <p className="text-xs tabular-nums text-muted">{progress.join(" · ")}</p>
        )}
        {!skipped && req?.verifiable && state === "planned" && need.length > 0 && (
          <p className="text-xs text-muted">
            {E.need}
            {need.join(" + ")}
          </p>
        )}
        {hint && !skipped && !verified && <HintLink hint={hint} />}
      </div>
      <span className="shrink-0 text-sm tabular-nums text-muted">
        {task.plannedMinutes} {t.min}
      </span>
      {!verified && !selfReported ? (
        <button
          type="button"
          onClick={() => setTaskStatus(task, skipped ? "pending" : "skipped")}
          aria-label={`${skipped ? t.dashboard.unskip : t.dashboard.skip}: ${label}`}
          title={skipped ? t.dashboard.unskip : t.dashboard.skip}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-text"
        >
          {skipped ? <Undo2 className="size-4" aria-hidden /> : <SkipForward className="size-4" aria-hidden />}
        </button>
      ) : (
        <span className="size-11 shrink-0" aria-hidden />
      )}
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

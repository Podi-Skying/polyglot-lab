"use client";

import type { DailyTask, Language, StudySession } from "@/types";
import { Card, LanguageDot, ProgressBar, formatMinutes } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import { sumMinutes } from "@/lib/analytics/stats";
import { isSelfReported, type TaskEvidence } from "@/lib/evidence/tasks";

/** Planned vs actual (auto-timed) time. Self-reported minutes are shown but not counted (spec §8). */
export function DailyProgress({
  tasks,
  sessions,
  languages,
  evidence,
}: {
  tasks: DailyTask[];
  sessions: StudySession[];
  languages: Language[];
  evidence: Map<string, TaskEvidence>;
}) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const timed = sessions.filter((s) => !isSelfReported(s));
  const goal = tasks.reduce((s, x) => s + x.plannedMinutes, 0);
  const done = sumMinutes(timed);
  const selfReported = Math.round(sumMinutes(sessions.filter(isSelfReported)));
  const remaining = Math.max(0, goal - done);
  const pct = goal > 0 ? Math.min(100, Math.round((done / goal) * 100)) : 0;
  const verified = tasks.filter((x) => evidence.get(x.id)?.state === "verified").length;

  const langIds = Array.from(new Set([...tasks.map((x) => x.languageId), ...sessions.map((x) => x.languageId)]));
  const rows = languages.filter((l) => langIds.includes(l.id));

  const r = 52;
  const c = 2 * Math.PI * r;

  return (
    <Card aria-labelledby="daily-progress-title">
      <h2 id="daily-progress-title" className="sr-only">
        {t.dashboard.dailyGoal}
      </h2>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="relative mx-auto size-32 shrink-0 sm:mx-0" aria-hidden>
          <svg viewBox="0 0 120 120" className="size-full -rotate-90">
            <circle cx="60" cy="60" r={r} fill="none" stroke="var(--surface-muted)" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r={r}
              fill="none"
              stroke="var(--primary)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - pct / 100)}
              className="transition-[stroke-dashoffset] duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-semibold tabular-nums">{pct}%</span>
            <span className="text-xs text-muted">{E.actual}</span>
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <dl className="grid grid-cols-3 gap-2 text-center sm:text-left">
            {[
              [t.dashboard.dailyGoal, goal],
              [`${E.actual}`, done],
              [t.dashboard.remaining, remaining],
            ].map(([label, value]) => (
              <div key={label as string} className="rounded-xl bg-surface-muted px-3 py-2">
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{formatMinutes(value as number, t)}</dd>
              </div>
            ))}
          </dl>
          <ul className="space-y-3">
            {rows.map((lang) => {
              const planned = tasks.filter((x) => x.languageId === lang.id).reduce((s, x) => s + x.plannedMinutes, 0);
              const studied = Math.round(sumMinutes(timed.filter((x) => x.languageId === lang.id)));
              return (
                <li key={lang.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <LanguageDot color={lang.color} />
                      {lang.name}
                    </span>
                    <span className="tabular-nums text-muted">
                      {studied} / {planned} {t.min}
                    </span>
                  </div>
                  <ProgressBar value={studied} max={planned || studied || 1} color={lang.color} label={lang.name} />
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted">
            {E.states.verified} {verified} / {tasks.length} · {E.actual}：{E.actualNote}
            {selfReported > 0 && <span className="block">{fmt(E.selfReported, { n: selfReported })}</span>}
          </p>
        </div>
      </div>
    </Card>
  );
}

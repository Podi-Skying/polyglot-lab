"use client";

import type { StudySession } from "@/types";
import { ProgressBar } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import { sumMinutes } from "@/lib/analytics/stats";
import { isSelfReported } from "@/lib/evidence/tasks";

/** One line instead of a ring and three tiles: timed minutes against the goal, and how many tasks are verified. */
export function TodayProgress({
  goal,
  sessions,
  verified,
  total,
}: {
  goal: number;
  sessions: StudySession[];
  verified: number;
  total: number;
}) {
  const { t } = useI18n();
  const T = t.learn.today;
  const done = Math.round(
    sumMinutes(sessions.filter((s) => !isSelfReported(s))),
  );
  const self = Math.round(sumMinutes(sessions.filter(isSelfReported)));
  return (
    <section aria-label={T.progressLine} className="px-1">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-medium tabular-nums">
          {fmt(T.progressLine, { done, goal })}
        </span>
        <span className="text-xs tabular-nums text-muted">
          {fmt(T.verified, { n: verified, total })}
        </span>
      </div>
      <ProgressBar
        value={Math.min(done, goal)}
        max={goal || 1}
        label={fmt(T.progressLine, { done, goal })}
      />
      {self > 0 && (
        <p className="mt-1.5 text-xs text-muted">
          {fmt(T.selfReported, { n: self })}
        </p>
      )}
    </section>
  );
}

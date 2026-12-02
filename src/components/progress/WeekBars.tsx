"use client";

import type { Language } from "@/types";
import type { DayStat } from "@/lib/analytics/stats";
import { useI18n } from "@/i18n";
import { weekdayOf } from "@/lib/dates";

/** Stacked bars (one per day, segments per language) with a dashed daily-target line. */
export function WeekBars({
  days,
  languages,
  target,
  today,
  height = 160,
}: {
  days: DayStat[];
  languages: Language[];
  target: number;
  today: string;
  height?: number;
}) {
  const { t } = useI18n();
  const max = Math.max(target, ...days.map((d) => d.total), 1);
  const targetPct = (target / max) * 100;

  return (
    <figure>
      <div className="relative" style={{ height }}>
        {target > 0 && (
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-muted/60"
            style={{ bottom: `${targetPct}%` }}
            aria-hidden
          >
            <span className="absolute -top-5 right-0 text-[10px] text-muted">
              {t.stats.target} {target}
            </span>
          </div>
        )}
        <ol className="relative flex h-full items-end gap-2 sm:gap-3">
          {days.map((d) => {
            const label = `${t.weekdaysLong[weekdayOf(d.date)]} ${d.date}: ${d.total} ${t.min}`;
            return (
              <li key={d.date} className="flex h-full flex-1 flex-col justify-end" aria-label={label} title={label}>
                <div className="flex w-full flex-col-reverse overflow-hidden rounded-md" style={{ height: `${(d.total / max) * 100}%` }}>
                  {languages.map((l) =>
                    d.byLanguage[l.id] ? (
                      <div key={l.id} style={{ height: `${(d.byLanguage[l.id] / d.total) * 100}%`, background: l.color }} />
                    ) : null,
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <ol className="mt-2 flex gap-2 sm:gap-3" aria-hidden>
        {days.map((d) => (
          <li
            key={d.date}
            className={`flex-1 text-center text-xs ${d.date === today ? "font-semibold text-primary" : "text-muted"}`}
          >
            {t.weekdays[weekdayOf(d.date)]}
          </li>
        ))}
      </ol>
    </figure>
  );
}

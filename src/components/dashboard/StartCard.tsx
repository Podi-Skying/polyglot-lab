"use client";

import Link from "next/link";
import { Play, Zap } from "lucide-react";
import { useI18n } from "@/i18n";

/** One-click start and the five-minute session (spec §6.1–6.2). */
export function StartCard({ startHref, quickHref }: { startHref: string | null; quickHref: string }) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  return (
    <section aria-label={E.startToday} className="rounded-2xl border border-primary/30 bg-primary/5 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          {startHref ? (
            <Link
              href={startHref}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-base font-semibold text-white hover:opacity-90 sm:w-auto dark:text-slate-900"
            >
              <Play className="size-5" aria-hidden />
              {E.startToday}
            </Link>
          ) : (
            <p className="text-sm font-medium">{E.nothingToStart}</p>
          )}
          {startHref && <p className="mt-1.5 text-xs text-muted">{E.startHint}</p>}
        </div>
        <div className="sm:text-right">
          <Link
            href={quickHref}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-muted sm:w-auto"
          >
            <Zap className="size-4 text-warning" aria-hidden />
            {E.quick}
          </Link>
          <p className="mt-1.5 text-xs text-muted">{E.quickHint}</p>
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { BookOpen, Layers, Play, Zap } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import type { NextStep } from "@/lib/evidence/start";
import { hintText } from "./hintText";

/** The one thing to do now (spec §6.1–6.2): a single primary action, with a five-minute fallback. */
export function StartCard({ next, quickHref, allDone }: { next: NextStep | null; quickHref: string; allDone: boolean }) {
  const { t } = useI18n();
  const T = t.learn.today;
  const what = next ? (next.hint.kind === "cards" ? fmt(T.nextReview, { n: next.hint.n ?? 0 }) : hintText(next.hint, t)) : null;
  return (
    <section aria-label={T.start} className="rounded-2xl bg-primary/5 p-5 ring-1 ring-primary/20 sm:p-6">
      {next ? (
        <>
          <p className="text-sm text-muted">{fmt(T.next, { what: what ?? "" })}</p>
          <Link
            href={next.href}
            className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-white shadow-sm transition-transform hover:opacity-95 active:scale-[0.98] dark:text-slate-900"
          >
            <Play className="size-5" aria-hidden />
            {T.start}
          </Link>
        </>
      ) : allDone ? (
        <p className="text-sm">{T.nothingNext}</p>
      ) : (
        <>
          <p className="text-sm text-muted">{T.noContentHint}</p>
          <Link
            href="/materials/"
            className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-white shadow-sm transition-transform hover:opacity-95 active:scale-[0.98] dark:text-slate-900"
          >
            <BookOpen className="size-5" aria-hidden />
            {T.addMaterial}
          </Link>
        </>
      )}
      <Link
        href={quickHref}
        className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-primary transition-transform hover:bg-primary/10 active:scale-[0.98]"
      >
        <Zap className="size-4" aria-hidden />
        {t.learn.evidence.quick}
      </Link>
    </section>
  );
}

/** Shown only when there is something due. */
export function ReviewPrompt({ due }: { due: number }) {
  const { t } = useI18n();
  const T = t.learn.today;
  return (
    <Link
      href="/review/?start=due"
      className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-4 transition-[background-color,transform] hover:bg-surface-muted active:scale-[0.99]"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warning/10 text-warning">
        <Layers className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{fmt(T.reviewDue, { n: due })}</span>
        <span className="block text-xs text-muted">{T.reviewDueHint}</span>
      </span>
      <span className="shrink-0 text-sm font-medium text-primary">{T.startReview}</span>
    </Link>
  );
}

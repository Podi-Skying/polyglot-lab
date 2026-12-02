"use client";

import Link from "next/link";
import { BookOpen, Layers, Play, RotateCcw, Swords, Zap } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import type { NextStep } from "@/lib/evidence/start";
import type { StreakState } from "@/lib/game/progress";
import { hintText } from "./hintText";

const PRIMARY =
  "mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-lg font-semibold text-white shadow-sm transition-transform hover:opacity-95 active:scale-[0.98] dark:text-slate-900";

/**
 * Today's main quest (spec §6.1–6.2): one primary action. After a missed day
 * it turns into a five-minute comeback quest instead of a guilt trip.
 */
export function StartCard({
  next,
  quickHref,
  allDone,
  streak,
}: {
  next: NextStep | null;
  quickHref: string;
  allDone: boolean;
  streak: StreakState;
}) {
  const { t } = useI18n();
  const T = t.learn.today;
  const Q = t.learn.quest;
  const what = next
    ? next.hint.kind === "cards"
      ? fmt(T.nextReview, { n: next.hint.n ?? 0 })
      : hintText(next.hint, t)
    : null;
  const comeback = streak === "recover" || streak === "new";
  const eyebrow =
    streak === "recover"
      ? Q.recoverQuest
      : streak === "new"
        ? Q.welcomeQuest
        : Q.mainQuest;
  const body =
    streak === "recover"
      ? Q.recoverBody
      : streak === "new"
        ? Q.welcomeBody
        : Q.mainBody;

  return (
    <section
      aria-label={eyebrow}
      className="rounded-2xl bg-primary/5 p-5 ring-1 ring-primary/20 sm:p-6"
    >
      <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-primary uppercase">
        {comeback ? (
          <RotateCcw className="size-3.5" aria-hidden />
        ) : (
          <Swords className="size-3.5" aria-hidden />
        )}
        {eyebrow}
      </p>
      {next ? (
        <>
          <h2 className="mt-2 text-lg leading-snug font-semibold">{what}</h2>
          <p className="mt-1 text-sm text-muted">{body}</p>
          <p className="mt-2 text-xs text-muted">{Q.reward}</p>
          {comeback ? (
            <>
              <Link href={quickHref} className={PRIMARY}>
                <Zap className="size-5" aria-hidden />
                {Q.start5}
              </Link>
              <Link
                href={next.href}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-primary transition-transform hover:bg-primary/10 active:scale-[0.98]"
              >
                <Play className="size-4" aria-hidden />
                {Q.fullQuest}
              </Link>
            </>
          ) : (
            <>
              <Link href={next.href} className={PRIMARY}>
                <Play className="size-5" aria-hidden />
                {Q.startQuest}
              </Link>
              <QuickLink href={quickHref} label={t.learn.evidence.quick} />
            </>
          )}
        </>
      ) : allDone ? (
        <>
          <p className="mt-2 text-sm">{T.nothingNext}</p>
          <QuickLink href={quickHref} label={t.learn.evidence.quick} />
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-muted">{T.noContentHint}</p>
          <Link href="/materials/" className={PRIMARY}>
            <BookOpen className="size-5" aria-hidden />
            {T.addMaterial}
          </Link>
          <QuickLink href={quickHref} label={t.learn.evidence.quick} />
        </>
      )}
    </section>
  );
}

function QuickLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-primary transition-transform hover:bg-primary/10 active:scale-[0.98]"
    >
      <Zap className="size-4" aria-hidden />
      {label}
    </Link>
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
        <span className="block font-medium">
          {fmt(T.reviewDue, { n: due })}
        </span>
        <span className="block text-xs text-muted">{T.reviewDueHint}</span>
      </span>
      <span className="shrink-0 text-sm font-medium text-primary">
        {T.startReview}
      </span>
    </Link>
  );
}

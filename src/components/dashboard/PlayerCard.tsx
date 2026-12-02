"use client";

import { Compass } from "lucide-react";
import type { Language } from "@/types";
import { fmt, useI18n } from "@/i18n";
import type { PlayerProgress } from "@/lib/game/progress";

function greeting(hour: number) {
  if (hour < 12) return "morning" as const;
  if (hour < 18) return "afternoon" as const;
  return "evening" as const;
}

/** Who you are and what you're growing: level, rank, EXP to the next level and per-language skills. */
export function PlayerCard({
  player,
  languages,
}: {
  player: PlayerProgress;
  languages: Language[];
}) {
  const { t, locale } = useI18n();
  const Q = t.learn.quest;
  const { level, rank, today } = player;
  const pct = Math.min(100, Math.round((level.into / level.need) * 100));
  const n = (v: number) => v.toLocaleString(locale);
  // Progress ring around the avatar: circumference of r=26.
  const C = 2 * Math.PI * 26;

  return (
    <section className="flex items-center gap-4">
      <div className="relative size-16 shrink-0" aria-hidden>
        <svg viewBox="0 0 60 60" className="size-16 -rotate-90">
          <circle
            cx="30"
            cy="30"
            r="26"
            fill="none"
            stroke="var(--border)"
            strokeWidth="4"
          />
          <circle
            cx="30"
            cy="30"
            r="26"
            fill="none"
            stroke="var(--primary)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - pct / 100)}
            className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
          />
        </svg>
        <span className="absolute inset-2 flex items-center justify-center rounded-full bg-primary/10 text-primary">
          <Compass className="size-6" />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {Q[greeting(new Date().getHours())]}
        </h1>
        <p className="mt-0.5 text-sm">
          <span className="font-semibold text-primary">
            {fmt(Q.level, { n: level.level })}
          </span>
          <span className="text-muted"> · {Q.ranks[rank]}</span>
          {today.total > 0 && (
            <span className="ml-2 font-medium text-success tabular-nums">
              {fmt(Q.todayExp, { n: n(today.total) })}
            </span>
          )}
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={level.need}
          aria-valuenow={level.into}
          aria-label={fmt(Q.expLine, { into: level.into, need: level.need })}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs text-muted tabular-nums">
          <span>
            {fmt(Q.expLine, { into: n(level.into), need: n(level.need) })}
          </span>
          <span>{fmt(Q.toNext, { n: n(level.need - level.into) })}</span>
        </p>
        {player.skills.length > 1 && (
          <p className="mt-1.5 flex flex-wrap gap-1.5">
            {player.skills.map((s) => {
              const lang = languages.find((l) => l.id === s.languageId);
              return (
                <span
                  key={s.languageId}
                  className="rounded-full bg-surface-muted px-2 py-0.5 text-xs tabular-nums"
                >
                  {fmt(Q.skill, {
                    name: lang?.name ?? s.languageId,
                    n: s.level.level,
                  })}
                </span>
              );
            })}
          </p>
        )}
      </div>
    </section>
  );
}

/** Three numbers that matter: today's verified tasks, the forgiving streak, and real retention. */
export function QuestStats({
  player,
  verified,
  total,
}: {
  player: PlayerProgress;
  verified: number;
  total: number;
}) {
  const { t } = useI18n();
  const Q = t.learn.quest;
  const tiles = [
    { label: Q.statTasks, value: `${verified}/${total}`, hint: undefined },
    {
      label: Q.statStreak,
      value: fmt(Q.days, { n: player.streak.days }),
      hint: Q.streakHint,
    },
    {
      label: Q.statDelayed,
      value: fmt(Q.sentences, { n: player.delayedTotal }),
      hint: undefined,
    },
  ];
  return (
    <dl className="grid grid-cols-3 gap-2">
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className="flex min-w-0 flex-col-reverse rounded-2xl border border-border bg-surface p-3 text-center"
          title={tile.hint}
        >
          <dt className="mt-0.5 truncate text-xs text-muted">{tile.label}</dt>
          <dd className="text-lg font-semibold tabular-nums sm:text-xl">
            {tile.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

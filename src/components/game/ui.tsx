"use client";

import Link from "next/link";
import type { MasteryLevel, Vocabulary } from "@/types";
import { useI18n } from "@/i18n";
import type { CardMastery } from "@/lib/cards/mastery";
import { CaveBackdrop, StageSigil } from "./Art";

export const realmPrimary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-base font-semibold text-[var(--on-primary)] shadow-sm transition-transform duration-100 hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted disabled:shadow-none disabled:hover:brightness-100 disabled:active:scale-100";
export const realmSecondary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-4 text-sm font-medium text-text transition-transform duration-100 hover:border-[var(--primary)]/60 active:scale-[0.97] disabled:opacity-40";
export const realmGhost =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-[var(--primary)] transition-transform duration-100 hover:bg-white/5 active:scale-[0.97]";

/** The dark fantasy surface every game screen sits on. */
export function RealmFrame({ children, backdrop = true, className = "" }: { children: React.ReactNode; backdrop?: boolean; className?: string }) {
  return (
    <div className={`realm relative -mx-4 -my-6 min-h-[calc(100dvh-3.5rem)] overflow-hidden px-4 py-6 sm:mx-0 sm:my-0 sm:min-h-0 sm:rounded-3xl sm:p-8 ${className}`}>
      {backdrop && <CaveBackdrop className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full opacity-70" />}
      <div className="relative mx-auto max-w-3xl">{children}</div>
    </div>
  );
}

/** World ↔ collection, the two places inside "Adventure". */
export function GameSwitch({ current }: { current: "world" | "collection" }) {
  const { t } = useI18n();
  const items = [
    { key: "world", href: "/world/" },
    { key: "collection", href: "/collection/" },
  ] as const;
  return (
    <nav aria-label={t.nav.adventure} className="mb-5 inline-flex rounded-xl bg-black/30 p-1 ring-1 ring-white/5">
      {items.map(({ key, href }) => (
        <Link
          key={key}
          href={href}
          aria-current={current === key ? "page" : undefined}
          className={`flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-[color,background-color,transform] active:scale-[0.97] ${
            current === key ? "bg-surface-muted text-text" : "text-muted hover:text-text"
          }`}
        >
          {t.nav[key]}
        </Link>
      ))}
    </nav>
  );
}

const STAGE_RING: Record<MasteryLevel, string> = {
  1: "border-dashed border-white/15",
  2: "border-white/20",
  3: "border-white/30",
  4: "border-[var(--mist)]/50 realm-mist",
  5: "border-[var(--success)]/60",
  6: "border-[var(--lavender)]/60",
  7: "border-[var(--gold)]/70 realm-glow",
};

const STAGE_TEXT: Record<MasteryLevel, string> = {
  1: "text-muted",
  2: "text-text",
  3: "text-text",
  4: "text-[var(--mist)]",
  5: "text-[var(--success)]",
  6: "text-[var(--lavender)]",
  7: "text-[var(--gold)]",
};

/** "Lv.4 穩定", or 待檢定 for an imported card that hasn't been re-tested. */
export function StageLabel({ level, placement }: { level: MasteryLevel; placement?: boolean }) {
  const { t } = useI18n();
  if (placement) return <span className="text-xs font-semibold tracking-wide text-[var(--warning)]">{t.learn.game.placement}</span>;
  return (
    <span className={`text-xs font-semibold tracking-wide ${STAGE_TEXT[level]}`}>
      Lv.{level} {t.learn.game.stages[level]}
    </span>
  );
}

/** One word card. Readability first: word, meaning, stage; decoration stays in the corner. */
export function CardTile({
  card,
  mastery,
  due,
  selected,
  onClick,
  disabled,
  compact,
}: {
  card: Vocabulary;
  mastery?: CardMastery;
  due?: boolean;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  compact?: boolean;
}) {
  const { t } = useI18n();
  const level = mastery?.level ?? 1;
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      aria-pressed={onClick && selected !== undefined ? selected : undefined}
      className={`relative flex h-full w-full min-w-0 flex-col rounded-2xl border bg-gradient-to-b from-[#1a212b] to-[#121820] text-left transition-transform duration-100 ${
        compact ? "p-3" : "p-4"
      } ${STAGE_RING[level]} ${onClick ? "active:scale-[0.98] disabled:opacity-40" : ""} ${selected ? "ring-2 ring-[var(--primary)]" : ""}`}
    >
      <StageSigil level={level} className={`absolute top-3 right-3 ${compact ? "size-6" : "size-8"}`} />
      <span className={`pr-8 font-semibold break-words ${compact || card.word.length > 10 ? "text-base" : "text-lg"}`}>{card.word}</span>
      <span className="mt-0.5 text-sm text-muted">{card.translation}</span>
      <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <StageLabel level={level} placement={mastery?.needsPlacement} />
        {due && <span className="text-xs text-[var(--warning)]">· {t.learn.game.due}</span>}
        {!due && mastery?.shaky && <span className="text-xs text-[var(--error)]">· {t.learn.game.shaky}</span>}
      </span>
    </Tag>
  );
}

/** A thin labelled meter, used for readiness and ability scores. */
export function Meter({ label, value, tone = "var(--primary)", suffix }: { label: string; value: number; tone?: string; suffix?: string }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs">
        <span className="text-muted">{label}</span>
        <span className="tabular-nums">{suffix ?? `${value}%`}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        <div className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.min(100, value)}%`, background: tone }} />
      </div>
    </div>
  );
}

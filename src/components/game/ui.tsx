"use client";

import { glossOf } from "@/lib/cards/gloss";
import type { MasteryLevel, Vocabulary } from "@/types";
import { useI18n } from "@/i18n";
import type { CardMastery } from "@/lib/cards/mastery";
import { usePathname } from "next/navigation";
import { useCefr, type CefrLevel } from "@/lib/cefr";
import { SinAura, type SinElement } from "@/components/fx/SinAura";

const SIN_SCENES = ["pride", "envy", "wrath", "sloth", "greed", "gluttony", "lust"];
import { art, CaveBackdrop, SakuraBackdrop, StageSigil } from "./Art";

export const realmPrimary =
  "rb-primary inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 text-base font-semibold text-[var(--on-primary)] shadow-sm transition-transform duration-100 hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted disabled:shadow-none disabled:hover:brightness-100 disabled:active:scale-100";
export const realmSecondary =
  "rb-secondary inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface-muted px-4 text-sm font-medium text-text transition-transform duration-100 hover:border-[var(--primary)]/60 active:scale-[0.97] disabled:opacity-40";
export const realmGhost =
  "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium text-[var(--primary)] transition-transform duration-100 hover:bg-white/5 active:scale-[0.97]";

/** Which language's world a path belongs to: the Word Workshop is Japanese, the rest of the realm English. */
export function realmLanguage(pathname: string | null): "en" | "ja" {
  return pathname?.startsWith("/grammar") ? "ja" : "en";
}

/**
 * The dark fantasy surface every game screen sits on. English screens hang under the gothic cave castle with
 * gold accents; Japanese screens under a moonlit sakura night with blossom-pink accents (globals.css, data-lang).
 */
export function RealmFrame({ children, backdrop = true, scene, className = "" }: { children: React.ReactNode; backdrop?: boolean; scene?: string; className?: string }) {
  const lang = realmLanguage(usePathname());
  return (
    <div data-lang={lang} className={`realm relative -mx-4 -my-6 min-h-[calc(100dvh-3.5rem)] overflow-clip px-4 py-6 sm:mx-0 sm:my-0 sm:min-h-0 sm:rounded-3xl sm:p-8 ${className}`}>
      {/* A region's painted battle scene (e.g. scene-pride), dimmed so questions stay readable. */}
      {scene && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={art(scene)} alt="" aria-hidden decoding="async" className="pointer-events-none absolute inset-x-0 top-0 h-[28rem] w-full object-cover opacity-20 [mask-image:linear-gradient(to_bottom,black_30%,transparent)]" />
      )}
      {scene && SIN_SCENES.includes(scene.replace("scene-", "")) && <SinAura sin={scene.replace("scene-", "") as SinElement} dense />}
      {backdrop && !scene &&
        (lang === "ja" ? (
          <SakuraBackdrop className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full opacity-80" />
        ) : (
          <CaveBackdrop eager className="pointer-events-none absolute inset-x-0 top-0 h-40 w-full opacity-70" />
        ))}
      <div className="relative mx-auto max-w-3xl">{children}</div>
    </div>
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

/** The frame's metal per stage: pewter, silver, bright silver, mist, teal, lavender, gold. */
const STAGE_METAL: Record<MasteryLevel, string> = {
  1: "#8a929c",
  2: "#aeb6c0",
  3: "#cfd5dc",
  4: "var(--mist)",
  5: "var(--success)",
  6: "var(--lavender)",
  7: "var(--gold)",
};

/** A small gem on the frame's edge, like the painted card frame's. */
function FrameGem({ className }: { className: string }) {
  return <span aria-hidden className={`absolute left-1/2 size-2.5 -translate-x-1/2 rotate-45 border border-[var(--metal)] bg-[#121820] after:absolute after:inset-[2px] after:bg-[var(--metal)] after:opacity-70 ${className}`} />;
}

const STAGE_TEXT: Record<MasteryLevel, string> = {
  1: "text-muted",
  2: "text-text",
  3: "text-text",
  4: "text-[var(--mist)]",
  5: "text-[var(--success)]",
  6: "text-[var(--lavender)]",
  7: "text-[var(--gold)]",
};

/** CEFR band colours: A teal, B mist blue, C gold, in the palette's own tones. */
const CEFR_TONE: Record<CefrLevel, string> = {
  A1: "text-[var(--success)] border-[var(--success)]/40",
  A2: "text-[var(--success)] border-[var(--success)]/40",
  B1: "text-[var(--mist)] border-[var(--mist)]/40",
  B2: "text-[var(--mist)] border-[var(--mist)]/40",
  C1: "text-[var(--gold)] border-[var(--gold)]/45",
  C2: "text-[var(--gold)] border-[var(--gold)]/45",
};

/** A word's CEFR level as a small tag, e.g. B2. `level` null = the word is in neither open list. */
export function CefrBadge({ level, className = "" }: { level: CefrLevel | null; className?: string }) {
  const { t } = useI18n();
  if (!level) return <span className={`text-xs tracking-wide text-muted ${className}`} title={t.learn.game.cefrNotListedHint}>{t.learn.game.cefrNotListed}</span>;
  return (
    <span className={`inline-flex h-5 items-center rounded-md border px-1.5 text-xs font-semibold tabular-nums tracking-wide ${CEFR_TONE[level]} ${className}`} title={`CEFR ${level}`} aria-label={`CEFR ${level}`}>
      {level}
    </span>
  );
}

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
  framed,
}: {
  card: Vocabulary;
  mastery?: CardMastery;
  due?: boolean;
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  compact?: boolean;
  /** A learned card in the card book: a metal frame in the stage's colour, with gems top and bottom. */
  framed?: boolean;
}) {
  const { t } = useI18n();
  const cefr = useCefr();
  const level = mastery?.level ?? 1;
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      disabled={onClick ? disabled : undefined}
      aria-pressed={onClick && selected !== undefined ? selected : undefined}
      style={framed ? ({ "--metal": STAGE_METAL[level] } as React.CSSProperties) : undefined}
      className={`relative flex h-full w-full min-w-0 flex-col rounded-2xl border bg-gradient-to-b from-[#1a212b] to-[#121820] text-left transition-transform duration-100 ${
        compact ? "p-3" : "p-4"
      } ${framed ? `border-[1.5px] border-[var(--metal)]/70 shadow-[inset_0_0_0_3px_#121820,inset_0_0_0_4px_color-mix(in_srgb,var(--metal)_30%,transparent)] ${level === 7 ? "realm-glow" : ""}` : STAGE_RING[level]} ${onClick ? "active:scale-[0.98] disabled:opacity-40" : ""} ${selected ? "ring-2 ring-[var(--primary)]" : ""}`}
    >
      {framed && (
        <>
          <FrameGem className="-top-[6px]" />
          <FrameGem className="-bottom-[6px]" />
        </>
      )}
      <StageSigil level={level} className={`absolute top-3 right-3 ${compact ? "size-6" : "size-8"}`} />
      <span className={`pr-8 font-semibold break-words ${compact || card.word.length > 10 ? "text-base" : "text-lg"}`}>{card.word}</span>
      {glossOf(card) && <span className="mt-0.5 text-sm text-muted">{glossOf(card)}</span>}
      <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        {cefr && cefr(card.word, card.partOfSpeech) && <CefrBadge level={cefr(card.word, card.partOfSpeech)!.level} />}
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

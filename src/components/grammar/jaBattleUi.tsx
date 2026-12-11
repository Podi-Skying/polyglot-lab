"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Ban, BookOpen, CircleHelp, Crosshair, Droplet, Flame, History, Hourglass, Link2, MapPin, MessageCircle, Navigation, Pause, Play, Skull, UserRound, Users, X, type LucideIcon } from "lucide-react";
import { Shippori_Mincho } from "next/font/google";
import { art } from "@/components/game/Art";
import type { TimerStatus } from "@/lib/evidence/timer";
import type { Intent } from "@/lib/japanese/battle";

/*
 * The particle battle's game screen (2026-12-11 redesign, docs/GAME_UI_ANALYSIS.md): one painted scene
 * filling the screen, the controls framed in painted gold and laid over it, no page scrolling on a
 * landscape screen. Only /grammar/battle uses these pieces; the shared realm components stay as they are.
 */

const mincho = Shippori_Mincho({ weight: ["500", "700"], subsets: ["latin"], variable: "--font-jb", display: "swap", preload: false });

/** A painted 9-slice image as a CSS border image (the URL needs the base path, so it is set here). */
export const frame = (name: string): CSSProperties => ({ borderImageSource: `url(${art(name)})` });

/** The whole battle screen: the grotto library behind everything, a few drifting lights, then the grid. */
export function JbScreen({ children, className = "", grid = true }: { children: ReactNode; className?: string; grid?: boolean }) {
  return (
    <div className={`jb-screen ${mincho.variable} ${grid ? "jb-screen--grid" : "jb-screen--center"} ${className}`} lang="en">
      <div className="jb-bg" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("bg-ja-battle")} alt="" decoding="async" draggable={false} />
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="jb-mote" style={{ "--x": `${(i * 37 + 11) % 96}%`, "--y": `${(i * 53 + 7) % 70}%`, "--d": `${7 + (i % 4) * 2}s`, "--delay": `${-i * 1.3}s` } as CSSProperties} />
        ))}
      </div>
      {children}
    </div>
  );
}

/** A gold-framed panel (the painted ui-frame, stretched by its plain edges). */
export function JbPanel({ children, className = "", as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "section" }) {
  return (
    <Tag className={`jb-panel ${className}`} style={frame("ui-frame")}>
      {children}
    </Tag>
  );
}

const HERO = { idle: "hero-idle", attack: "hero-attack", hurt: "hero-hurt", victory: "hero-victory" };

/** What a foe's sentence turns on, shown over its head before you build (a category, never the answer). */
const INTENT: Record<Intent | "ink", { Icon: LucideIcon; label: string }> = {
  with: { Icon: Users, label: "With someone" },
  toward: { Icon: Navigation, label: "To a place or person" },
  place: { Icon: MapPin, label: "Where it happens" },
  link: { Icon: Link2, label: "Whose" },
  past: { Icon: History, label: "Already happened" },
  not: { Icon: Ban, label: "Doesn't happen" },
  object: { Icon: Crosshair, label: "What it acts on" },
  subject: { Icon: UserRound, label: "Who does it" },
  topic: { Icon: MessageCircle, label: "What it's about" },
  ink: { Icon: Droplet, label: "Ink: the pictures are blotted out" },
};

/** Shiori's lanterns in the top bar: a sentence missed twice puts one out. */
export function JbLanterns({ lit, total, label }: { lit: number; total: number; label: string }) {
  return (
    <p className="jb-lanterns" aria-label={`${label}: ${lit} / ${total}`} title={label}>
      {Array.from({ length: total }, (_, i) => (
        <Flame key={i} className={`size-4 ${i < lit ? "is-lit" : ""}`} aria-hidden />
      ))}
    </p>
  );
}

/** The wave as a row of marks: one per foe, the fallen ones struck through, the one that is out lit. */
export function JbWave({ label, felled, foes }: { label: string; felled: number; foes: readonly { boss: boolean }[] }) {
  return (
    <p className="jb-wave" aria-label={`${label}: ${felled} / ${foes.length}`}>
      {foes.map((f, i) => (
        <span key={i} className={`jb-wave__mark ${f.boss ? "jb-wave__mark--boss" : ""} ${i < felled ? "is-down" : i === felled ? "is-out" : ""}`} aria-hidden>
          {f.boss ? <BookOpen className="size-3.5" /> : <Skull className="size-3" />}
        </span>
      ))}
    </p>
  );
}

/**
 * Shiori and the foe on the stage floor, the foe's HP under it, the damage number and the combo. A foe at 0 HP
 * plays its fall (hit stop, flash, ink melting into a pool) and stays down until the next one steps out.
 */
export function JbStage({
  foe,
  boss,
  hp,
  max,
  hpLabel,
  beat,
  hurt,
  combo,
  intents,
}: {
  foe: string;
  boss: boolean;
  hp: number;
  max: number;
  hpLabel: string;
  beat: { key: number; damage: number } | null;
  /** Bumped when a foe strikes back (a sentence missed twice): Shiori flinches and a lantern goes out. */
  hurt: number;
  combo: number;
  /** What the foe's sentence turns on (and the book's ink move), shown over its head. */
  intents: (Intent | "ink")[];
}) {
  const attacking = !!beat;
  const h = Math.max(0, Math.min(1, hp / max));
  const down = hp <= 0;
  const [seenHurt, setSeenHurt] = useState(hurt);
  const flinch = hurt !== seenHurt;
  // The flinch pose holds for a moment (no animation end to wait for when motion is reduced).
  useEffect(() => {
    if (!flinch) return;
    const t = setTimeout(() => setSeenHurt(hurt), 900);
    return () => clearTimeout(t);
  }, [flinch, hurt]);
  const hero = down && boss ? HERO.victory : attacking ? HERO.attack : flinch ? HERO.hurt : HERO.idle;
  return (
    <div className="jb-stage" aria-hidden={false}>
      <div key={`p${beat?.key ?? 0}-${hurt}`} className={`jb-hero ${attacking ? "cb-lunge" : flinch ? "cb-hurt" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art(hero)} alt="" aria-hidden draggable={false} decoding="async" />
        {combo >= 2 && (
          <p key={combo} className="jb-combo" aria-live="polite">
            Combo ×{combo}
          </p>
        )}
      </div>
      <div key={foe} className={`jb-foe ${boss ? "jb-foe--boss" : ""} ${down ? "is-down" : ""}`}>
        {!down && (
          <p className="jb-intent">
            {intents.map((i) => {
              const { Icon, label } = INTENT[i];
              return (
                <span key={i} className={`jb-intent__chip ${i === "ink" ? "jb-intent__chip--ink" : ""}`} title={label}>
                  <Icon className="size-4" aria-hidden />
                  <span>{label}</span>
                </span>
              );
            })}
          </p>
        )}
        <div key={`b${beat?.key ?? 0}`} className={down ? "jb-foe__fall" : attacking ? "jb-foe__struck" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(foe)} alt="" aria-hidden draggable={false} decoding="async" style={{ opacity: down ? undefined : 0.6 + 0.4 * h }} />
        </div>
        {down && <span className="jb-foe__ink" aria-hidden />}
        <div className="jb-foe__hp" role="meter" aria-label={hpLabel} aria-valuemin={0} aria-valuemax={max} aria-valuenow={hp}>
          <Skull className="size-4 shrink-0 text-[#e8dcc4]" aria-hidden />
          <span className="jb-foe__bar">
            <span style={{ width: `${h * 100}%` }} />
          </span>
          <span className="tabular-nums">
            HP {hp} / {max}
          </span>
        </div>
        {beat && beat.damage > 0 && (
          <span key={`d${beat.key}`} className="jb-dmg" aria-hidden>
            −{beat.damage}
          </span>
        )}
        {down && (
          <p className="jb-felled" role="status">
            {boss ? "The Silent Book falls!" : "Felled!"}
          </p>
        )}
      </div>
    </div>
  );
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** The study timer, shrunk to an hourglass chip: it still counts and saves, it just doesn't take a row. */
export function JbTimer({ activeMs, status, onPause, note }: { activeMs: number; status: TimerStatus; onPause: (paused: boolean) => void; note: string }) {
  const paused = status === "paused";
  return (
    <button type="button" className={`jb-chip ${status === "active" ? "" : "jb-chip--warn"}`} onClick={() => onPause(!paused)} title={note} aria-label={`${clock(activeMs)} · ${paused ? "Resume" : "Pause"}`}>
      <Hourglass className="size-4" aria-hidden />
      <span className="tabular-nums">{clock(activeMs)}</span>
      {paused ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5 opacity-60" aria-hidden />}
    </button>
  );
}

/** "?": the rules, folded away until asked for. */
export function JbHelp({ title, rules }: { title: string; rules: readonly string[] }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="relative">
      <button type="button" className="jb-chip jb-chip--icon" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={title} title={title}>
        <CircleHelp className="size-5" aria-hidden />
      </button>
      {open && (
        <JbPanel className="jb-help">
          <p className="flex items-center justify-between gap-2 font-semibold">
            {title}
            <button type="button" onClick={() => setOpen(false)} className="jb-chip jb-chip--icon" aria-label="Close">
              <X className="size-4" aria-hidden />
            </button>
          </p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </JbPanel>
      )}
    </span>
  );
}

"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { CircleHelp, Hourglass, Pause, Play, Skull, X } from "lucide-react";
import { Shippori_Mincho } from "next/font/google";
import { art } from "@/components/game/Art";
import type { TimerStatus } from "@/lib/evidence/timer";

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

const HERO = { idle: "hero-idle", attack: "hero-attack", hurt: "hero-hurt" };

/** Shiori and the foe on the stage floor, the foe's HP over its head, the damage number and the combo. */
export function JbStage({ foe, hp, max, hpLabel, beat, combo }: { foe: string; hp: number; max: number; hpLabel: string; beat: { key: number; damage: number } | null; combo: number }) {
  const attacking = !!beat;
  const h = Math.max(0, Math.min(1, hp / max));
  return (
    <div className="jb-stage" aria-hidden={false}>
      <div key={`p${beat?.key ?? 0}`} className={`jb-hero ${attacking ? "cb-lunge" : ""}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art(attacking ? HERO.attack : HERO.idle)} alt="" aria-hidden draggable={false} decoding="async" />
        {combo >= 2 && (
          <p key={combo} className="jb-combo" aria-live="polite">
            Combo ×{combo}
          </p>
        )}
      </div>
      <div key={foe} className="jb-foe">
        <div key={`b${beat?.key ?? 0}`} className={attacking ? "cb-struck" : ""}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(foe)} alt="" aria-hidden draggable={false} decoding="async" style={{ opacity: 0.6 + 0.4 * h }} />
        </div>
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

"use client";

import type { MasteryLevel } from "@/types";
import { useCallback, useState } from "react";
import { preload } from "react-dom";
import { BASE_PATH } from "@/lib/basePath";

/*
 * The realm's art. Painted illustrations are Kai's original assets (public/art/*.webp,
 * compressed from the PNG sources that stay on Kai's machine). The seven sin bosses
 * (boss-<sin>, faces in sin-<sin>), cat-retest and gate-seven were generated for Kai with
 * Higgsfield from Kai's designs, in the style of the art above. The stage sigils are SVG.
 * The Japanese battle cast (hero-*, enemy-*, boss-silent-book, bg-ja-battle) was generated for Kai
 * with ChatGPT from docs/ART_BRIEF.md.
 */

export const art = (name: string) => `${BASE_PATH}/art/${name}.webp`;

/** Fades an image in once it has loaded (also when it was already cached before hydration). */
function useFadeIn() {
  const [shown, setShown] = useState(false);
  const ref = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth) setShown(true);
  }, []);
  return { ref, onLoad: () => setShown(true), fade: `transition-opacity duration-500 ease-out motion-reduce:transition-none ${shown ? "opacity-100" : "opacity-0"}` };
}

/** A decorative painted image, contained in its box. `eager` for art on the first screen. */
function Art({ name, className = "", style, eager }: { name: string; className?: string; style?: React.CSSProperties; eager?: boolean }) {
  const { ref, onLoad, fade } = useFadeIn();
  if (eager) preload(art(name), { as: "image", fetchPriority: "high" });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={ref} onLoad={onLoad} src={art(name)} alt="" aria-hidden draggable={false} decoding="async" fetchPriority={eager ? "high" : undefined} className={`object-contain select-none ${eager ? fade : ""} ${className}`} style={style} />
  );
}

/** The cave and castle scene; the painted edges fade out so it sits on any panel. `eager` on the first screen. */
export function CaveBackdrop({ className = "", eager }: { className?: string; eager?: boolean }) {
  const { ref, onLoad, fade } = useFadeIn();
  if (eager) preload(art("hero-bg"), { as: "image", fetchPriority: "high" });
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      onLoad={onLoad}
      src={art("hero-bg")}
      alt=""
      aria-hidden
      decoding="async"
      fetchPriority={eager ? "high" : undefined}
      className={`object-cover object-[65%_40%] [mask-image:linear-gradient(to_bottom,black_40%,transparent)] ${eager ? fade : ""} ${className}`}
    />
  );
}

/**
 * The Japanese side's sky: a moonlit mountain night with drifting petals, in SVG until the painted
 * bg-ja arrives. Same footprint and fade as CaveBackdrop so the two swap cleanly.
 */
export function SakuraBackdrop({ className = "" }: { className?: string }) {
  const petals = [
    [8, 30, 1.2], [18, 62, 0.9], [27, 22, 1], [41, 48, 0.8], [56, 18, 1.1], [63, 70, 0.9], [72, 35, 1.3], [84, 55, 1], [93, 24, 0.8],
  ];
  return (
    <svg viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden className={`[mask-image:linear-gradient(to_bottom,black_40%,transparent)] ${className}`}>
      <defs>
        <linearGradient id="ja-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2250" />
          <stop offset="0.6" stopColor="#4a3368" />
          <stop offset="1" stopColor="#6b3f6e" />
        </linearGradient>
        <radialGradient id="ja-moon">
          <stop offset="0" stopColor="#fff4dc" />
          <stop offset="0.45" stopColor="#f6dcc0" />
          <stop offset="1" stopColor="#f6dcc0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="300" fill="url(#ja-sky)" />
      <circle cx="840" cy="95" r="120" fill="url(#ja-moon)" opacity="0.35" />
      <circle cx="840" cy="95" r="46" fill="#fbecd2" opacity="0.92" />
      <path d="M0 230 L160 150 L280 200 L420 120 L560 210 L700 160 L860 225 L1000 140 L1200 210 V300 H0Z" fill="#3a2a55" opacity="0.85" />
      <path d="M0 260 L220 205 L380 245 L540 190 L760 250 L920 205 L1200 255 V300 H0Z" fill="#251b3d" />
      {/* a small pagoda on the near ridge */}
      <g fill="#1b1430" transform="translate(300 160)">
        <rect x="18" y="40" width="14" height="50" />
        <path d="M0 48 H50 L40 40 H10Z M4 30 H46 L37 22 H13Z M8 12 H42 L34 5 H16Z" />
        <rect x="23" y="-8" width="4" height="14" />
      </g>
      <g fill="#f4b6c8">
        {petals.map(([x, y, s], i) => (
          <ellipse key={i} cx={x * 12} cy={y * 3} rx={5 * s} ry={3 * s} transform={`rotate(${i * 37} ${x * 12} ${y * 3})`} opacity="0.75" />
        ))}
      </g>
    </svg>
  );
}

/** The Forgotten Guardian. It fades and cools as its HP falls. */
export function GuardianArt({ hp = 1, className = "" }: { hp?: number; className?: string }) {
  const h = Math.max(0, Math.min(1, hp));
  return <Art name="boss-guardian" className={className} style={{ opacity: 0.45 + 0.55 * h, filter: `saturate(${0.4 + 0.6 * h}) brightness(${0.7 + 0.3 * h})` }} />;
}

export const BossPortrait = ({ className = "" }: { className?: string }) => <GuardianArt hp={1} className={className} />;

/**
 * The hero's poses for each moment of the game: exploring, the level-up jump, the campfire rest, and in
 * battle the attack, the hit taken, the victory and the defeat; in practice the cheer for a right answer,
 * the "oops" for a wrong one, and the surprise of discovering new cards.
 */
export type CatPose = "explorer" | "levelup" | "rest" | "attack" | "hurt" | "victory" | "defeat" | "cheer" | "oops" | "discover";

/** The white cat explorer in one of its poses. */
export function CatExplorer({ className = "", pose = "explorer", eager }: { className?: string; pose?: CatPose; lantern?: boolean; eager?: boolean }) {
  return <Art name={`cat-${pose}`} className={className} eager={eager} />;
}

/** The cat explorer as a teacher (glasses, pointer, open book), standing beside a lesson. */
export function CatTeacher({ className = "" }: { className?: string }) {
  return <Art name="cat-teacher" className={className} />;
}

/** A rune sigil that gains detail with each pair of levels. */
export function StageSigil({ level, className = "" }: { level: MasteryLevel; className?: string }) {
  const n = level >= 7 ? 4 : level >= 5 ? 3 : level >= 4 ? 2 : level >= 2 ? 1 : 0;
  const color = n >= 4 ? "#d9b45f" : n >= 3 ? "#74c9ad" : n >= 2 ? "#9cc3e0" : "#6b7480";
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <circle cx="20" cy="20" r="17" fill="none" stroke={color} strokeOpacity={n === 0 ? 0.5 : 0.9} strokeDasharray={n === 0 ? "3 4" : undefined} />
      {n >= 1 && <path d="M20 8V32" stroke={color} strokeWidth="1.5" />}
      {n >= 2 && <path d="M12 16L20 22L28 16" stroke={color} strokeWidth="1.5" fill="none" />}
      {n >= 3 && <path d="M12 28L20 24L28 28" stroke={color} strokeWidth="1.5" fill="none" />}
      {n >= 4 && <circle cx="20" cy="20" r="3" fill={color} />}
    </svg>
  );
}

"use client";

import type { MasteryLevel } from "@/types";
import { BASE_PATH } from "@/lib/basePath";

/*
 * The realm's art. Painted illustrations are Kai's original assets (public/art/*.webp,
 * compressed from the PNG sources that stay on Kai's machine). The seven sin bosses
 * (boss-<sin>, faces in sin-<sin>), cat-retest and gate-seven were generated for Kai with
 * Higgsfield from Kai's designs, in the style of the art above. The stage sigils are SVG.
 */

export const art = (name: string) => `${BASE_PATH}/art/${name}.webp`;

/** A decorative painted image, contained in its box. */
function Art({ name, className = "", style }: { name: string; className?: string; style?: React.CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={art(name)} alt="" aria-hidden draggable={false} decoding="async" className={`object-contain select-none ${className}`} style={style} />;
}

/** The cave and castle scene; the painted edges fade out so it sits on any panel. */
export function CaveBackdrop({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={art("hero-bg")}
      alt=""
      aria-hidden
      decoding="async"
      className={`object-cover object-[65%_40%] [mask-image:linear-gradient(to_bottom,black_40%,transparent)] ${className}`}
    />
  );
}

/** The Forgotten Guardian. It fades and cools as its HP falls. */
export function GuardianArt({ hp = 1, className = "" }: { hp?: number; className?: string }) {
  const h = Math.max(0, Math.min(1, hp));
  return <Art name="boss-guardian" className={className} style={{ opacity: 0.45 + 0.55 * h, filter: `saturate(${0.4 + 0.6 * h}) brightness(${0.7 + 0.3 * h})` }} />;
}

export const BossPortrait = ({ className = "" }: { className?: string }) => <GuardianArt hp={1} className={className} />;

/** The white cat explorer. `pose` switches to the level-up jump or the campfire rest. */
export function CatExplorer({ className = "", pose = "explorer" }: { className?: string; pose?: "explorer" | "levelup" | "rest"; lantern?: boolean }) {
  return <Art name={`cat-${pose}`} className={className} />;
}

export function StoneGate({ className = "" }: { className?: string }) {
  return <Art name="stone-gate" className={className} />;
}

const PORTRAITS = ["rain", "bloom", "stars", "moon", "book"] as const;

/** Theme words whose meaning fits a portrait: rain for unease, bloom for relief, stars for resolve, moon for rest. */
const MOOD: Record<string, (typeof PORTRAITS)[number]> = {
  anxious: "rain", frustrated: "rain", overwhelmed: "rain", disappointed: "rain", embarrassed: "rain", hesitant: "rain",
  relieved: "bloom", grateful: "bloom", reassured: "bloom", calm: "bloom",
  confident: "stars", determined: "stars", resilient: "stars",
  exhausted: "moon",
};

/** A card's portrait: by the word's mood when known, otherwise by a stable hash of its id. */
export function portraitFor(id: string) {
  const mood = MOOD[id.replace(/^theme-[a-z]+-/, "")];
  if (mood) return `portrait-${mood}`;
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `portrait-${PORTRAITS[h % PORTRAITS.length]}`;
}

/** A floating island for the world map; locked islands are dimmed and grey. */
export function IslandArt({ kind, locked, className = "" }: { kind: "cavern" | "hollow" | "archive"; locked?: boolean; className?: string }) {
  return <Art name={`island-${kind}`} className={`${locked ? "brightness-[0.45] grayscale-[0.7]" : ""} ${className}`} />;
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

/** Frame tint per level: grey, silver, mist blue, teal, lavender, then the full gold with a glow. */
const FRAME: Record<MasteryLevel, string> = {
  1: "grayscale brightness-75",
  2: "grayscale brightness-100",
  3: "grayscale brightness-125",
  4: "hue-rotate-[170deg] saturate-[0.8]",
  5: "hue-rotate-[120deg] saturate-[0.7]",
  6: "hue-rotate-[230deg] saturate-[0.6]",
  7: "drop-shadow-[0_0_10px_rgba(235,201,143,0.7)]",
};

/** A word card's face: the cat portrait inside the painted gold frame, with a dark foot for the text. */
export function CardArt({ id, level, className = "" }: { id: string; level: MasteryLevel; className?: string }) {
  return (
    <span className={`absolute inset-0 block ${className}`} aria-hidden>
      <span className="absolute inset-[4%] overflow-hidden rounded-[0.9rem] bg-[#141d2b]">
        <Art name={portraitFor(id)} className="size-full !object-cover" />
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b111c] via-[#0b111c]/80 to-transparent" />
      </span>
      <Art name="card-frame" className={`absolute inset-0 size-full !object-fill ${FRAME[level]}`} />
    </span>
  );
}

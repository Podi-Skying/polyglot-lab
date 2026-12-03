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
 */

export const art = (name: string) => `${BASE_PATH}/art/${name}.webp`;

/** A 32×14 copy of hero-bg (~200 bytes), shown blurred until the painting arrives. */
export const HERO_PREVIEW = "data:image/webp;base64,UklGRrAAAABXRUJQVlA4IKQAAACwBACdASogAA4APtFUo0uoJKMhsAgBABoJYgCdMoAlvko6Ndj6Dk2cnBLeEg2MAP7+i5dSfNaIJZfETISutbfJHWcN9Rqf3Z0oBdlbXxl976RepL4s53B/d1Np35T6BIoz4wZC+5Z7LBOx2SsTUaHKLIZ20Vwutz7DPnBao6+WpkEwDFNGmynEjkMEkTnktSUbLG6/UnXXCb/WDgIdJnVoKuB4AA==";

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

/** The Forgotten Guardian. It fades and cools as its HP falls. */
export function GuardianArt({ hp = 1, className = "" }: { hp?: number; className?: string }) {
  const h = Math.max(0, Math.min(1, hp));
  return <Art name="boss-guardian" className={className} style={{ opacity: 0.45 + 0.55 * h, filter: `saturate(${0.4 + 0.6 * h}) brightness(${0.7 + 0.3 * h})` }} />;
}

export const BossPortrait = ({ className = "" }: { className?: string }) => <GuardianArt hp={1} className={className} />;

/** The white cat explorer. `pose` switches to the level-up jump or the campfire rest. */
export function CatExplorer({ className = "", pose = "explorer", eager }: { className?: string; pose?: "explorer" | "levelup" | "rest"; lantern?: boolean; eager?: boolean }) {
  return <Art name={`cat-${pose}`} className={className} eager={eager} />;
}

export function StoneGate({ className = "", eager }: { className?: string; eager?: boolean }) {
  return <Art name="stone-gate" className={className} eager={eager} />;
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

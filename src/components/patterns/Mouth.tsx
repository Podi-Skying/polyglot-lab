"use client";

import type { MouthSound } from "@/data/patterns";

/**
 * A child's-eye picture of the mouth making one sound (Pattern Workshop level 1): lips, teeth and tongue as
 * seen in a mirror, with air lines for sounds that blow and a buzz mark for sounds that make the throat
 * hum. Two of them side by side show why one sound slid into the other: same place, different air.
 */
type Shape = "closed" | "teethLip" | "tongueUp" | "tongueOut" | "back" | "open" | "round" | "smile" | "oval";

const SHAPE: Record<MouthSound, Shape> = {
  p: "closed", b: "closed", f: "teethLip", v: "teethLip", w: "round", oo: "round",
  t: "tongueUp", d: "tongueUp", th: "tongueOut", k: "back", g: "back", h: "open",
  ee: "smile", i: "smile", o: "oval", ow: "oval",
};
/** Sounds where air keeps blowing out (or bursts, for p, t, k). */
const AIR: Partial<Record<MouthSound, "blow" | "burst">> = { f: "blow", th: "blow", h: "blow", p: "burst", t: "burst", k: "burst" };
/** Sounds where the throat hums. */
const VOICED = new Set<MouthSound>(["b", "d", "g", "v", "w", "oo", "ee", "i", "o", "ow"]);

const LIP = "#d9727a";
const LIP_DARK = "#b4545e";
const TOOTH = "#fbf7ee";
const TONGUE = "#ef8f9a";
const INSIDE = "#5b1f2b";

function Parts({ shape }: { shape: Shape }) {
  switch (shape) {
    case "closed":
      return (
        <>
          <path d="M60 80 Q100 62 140 80 Q100 84 60 80Z" fill={LIP} />
          <path d="M60 80 Q100 84 140 80 Q100 100 60 80Z" fill={LIP_DARK} />
          <path d="M62 80 Q100 83 138 80" stroke="#7a2f38" strokeWidth="2" fill="none" />
        </>
      );
    case "teethLip":
      return (
        <>
          <path d="M58 76 Q100 56 142 76 Q100 70 58 76Z" fill={LIP} />
          <path d="M70 74 Q100 69 130 74 L130 86 L70 86Z" fill={TOOTH} stroke="#d9d2c3" strokeWidth="1" />
          <path d="M85 72 V86 M100 70 V86 M115 72 V86" stroke="#e4ddce" strokeWidth="1" />
          <path d="M60 86 Q100 80 140 86 Q100 104 60 86Z" fill={LIP_DARK} />
        </>
      );
    case "tongueUp":
    case "tongueOut":
    case "back":
    case "open": {
      const h = shape === "open" ? 34 : shape === "back" ? 28 : 20;
      return (
        <>
          <ellipse cx="100" cy={80} rx="38" ry={h / 2 + 6} fill={INSIDE} />
          <path d={`M70 ${80 - h / 2} Q100 ${74 - h / 2} 130 ${80 - h / 2} L130 ${86 - h / 2} Q100 ${82 - h / 2} 70 ${86 - h / 2}Z`} fill={TOOTH} />
          {shape !== "open" && shape !== "back" && <path d={`M72 ${76 + h / 2} Q100 ${80 + h / 2} 128 ${76 + h / 2} L128 ${71 + h / 2} Q100 ${75 + h / 2} 72 ${71 + h / 2}Z`} fill={TOOTH} />}
          {shape === "tongueUp" && <path d="M80 92 Q100 64 120 92Z" fill={TONGUE} />}
          {shape === "back" && (
            <>
              <path d="M70 96 Q100 86 130 96 Z" fill={TONGUE} />
              <path d="M84 76 Q100 62 116 76" stroke="#f6c65b" strokeWidth="3" fill="none" strokeDasharray="4 3" />
            </>
          )}
          {shape === "open" && <path d="M72 100 Q100 92 128 100Z" fill={TONGUE} />}
          <path d={`M58 ${80 - h / 2 - 2} Q100 ${58 - h / 2} 142 ${80 - h / 2 - 2} Q100 ${72 - h / 2} 58 ${80 - h / 2 - 2}Z`} fill={LIP} />
          <path d={`M60 ${80 + h / 2 + 2} Q100 ${92 + h / 2} 140 ${80 + h / 2 + 2} Q100 ${100 + h / 2} 60 ${80 + h / 2 + 2}Z`} fill={LIP_DARK} />
          {/* th: the tongue tip comes out between the teeth, over the lower lip */}
          {shape === "tongueOut" && <path d="M78 82 Q100 76 122 82 Q122 98 100 100 Q78 98 78 82Z" fill={TONGUE} stroke="#d8707d" strokeWidth="1.5" />}
        </>
      );
    }
    case "round":
      return (
        <>
          <ellipse cx="100" cy="80" rx="20" ry="18" fill={LIP} />
          <ellipse cx="100" cy="80" rx="8" ry="7" fill={INSIDE} />
        </>
      );
    case "smile":
      return (
        <>
          <path d="M48 76 Q100 66 152 76 Q100 104 48 76Z" fill={LIP_DARK} />
          <path d="M56 78 Q100 72 144 78 Q100 94 56 78Z" fill={INSIDE} />
          <path d="M60 78 Q100 73 140 78 L138 83 Q100 79 62 83Z" fill={TOOTH} />
        </>
      );
    case "oval":
      return (
        <>
          <ellipse cx="100" cy="82" rx="28" ry="26" fill={LIP} />
          <ellipse cx="100" cy="82" rx="18" ry="18" fill={INSIDE} />
          <path d="M84 96 Q100 88 116 96Z" fill={TONGUE} />
        </>
      );
  }
}

/**
 * k, g and h happen at the back of the mouth, where a mirror can't see: they are drawn from the side. For k
 * and g the back of the tongue touches the roof of the mouth; for h nothing is in the way of the air.
 */
function Side({ sound }: { sound: MouthSound }) {
  const touch = sound === "k" || sound === "g";
  return (
    <>
      <path d="M30 150 L30 50 Q30 4 100 4 Q148 4 158 34 L174 54 L160 58 L163 64 L163 90 L160 94 Q158 112 130 118 L98 120 L98 150Z" fill="#f2c7a5" />
      <circle cx="134" cy="30" r="4.5" fill="#3a2a2a" />
      <path d="M126 20 Q134 15 142 20" stroke="#7a4a3a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* the inside: roof of the mouth, the tongue, the throat */}
      <path d="M76 150 L76 72 Q116 54 160 66 L160 90 Q126 100 98 112 L98 150Z" fill={INSIDE} />
      <path d="M76 72 Q116 54 160 66" stroke="#e8a3ad" strokeWidth="5" fill="none" strokeLinecap="round" />
      {touch ? (
        <path d="M92 118 Q86 78 108 64 Q134 66 158 78 L158 88 Q126 98 92 118Z" fill={TONGUE} />
      ) : (
        <path d="M92 118 Q104 96 128 92 Q146 90 158 90 L158 93 Q126 100 92 118Z" fill={TONGUE} />
      )}
      <ellipse cx="164" cy="66" rx="6" ry="5" fill={LIP} />
      <ellipse cx="164" cy="89" rx="6" ry="5" fill={LIP_DARK} />
      {touch && <circle cx="108" cy="60" r="8" fill="none" stroke="#f6c65b" strokeWidth="3" className="animate-pulse" />}
      {!touch && <path d="M87 146 Q84 86 130 80 L184 78" stroke="#9fd3ff" strokeWidth="4" fill="none" strokeLinecap="round" strokeDasharray="8 6" className="animate-pulse" />}
    </>
  );
}

export function Mouth({ sound, active = false, className = "" }: { sound: MouthSound; active?: boolean; className?: string }) {
  const air = AIR[sound];
  const side = sound === "k" || sound === "g" || sound === "h";
  return (
    <figure className={`flex flex-col items-center gap-1 ${className}`}>
      <svg viewBox="0 0 200 150" className={`w-full max-w-[200px] transition-transform duration-300 ${active ? "scale-105" : "opacity-80"}`} role="img" aria-label={`mouth saying ${sound}`}>
        {side ? (
          <Side sound={sound} />
        ) : (
          <>
            {/* the lower face, as in a mirror */}
            <ellipse cx="100" cy="70" rx="92" ry="78" fill="#f2c7a5" />
            <path d="M92 18 Q100 30 108 18" stroke="#d9a27f" strokeWidth="3" fill="none" strokeLinecap="round" />
            <ellipse cx="60" cy="40" rx="14" ry="8" fill="#f7b9a6" opacity="0.6" />
            <ellipse cx="140" cy="40" rx="14" ry="8" fill="#f7b9a6" opacity="0.6" />
            <g transform="translate(100 80) scale(1.35) translate(-100 -80)">
              <Parts shape={SHAPE[sound]} />
            </g>
          </>
        )}
        {!side && air === "blow" && (
          <g stroke="#9fd3ff" strokeWidth="3" fill="none" strokeLinecap="round" className="animate-pulse">
            <path d="M158 72 q6 -6 12 0 t12 0" />
            <path d="M158 86 q6 -6 12 0 t12 0" />
          </g>
        )}
        {air === "burst" && !side && (
          <g stroke="#ffe08a" strokeWidth="3" strokeLinecap="round" className="animate-pulse">
            <path d="M160 70 l14 -8 M162 80 h18 M160 90 l14 8" />
          </g>
        )}
        {VOICED.has(sound) && (
          <g className="animate-pulse">
            <path d="M84 138 q4 -6 8 0 t8 0 t8 0 t8 0" stroke="#c4a5ff" strokeWidth="3" fill="none" strokeLinecap="round" />
          </g>
        )}
      </svg>
      <figcaption className="font-display text-4xl leading-none" lang="en">
        {sound}
      </figcaption>
    </figure>
  );
}

/** The old sound and the new one, with the new one taking turns to light up. */
export function MouthPair({ a, b, active }: { a: MouthSound; b: MouthSound; active?: 0 | 1 }) {
  return (
    <div className="flex items-center justify-center gap-3 sm:gap-6">
      <Mouth sound={a} active={active === 0} className="flex-1" />
      <span className="font-display text-3xl text-[var(--primary)]" aria-hidden>
        →
      </span>
      <Mouth sound={b} active={active === 1} className="flex-1" />
    </div>
  );
}

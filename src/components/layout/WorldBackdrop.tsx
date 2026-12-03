"use client";

import { art } from "@/components/game/Art";

export type WorldLang = "en" | "ja";

/** Which language world a page belongs to: the seven sins are English, the Word Workshop is Japanese. */
export function worldFor(pathname: string): WorldLang | null {
  if (pathname.startsWith("/grammar")) return "ja";
  if (["/world", "/train", "/boss", "/battle"].some((p) => pathname.startsWith(p))) return "en";
  return null;
}

/*
 * The scene seen through each language's portal, laid behind the whole page once you walk through it:
 * English is the rainy gothic town with climbing roses (England's flower) and drifting rose petals;
 * Japanese is the moonlit pagoda with drifting cherry petals. Both stay mounted inside a language
 * world so switching portals crossfades. Petals stop under reduced motion (globals.css).
 */
const WORLDS: Record<WorldLang, { tint: string }> = {
  en: { tint: "linear-gradient(180deg, rgba(30,12,22,0.35) 0%, rgba(16,16,30,0.6) 55%, rgba(12,14,26,0.85) 100%)" },
  ja: { tint: "linear-gradient(180deg, rgba(26,14,30,0.3) 0%, rgba(20,14,28,0.6) 55%, rgba(18,14,28,0.85) 100%)" },
};

const PETALS = Array.from({ length: 14 }, (_, i) => i);

/** `quiet` on focus screens (training, battles): the scene stays, the roses and petals step back from the questions. */
export function WorldBackdrop({ lang, quiet }: { lang: WorldLang | null; quiet?: boolean }) {
  if (!lang) return null;
  return (
    <>
      {(Object.keys(WORLDS) as WorldLang[]).map((key) => (
        <div
          key={key}
          className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${key === lang ? "opacity-100" : "opacity-0"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(`world-${key}`)} alt="" decoding="async" className="absolute inset-0 size-full object-cover opacity-90" />
          <div className="absolute inset-0" style={{ background: WORLDS[key].tint }} />
          {key === "en" && !quiet && (
            <>
              <RoseVine className="absolute top-12 -left-6 md:-top-2 w-[min(52vw,34rem)] md:left-16 lg:left-60" />
              <RoseVine flip className="absolute top-12 -right-6 md:-top-2 w-[min(52vw,34rem)]" />
            </>
          )}
        </div>
      ))}
      <div className={`world-petals ${lang === "en" ? "world-petals--rose" : ""} absolute inset-0 ${quiet ? "opacity-40" : ""}`}>
        {PETALS.slice(0, lang === "en" ? 10 : 14).map((i) => (
          <span
            key={`${lang}-${i}`}
            style={{
              left: `${(i * 37 + 11) % 100}%`,
              animationDelay: `${-((i * 1.7) % 14)}s`,
              animationDuration: `${(lang === "en" ? 14 : 11) + (i % 5) * 2}s`,
              scale: `${0.6 + (i % 4) * 0.2}`,
            }}
          />
        ))}
      </div>
    </>
  );
}

/** One red rose: two rings of petals around a tight spiralled bud. */
function Rose({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 20})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={`o${a}`} cx="0" cy="-11" rx="11" ry="10" transform={`rotate(${a})`} fill="url(#rose-outer)" stroke="#5c0f1d" strokeWidth="0.6" />
      ))}
      {[36, 108, 180, 252, 324].map((a) => (
        <ellipse key={`i${a}`} cx="0" cy="-6" rx="7.5" ry="7" transform={`rotate(${a})`} fill="url(#rose-inner)" stroke="#6d1424" strokeWidth="0.5" />
      ))}
      <circle r="5.5" fill="#a3203a" />
      <path d="M-3.5 0.5 C-3 -3.5 3 -3.8 3.4 0 C3.6 2.6 0.6 3.6 -1.2 2.2 C-2.6 1 -1.4 -1.4 0.6 -0.8" fill="none" stroke="#5c0f1d" strokeWidth="0.9" strokeLinecap="round" />
      <ellipse cx="-4" cy="-7" rx="3" ry="1.4" fill="#ff9aa9" opacity="0.35" transform="rotate(-30)" />
    </g>
  );
}

function Leaf({ x, y, turn, s = 1 }: { x: number; y: number; turn: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <path d="M0 0 C6 -8 18 -8 24 0 C18 8 6 8 0 0Z" fill="url(#rose-leaf)" stroke="#1f3a26" strokeWidth="0.6" />
      <path d="M1 0 H22" stroke="#1f3a26" strokeWidth="0.6" opacity="0.7" />
    </g>
  );
}

/** A climbing rose stem hanging from the top corner, lit warm like the lanterns in the town below. */
function RoseVine({ className = "", flip }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 400 260" aria-hidden className={`pointer-events-none drop-shadow-[0_0_18px_rgba(220,70,90,0.25)] ${className}`} style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <defs>
        <radialGradient id="rose-outer" cx="50%" cy="80%" r="80%">
          <stop offset="0" stopColor="#c8324a" />
          <stop offset="1" stopColor="#7a1426" />
        </radialGradient>
        <radialGradient id="rose-inner" cx="50%" cy="70%" r="80%">
          <stop offset="0" stopColor="#e2566b" />
          <stop offset="1" stopColor="#9a1d33" />
        </radialGradient>
        <linearGradient id="rose-leaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4f7d4a" />
          <stop offset="1" stopColor="#2a4d31" />
        </linearGradient>
      </defs>
      <g opacity="0.92">
        <path d="M0 18 C70 10 110 40 160 34 C220 26 250 60 300 58 C340 56 370 80 392 104" fill="none" stroke="#3d4a2b" strokeWidth="4" strokeLinecap="round" />
        <path d="M120 34 C118 70 96 100 70 128" fill="none" stroke="#3d4a2b" strokeWidth="3" strokeLinecap="round" />
        <path d="M250 52 C262 92 250 130 232 158" fill="none" stroke="#3d4a2b" strokeWidth="2.6" strokeLinecap="round" />
        <Leaf x={40} y={16} turn={-20} />
        <Leaf x={86} y={30} turn={30} s={0.9} />
        <Leaf x={190} y={30} turn={-25} />
        <Leaf x={112} y={76} turn={120} s={0.85} />
        <Leaf x={276} y={60} turn={20} s={0.9} />
        <Leaf x={256} y={110} turn={110} s={0.8} />
        <Leaf x={330} y={62} turn={-30} s={0.8} />
        <Rose x={150} y={36} r={26} turn={10} />
        <Rose x={70} y={128} r={20} turn={-20} />
        <Rose x={300} y={58} r={22} turn={30} />
        <Rose x={232} y={160} r={16} turn={-5} />
        <Rose x={30} y={22} r={14} turn={40} />
      </g>
    </svg>
  );
}

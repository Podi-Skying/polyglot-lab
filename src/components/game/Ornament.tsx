/**
 * Original gold ornaments for the design-board look: frame corners, a centre crest and
 * dividers, plus plant silhouettes and floating islands. Purely decorative (aria-hidden).
 */

const GOLD = "#ebc98f";

/** One corner flourish, drawn for the top-left corner and mirrored for the others. */
function Corner({ className = "", flip = "" }: { className?: string; flip?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={`pointer-events-none absolute size-9 sm:size-11 ${className}`} style={{ transform: flip }} aria-hidden>
      <g fill="none" stroke={GOLD} strokeWidth="1.4" strokeLinecap="round">
        <path d="M2 30 V8 Q2 2 8 2 H30" opacity="0.95" />
        <path d="M7 24 V11 Q7 7 11 7 H24" opacity="0.55" />
        <path d="M2 30 q6 -2 6 -9" opacity="0.7" />
        <path d="M30 2 q-2 6 -9 6" opacity="0.7" />
        <path d="M11 11 q5 1 7 6 q-6 -1 -7 -6z" fill={GOLD} fillOpacity="0.5" />
      </g>
      <circle cx="2" cy="34" r="1.6" fill={GOLD} />
      <circle cx="34" cy="2" r="1.6" fill={GOLD} />
    </svg>
  );
}

/** A small diamond crest that sits on the top (or bottom) rule of a frame. */
export function Crest({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 60 16" className={`pointer-events-none h-4 w-14 ${className}`} aria-hidden>
      <path d="M0 8 H20 M40 8 H60" stroke={GOLD} strokeWidth="1" opacity="0.7" />
      <path d="M30 1 L37 8 L30 15 L23 8 Z" fill="#0e1522" stroke={GOLD} strokeWidth="1.3" />
      <path d="M30 5 L33 8 L30 11 L27 8 Z" fill={GOLD} />
      <circle cx="20" cy="8" r="1.4" fill={GOLD} />
      <circle cx="40" cy="8" r="1.4" fill={GOLD} />
    </svg>
  );
}

/** A horizontal ornament for under the logo or between sections. */
export function Divider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 12" preserveAspectRatio="none" className={`pointer-events-none h-3 w-full ${className}`} aria-hidden>
      <defs>
        <linearGradient id="orn-fade" x1="0" x2="1">
          <stop offset="0" stopColor={GOLD} stopOpacity="0" />
          <stop offset="0.5" stopColor={GOLD} stopOpacity="0.8" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 6 H200" stroke="url(#orn-fade)" strokeWidth="1" />
      <path d="M100 1 L105 6 L100 11 L95 6 Z" fill="none" stroke={GOLD} strokeWidth="1" />
      <circle cx="100" cy="6" r="1.6" fill={GOLD} />
      <path d="M86 6 q4 -4 8 0 M106 6 q4 -4 8 0" stroke={GOLD} strokeWidth="0.9" fill="none" />
    </svg>
  );
}

/**
 * The gold double frame with corner flourishes. `tone="soft"` is the quieter frame for
 * secondary panels; `crest` adds the diamond on the top rule.
 */
export function OrnateFrame({
  children,
  className = "",
  tone = "gold",
  crest = false,
  as: Tag = "section",
}: {
  children: React.ReactNode;
  className?: string;
  tone?: "gold" | "soft";
  crest?: boolean;
  as?: "section" | "div";
}) {
  return (
    <Tag className={`relative rounded-[1.4rem] ${tone === "gold" ? "ornate" : "ornate-soft"} ${className}`}>
      {tone === "gold" && (
        <>
          <Corner className="-top-px -left-px" />
          <Corner className="-top-px -right-px" flip="scaleX(-1)" />
          <Corner className="-bottom-px -left-px" flip="scaleY(-1)" />
          <Corner className="-right-px -bottom-px" flip="scale(-1,-1)" />
        </>
      )}
      {crest && <Crest className="absolute -top-2 left-1/2 -translate-x-1/2" />}
      {children}
    </Tag>
  );
}

/** Dark leafy silhouettes for the bottom corners of the page. */
export function PlantSilhouette({ className = "", flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 220 260" className={`pointer-events-none ${className}`} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden>
      <g fill="#0a101b">
        <path d="M20 260 C30 190 10 150 0 120 C30 140 46 190 44 260 Z" />
        <path d="M44 260 C50 200 80 160 120 140 C96 175 74 215 70 260 Z" />
        <path d="M70 260 C78 230 120 210 170 214 C130 226 104 240 96 260 Z" />
        <path d="M0 200 C25 205 40 225 44 260 L0 260 Z" />
        <ellipse cx="22" cy="118" rx="16" ry="34" transform="rotate(-20 22 118)" />
        <ellipse cx="120" cy="138" rx="12" ry="30" transform="rotate(48 120 138)" />
        <ellipse cx="168" cy="212" rx="10" ry="24" transform="rotate(80 168 212)" />
      </g>
      <g fill="#8dc5c6" opacity="0.55">
        <circle cx="58" cy="150" r="3" />
        <circle cx="66" cy="168" r="2" />
        <circle cx="140" cy="190" r="2.5" />
      </g>
      <g fill="#ebc98f" opacity="0.6">
        <circle cx="104" cy="120" r="2" />
        <circle cx="30" cy="84" r="1.6" />
      </g>
    </svg>
  );
}

/** A floating island for the world map card. `kind` picks what stands on it. */
export function Island({ kind, locked, className = "" }: { kind: "cavern" | "hollow" | "archive"; locked?: boolean; className?: string }) {
  const rock = locked ? "#2a3441" : "#3a4658";
  const rockDark = locked ? "#1a212b" : "#232c3a";
  return (
    <svg viewBox="0 0 120 100" className={className} aria-hidden>
      <defs>
        <radialGradient id={`isl-glow-${kind}`} cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#ebc98f" stopOpacity={locked ? 0 : 0.55} />
          <stop offset="1" stopColor="#ebc98f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="46" rx="52" ry="34" fill={`url(#isl-glow-${kind})`} />
      {/* The rock: a flat top tapering to a point. */}
      <path d="M12 58 Q60 48 108 58 L94 70 L78 74 L66 92 L56 80 L42 76 L24 68 Z" fill={rockDark} />
      <path d="M12 58 Q60 48 108 58 Q60 66 12 58 Z" fill={rock} />
      {kind === "cavern" && (
        <g>
          <path d="M40 56 V36 Q60 14 80 36 V56 Z" fill={locked ? "#323c49" : "#4a5468"} stroke={locked ? "#3d4756" : "#ebc98f"} strokeWidth="1.2" />
          <path d="M48 56 V40 Q60 26 72 40 V56 Z" fill={locked ? "#1a212b" : "#f1d9a6"} opacity={locked ? 1 : 0.9} />
          <path d="M60 24 L63 28 L60 32 L57 28 Z" fill={locked ? "#3d4756" : "#ebc98f"} />
        </g>
      )}
      {kind === "hollow" && (
        <g fill={locked ? "#323c49" : "#5f8f74"}>
          <ellipse cx="44" cy="44" rx="11" ry="13" />
          <ellipse cx="62" cy="38" rx="13" ry="16" />
          <ellipse cx="80" cy="46" rx="10" ry="11" />
          <rect x="60" y="48" width="3" height="9" fill={rockDark} />
        </g>
      )}
      {kind === "archive" && (
        <g>
          <path d="M38 56 V34 L60 22 L82 34 V56 Z" fill={locked ? "#323c49" : "#4c5a72"} />
          <path d="M46 56 V40 M54 56 V40 M66 56 V40 M74 56 V40" stroke={locked ? "#1f2732" : "#8dc5c6"} strokeWidth="2" />
          <path d="M20 60 Q60 54 100 60" stroke={locked ? "#2a3441" : "#8dc5c6"} strokeWidth="2" fill="none" opacity="0.6" />
        </g>
      )}
      {locked && (
        <g transform="translate(60 40)">
          <rect x="-8" y="-2" width="16" height="13" rx="2" fill="#c9cfd6" />
          <path d="M-5 -2 V-6 Q0 -12 5 -6 V-2" stroke="#c9cfd6" strokeWidth="2.4" fill="none" />
          <circle cx="0" cy="4" r="1.8" fill="#2a3441" />
        </g>
      )}
    </svg>
  );
}

/** The hero's far layer: a castle on the ridge with lit windows, arches and glowing cave plants. */
export function HeroScenery({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" className={`pointer-events-none ${className}`} aria-hidden>
      <defs>
        <linearGradient id="hs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d2850" />
          <stop offset="0.6" stopColor="#141d36" />
          <stop offset="1" stopColor="#0e1522" />
        </linearGradient>
        <radialGradient id="hs-moon" cx="0.62" cy="0.18" r="0.35">
          <stop offset="0" stopColor="#9cb6f0" stopOpacity="0.35" />
          <stop offset="1" stopColor="#9cb6f0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hs-bloom" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#7fd0e6" stopOpacity="0.9" />
          <stop offset="1" stopColor="#7fd0e6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1000" height="400" fill="url(#hs-sky)" />
      <rect width="1000" height="400" fill="url(#hs-moon)" />
      {/* Far castle */}
      <g fill="#2e3a6c" opacity="0.95">
        <path d="M420 260 V150 L432 120 L444 150 V260 Z" />
        <path d="M470 260 V110 L486 70 L502 110 V260 Z" />
        <path d="M530 260 V140 L544 105 L558 140 V260 Z" />
        <path d="M580 260 V170 L590 148 L600 170 V260 Z" />
        <rect x="430" y="180" width="170" height="80" />
        <path d="M600 200 H720 V260 H600 Z" />
        <path d="M640 200 q20 -26 40 0" fill="#1a2244" />
      </g>
      <g fill="#ffd38a">
        <rect x="483" y="130" width="5" height="9" rx="2" opacity="0.9" />
        <rect x="483" y="160" width="5" height="9" rx="2" opacity="0.7" />
        <rect x="540" y="160" width="4" height="8" rx="2" opacity="0.8" />
        <rect x="455" y="205" width="5" height="9" rx="2" opacity="0.7" />
        <rect x="520" y="215" width="5" height="9" rx="2" opacity="0.9" />
        <rect x="660" y="225" width="5" height="8" rx="2" opacity="0.6" />
      </g>
      {/* Cave arches framing the scene */}
      <g fill="#0f172a">
        <path d="M0 0 H180 Q120 60 110 160 Q100 260 140 400 H0 Z" />
        <path d="M1000 0 H860 Q930 50 950 150 Q970 260 930 400 H1000 Z" />
        <path d="M180 0 Q260 30 300 0 Z" />
      </g>
      <g fill="#162040" opacity="0.8">
        <path d="M110 400 Q150 300 230 290 Q300 285 360 330 Q420 300 520 310 Q640 300 720 330 Q820 290 900 320 L1000 400 Z" />
      </g>
      {/* Glowing plants, left */}
      <g transform="translate(-20 -95)">
        <circle cx="200" cy="300" r="40" fill="url(#hs-bloom)" opacity="0.5" />
        <path d="M200 400 Q196 340 200 300 M226 400 Q230 350 244 322 M172 400 Q168 360 156 336" stroke="#2c5a6a" strokeWidth="4" fill="none" />
        <ellipse cx="200" cy="298" rx="18" ry="9" fill="#8fe0f0" />
        <ellipse cx="244" cy="320" rx="13" ry="7" fill="#7fd0e6" />
        <ellipse cx="156" cy="334" rx="14" ry="7" fill="#9be6f2" />
        <circle cx="282" cy="360" r="22" fill="url(#hs-bloom)" opacity="0.4" />
        <ellipse cx="282" cy="356" rx="10" ry="5" fill="#8fe0f0" />
        <path d="M282 400 V356" stroke="#2c5a6a" strokeWidth="3" />
      </g>
      {/* Glowing plants, right */}
      <g transform="translate(0 -95)">
        <circle cx="880" cy="330" r="30" fill="url(#hs-bloom)" opacity="0.4" />
        <path d="M880 400 Q884 360 880 330 M906 400 Q912 370 920 352" stroke="#2c5a6a" strokeWidth="3.5" fill="none" />
        <ellipse cx="880" cy="328" rx="13" ry="7" fill="#8fe0f0" />
        <ellipse cx="920" cy="350" rx="10" ry="5" fill="#7fd0e6" />
      </g>
    </svg>
  );
}

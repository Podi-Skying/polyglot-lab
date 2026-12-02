"use client";

import type { MasteryStage } from "@/types";

/* Original line art for the realm. Simple layered shapes, one palette, no third-party assets. */

export function CaveBackdrop({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <linearGradient id="cv-far" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1c2532" />
          <stop offset="1" stopColor="#10151d" />
        </linearGradient>
        <radialGradient id="cv-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#9cc3e0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#9cc3e0" stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* ceiling and stalactites */}
      <path d="M0 0H400V18C380 22 372 40 366 22C356 30 348 16 336 20C326 44 318 18 306 16C292 26 286 12 270 14C262 34 252 14 240 12C226 22 214 8 200 12C190 30 182 10 168 12C150 20 140 6 126 10C118 36 108 12 96 12C82 22 70 8 56 14C48 38 40 14 28 16C18 22 8 12 0 16Z" fill="#0f141b" />
      {/* far ridge */}
      <path d="M0 96C40 80 70 92 104 78C140 64 168 84 204 72C240 60 268 78 300 70C336 60 368 76 400 66V140H0Z" fill="url(#cv-far)" />
      {/* mist band */}
      <g className="realm-drift" opacity="0.5">
        <ellipse cx="120" cy="96" rx="140" ry="10" fill="#9cc3e0" opacity="0.08" />
        <ellipse cx="300" cy="102" rx="150" ry="9" fill="#9cc3e0" opacity="0.07" />
      </g>
      {/* path with glowing waypoints */}
      <path d="M30 128C90 112 130 122 180 108S280 98 330 104 380 96 392 92" fill="none" stroke="#d9b45f" strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="2 5" />
      {[
        [30, 128],
        [180, 108],
        [330, 104],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="9" fill="url(#cv-glow)" opacity="0.5" />
          <circle cx={x} cy={y} r="2" fill="#ece6d6" />
        </g>
      ))}
      {/* near rocks */}
      <path d="M0 140V118C18 110 30 122 46 116C60 110 66 126 84 124C96 122 100 132 112 140Z" fill="#0b0f14" />
      <path d="M290 140C300 126 316 128 326 118C340 106 352 122 366 114C380 108 390 118 400 112V140Z" fill="#0b0f14" />
    </svg>
  );
}

/**
 * The Forgotten Guardian: a hooded stone sentinel with a lantern in its chest.
 * The lantern dims as its HP falls.
 */
export function GuardianArt({ hp = 1, className = "" }: { hp?: number; className?: string }) {
  const glow = 0.25 + 0.75 * Math.max(0, Math.min(1, hp));
  return (
    <svg viewBox="0 0 160 200" className={className} aria-hidden>
      <defs>
        <radialGradient id="gd-core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f3dfa6" />
          <stop offset="0.4" stopColor="#d9b45f" />
          <stop offset="1" stopColor="#d9b45f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gd-stone" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3a4452" />
          <stop offset="1" stopColor="#1a212b" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="192" rx="56" ry="6" fill="#000" opacity="0.45" />
      {/* robe */}
      <path d="M80 18C58 18 44 38 42 62L30 186H130L118 62C116 38 102 18 80 18Z" fill="url(#gd-stone)" stroke="#55606e" strokeWidth="1.2" />
      {/* hood opening */}
      <path d="M80 30C66 30 58 42 58 56C58 66 66 74 80 74C94 74 102 66 102 56C102 42 94 30 80 30Z" fill="#0b0f14" />
      {/* eyes */}
      <path d="M68 54L76 55M84 55L92 54" stroke="#9cc3e0" strokeWidth="2.2" strokeLinecap="round" opacity={0.4 + 0.6 * glow} />
      {/* carved lines */}
      <path d="M54 96C66 104 94 104 106 96M50 130C66 138 94 138 110 130M46 162C64 170 96 170 114 162" fill="none" stroke="#55606e" strokeWidth="1" opacity="0.7" />
      <path d="M80 80V184" stroke="#2b3440" strokeWidth="1.5" />
      {/* lantern */}
      <circle cx="80" cy="112" r="30" fill="url(#gd-core)" opacity={glow * 0.55} />
      <rect x="70" y="100" width="20" height="24" rx="4" fill="#0f141b" stroke="#d9b45f" strokeOpacity="0.8" />
      <circle cx="80" cy="112" r="6" fill="#f3dfa6" opacity={glow} />
      {/* hands */}
      <path d="M48 120C56 116 64 118 70 112M112 120C104 116 96 118 90 112" stroke="#55606e" strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** A rune sigil that gains detail with each mastery stage. */
export function StageSigil({ stage, className = "" }: { stage: MasteryStage; className?: string }) {
  const n = ["encountered", "learned", "trained", "skilled", "mastered"].indexOf(stage);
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

export const BossPortrait = ({ className = "" }: { className?: string }) => <GuardianArt hp={1} className={className} />;

/** The explorer: a small white cat with a scarf, bedroll and lantern (Kai's character, drawn fresh in SVG). */
export function CatExplorer({ className = "", lantern = true }: { className?: string; lantern?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id="cat-lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe9b0" />
          <stop offset="0.45" stopColor="#ebc98f" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ebc98f" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="58" cy="114" rx="30" ry="4" fill="#000" opacity="0.4" />
      {/* bedroll + pack */}
      <rect x="20" y="52" width="26" height="30" rx="7" fill="#6b4f3a" stroke="#3a2a1f" />
      <rect x="16" y="44" width="34" height="13" rx="6.5" fill="#8a6a4c" stroke="#3a2a1f" />
      <path d="M22 50.5H44" stroke="#3a2a1f" strokeWidth="1" />
      {/* body */}
      <path d="M40 72C40 60 48 54 60 54C72 54 80 60 80 72V100C80 106 76 110 70 110H50C44 110 40 106 40 100Z" fill="#f4ebdd" stroke="#c9bfae" />
      {/* cloak */}
      <path d="M38 66C46 60 74 60 82 66L86 104C78 100 70 104 62 100C54 104 46 100 36 104Z" fill="#7a3f3a" opacity="0.92" />
      {/* scarf */}
      <path d="M44 60C52 66 68 66 76 60L77 67C68 72 52 72 43 67Z" fill="#b5584a" />
      <path d="M70 66L78 84L72 85L66 69Z" fill="#9c4a3f" />
      {/* legs */}
      <rect x="49" y="104" width="8" height="8" rx="3" fill="#f4ebdd" />
      <rect x="63" y="104" width="8" height="8" rx="3" fill="#f4ebdd" />
      {/* head */}
      <path d="M38 22L46 36M82 22L74 36" stroke="#f4ebdd" strokeWidth="0" />
      <path d="M36 40L38 16L52 30Z" fill="#f4ebdd" stroke="#c9bfae" />
      <path d="M84 40L82 16L68 30Z" fill="#f4ebdd" stroke="#c9bfae" />
      <path d="M40 24L42 30L47 30Z" fill="#e0a8a0" opacity="0.7" />
      <path d="M80 24L78 30L73 30Z" fill="#e0a8a0" opacity="0.7" />
      <ellipse cx="60" cy="40" rx="25" ry="21" fill="#f4ebdd" stroke="#c9bfae" />
      <ellipse cx="51" cy="40" rx="4.2" ry="6" fill="#141a23" />
      <ellipse cx="69" cy="40" rx="4.2" ry="6" fill="#141a23" />
      <circle cx="52.4" cy="37.6" r="1.3" fill="#fff" />
      <circle cx="70.4" cy="37.6" r="1.3" fill="#fff" />
      <path d="M58 48L60 49.5L62 48" stroke="#8a7a6a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      <path d="M36 45H44M36 49L44 47.5M84 45H76M84 49L76 47.5" stroke="#c9bfae" strokeWidth="0.9" />
      {/* lantern */}
      {lantern && (
        <g>
          <circle cx="94" cy="86" r="16" fill="url(#cat-lamp)" opacity="0.8" />
          <path d="M80 78L90 76" stroke="#f4ebdd" strokeWidth="4" strokeLinecap="round" />
          <path d="M94 72V76" stroke="#3a2a1f" strokeWidth="1.2" />
          <rect x="88" y="76" width="12" height="16" rx="3" fill="#2a2118" stroke="#ebc98f" />
          <circle cx="94" cy="84" r="3.5" fill="#ffe9b0" />
        </g>
      )}
    </svg>
  );
}

/** A glowing stone gate with an open book carved in it: the way into the day's quest. */
export function StoneGate({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 160" className={className} aria-hidden>
      <defs>
        <radialGradient id="sg-light" cx="0.5" cy="0.55" r="0.55">
          <stop offset="0" stopColor="#ffe9b0" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#ebc98f" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ebc98f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sg-stone" x1="0" x2="1">
          <stop offset="0" stopColor="#3b4a59" />
          <stop offset="1" stopColor="#253241" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="88" rx="60" ry="70" fill="url(#sg-light)" opacity="0.55" />
      <path d="M16 156V64C16 30 40 8 70 8S124 30 124 64V156Z" fill="url(#sg-stone)" stroke="#55636f" strokeWidth="1.5" />
      <path d="M30 156V68C30 42 48 24 70 24S110 42 110 68V156Z" fill="#141c27" />
      <path d="M30 156V68C30 42 48 24 70 24S110 42 110 68V156Z" fill="url(#sg-light)" opacity="0.6" />
      {/* carved book */}
      <path d="M44 82C52 78 62 78 70 84C78 78 88 78 96 82V112C88 108 78 108 70 114C62 108 52 108 44 112Z" fill="none" stroke="#fff3cf" strokeWidth="2" strokeLinejoin="round" />
      <path d="M70 84V114" stroke="#fff3cf" strokeWidth="1.5" />
      <path d="M50 90C56 88 62 88 66 91M50 98C56 96 62 96 66 99M74 91C78 88 84 88 90 90M74 99C78 96 84 96 90 98" stroke="#fff3cf" strokeWidth="1" opacity="0.7" />
      {/* keystone + runes */}
      <path d="M62 10H78L75 22H65Z" fill="#4a5968" stroke="#ebc98f" strokeOpacity="0.7" />
      <path d="M70 128V140M64 134H76" stroke="#ebc98f" strokeWidth="1.2" opacity="0.8" />
      {[40, 54, 86, 100].map((x) => (
        <circle key={x} cx={x} cy={x < 70 ? 150 - (x - 40) * 0.2 : 150 - (100 - x) * 0.2} r="1.6" fill="#ebc98f" opacity="0.6" />
      ))}
      <path d="M8 156H132" stroke="#55636f" strokeWidth="2" />
    </svg>
  );
}

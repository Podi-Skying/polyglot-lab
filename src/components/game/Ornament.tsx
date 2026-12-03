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

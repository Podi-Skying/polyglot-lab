/**
 * The core picture of each image schema (data/schemas.ts), drawn as a plain line diagram: the thing that
 * moves in gold, the ground, box or wall it moves against in the muted line colour.
 */

const ARROW = "schema-arrow";

function Defs() {
  return (
    <defs>
      <marker id={ARROW} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="var(--primary)" />
      </marker>
    </defs>
  );
}

const ground = { stroke: "currentColor", strokeOpacity: 0.45, strokeWidth: 2, fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const move = { stroke: "var(--primary)", strokeWidth: 2.5, fill: "none", strokeLinecap: "round" as const, markerEnd: `url(#${ARROW})` };
const piece = { fill: "var(--primary)", fillOpacity: 0.85 };

const DRAW: Record<string, React.ReactNode> = {
  together: (
    <>
      <rect x="14" y="18" width="16" height="16" rx="3" {...piece} />
      <rect x="20" y="64" width="16" height="16" rx="3" {...piece} />
      <rect x="48" y="40" width="16" height="16" rx="3" {...piece} />
      <path d="M72 50 H100" {...move} />
      <rect x="112" y="28" width="20" height="20" rx="3" {...piece} />
      <rect x="134" y="28" width="20" height="20" rx="3" {...piece} />
      <rect x="112" y="50" width="20" height="20" rx="3" {...piece} />
      <rect x="134" y="50" width="20" height="20" rx="3" {...piece} />
      <rect x="108" y="24" width="50" height="50" rx="6" {...ground} />
    </>
  ),
  up: (
    <>
      <rect x="58" y="10" width="34" height="80" rx="5" {...ground} />
      <rect x="62" y="22" width="26" height="64" rx="3" {...piece} fillOpacity={0.35} />
      <rect x="62" y="60" width="26" height="26" rx="3" {...piece} />
      <path d="M112 84 V20" {...move} />
      <path d="M52 22 H98" {...ground} strokeDasharray="3 4" />
    </>
  ),
  out: (
    <>
      <path d="M20 30 V82 H80 V30" {...ground} />
      <circle cx="50" cy="66" r="8" {...piece} fillOpacity={0.35} />
      <path d="M54 58 Q70 24 108 28" {...move} />
      <circle cx="128" cy="30" r="10" {...piece} />
    </>
  ),
  off: (
    <>
      <path d="M14 78 H146" {...ground} />
      <rect x="30" y="62" width="34" height="16" rx="3" {...piece} fillOpacity={0.3} />
      <path d="M66 66 Q92 54 104 36" {...move} />
      <rect x="108" y="16" width="34" height="16" rx="3" {...piece} transform="rotate(-12 125 24)" />
    </>
  ),
  down: (
    <>
      <path d="M14 84 H146" {...ground} />
      <rect x="62" y="8" width="36" height="14" rx="3" {...piece} fillOpacity={0.3} />
      <path d="M80 28 V60" {...move} />
      <rect x="58" y="68" width="44" height="16" rx="3" {...piece} />
    </>
  ),
  over: (
    <>
      <path d="M14 84 H146" {...ground} />
      <rect x="72" y="46" width="16" height="38" rx="2" {...ground} />
      <circle cx="28" cy="76" r="7" {...piece} fillOpacity={0.35} />
      <path d="M36 70 Q80 -6 124 70" {...move} />
      <circle cx="132" cy="76" r="7" {...piece} />
    </>
  ),
  through: (
    <>
      <path d="M48 30 H112 M48 70 H112" {...ground} />
      <path d="M48 30 V70" {...ground} strokeDasharray="3 4" />
      <path d="M112 30 V70" {...ground} strokeDasharray="3 4" />
      <path d="M12 50 H146" {...move} />
      <circle cx="80" cy="50" r="6" {...piece} />
    </>
  ),
  on: (
    <>
      <path d="M14 70 H146" {...ground} />
      <rect x="34" y="46" width="40" height="24" rx="3" {...piece} />
      <path d="M34 70 H74" stroke="var(--primary)" strokeWidth="4" strokeLinecap="round" />
      <path d="M84 60 H134" {...move} strokeDasharray="5 5" />
    </>
  ),
};

export function SchemaPicture({ id, className = "" }: { id: string; className?: string }) {
  const body = DRAW[id];
  if (!body) return null;
  return (
    <svg viewBox="0 0 160 100" className={`text-text ${className}`} role="img" aria-hidden>
      <Defs />
      {body}
    </svg>
  );
}

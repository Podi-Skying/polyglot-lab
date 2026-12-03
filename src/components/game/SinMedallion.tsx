import type { SinDef } from "@/data/realms";

/** A round seal for a sin: its element colour, its first character, and a ring of seven marks. */
export function SinMedallion({ sin, dim, className = "" }: { sin: SinDef; dim?: boolean; className?: string }) {
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full ${className}`}
      style={{
        background: `radial-gradient(circle at 35% 30%, ${sin.color}55, #0e1522 70%)`,
        boxShadow: dim ? "inset 0 0 0 1px rgba(255,255,255,0.12)" : `inset 0 0 0 1.5px ${sin.color}, 0 0 16px -4px ${sin.color}`,
        filter: dim ? "grayscale(0.8) brightness(0.7)" : undefined,
      }}
      aria-hidden
    >
      <span className="font-display text-[1.1em] leading-none" style={{ color: sin.color }}>
        {sin.nameZh[0]}
      </span>
    </span>
  );
}

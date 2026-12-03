/**
 * Each sin's element as a quiet particle layer: light rays for Pride, rising bubbles for Envy (water), embers
 * for Wrath (fire), settling dust for Sloth (earth), glints sweeping metal for Greed, snow for Gluttony (ice)
 * and drifting leaves for Lust (wood). CSS only, a handful of particles, behind the content; it stops when
 * effects are reduced or the system asks for less motion.
 */
export type SinElement = "pride" | "envy" | "wrath" | "sloth" | "greed" | "gluttony" | "lust";

const COUNT: Record<SinElement, number> = { pride: 3, envy: 7, wrath: 8, sloth: 6, greed: 4, gluttony: 9, lust: 6 };

export function SinAura({ sin, className = "", dense = false }: { sin: SinElement; className?: string; dense?: boolean }) {
  const n = Math.round(COUNT[sin] * (dense ? 1.6 : 1));
  return (
    <div className={`sin-aura sin-aura--${sin} ${className}`} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37 + 9) % 100}%`,
            animationDelay: `${-((i * 1.9) % 9)}s`,
            animationDuration: `${7 + (i % 4) * 1.6}s`,
            ["--s" as string]: `${0.7 + (i % 3) * 0.25}`,
          }}
        />
      ))}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { fxLevel } from "@/lib/fx";
import { sfx } from "@/lib/sfx";
import { useFxText } from "./text";

export type Reward = { label: string; value: string; tone?: "gold" | "blue" | "violet" };

/**
 * The reward reveal after a quest that really finished. The caller passes only values read from saved
 * state (EXP from the run or the answer records, a first clear only if no earlier victory exists, an unlock
 * only if its condition is met); this component shows them and invents nothing.
 * About 1.1 s: the chest appears with gold runes, the lid opens, a beam rises with a few motes, then the
 * rewards come up one by one. "Skip" shows everything at once. The list stays on screen afterwards.
 */
export function RewardChest({ title, rewards }: { title: string; rewards: Reward[] }) {
  const X = useFxText();
  const [still] = useState(() => fxLevel() === "reduced");
  const [skipped, setSkipped] = useState(still);
  const [done, setDone] = useState(still);
  useEffect(() => {
    if (done) return;
    const id = window.setTimeout(() => setDone(true), 1200);
    return () => window.clearTimeout(id);
  }, [done]);
  // The fanfare as the lid opens (at once when there is no animation). Once per chest.
  useEffect(() => {
    const id = window.setTimeout(() => sfx.fanfare(), still ? 0 : 400);
    return () => window.clearTimeout(id);
  }, [still]);
  const instant = skipped || still;
  return (
    <section className={`chest-panel ${instant ? "chest--instant" : ""}`} aria-label={title}>
      <div className="chest" aria-hidden>
        <div className="chest__beam" />
        <div className="chest__motes">
          {Array.from({ length: 6 }, (_, i) => (
            <i key={i} style={{ ["--x" as string]: `${(i - 2.5) * 9}px`, animationDelay: `${420 + i * 60}ms` }} />
          ))}
        </div>
        <svg viewBox="0 0 120 90" className="chest__svg">
          <g className="chest__lid">
            <path d="M14 40 Q14 14 60 14 Q106 14 106 40 Z" className="chest__wood" />
            <path d="M14 40 Q14 14 60 14 Q106 14 106 40" className="chest__trim" />
            <path d="M56 14 V40 M64 14 V40" className="chest__trim" />
          </g>
          <rect x="14" y="40" width="92" height="42" rx="4" className="chest__wood" />
          <path d="M14 40 H106 M14 82 H106 M56 40 V82 M64 40 V82" className="chest__trim" />
          <rect x="54" y="46" width="12" height="14" rx="2" className="chest__lock" />
          {[24, 36, 84, 96].map((x, i) => (
            <text key={x} x={x} y="66" className="chest__rune" style={{ animationDelay: `${80 + i * 60}ms` }}>
              {["ᚠ", "ᛉ", "ᛟ", "ᚹ"][i]}
            </text>
          ))}
        </svg>
      </div>
      <p className="font-display mt-1 text-center text-lg text-[var(--gold)]">{title}</p>
      <ul className="mt-3 space-y-1.5" role="status">
        {rewards.map((r, i) => (
          <li key={r.label} className="chest__item" style={{ animationDelay: instant ? "0ms" : `${560 + i * 160}ms` }}>
            <span className="text-muted">{r.label}</span>
            <span className={`font-semibold tabular-nums ${r.tone === "violet" ? "text-[var(--fx-violet)]" : r.tone === "blue" ? "text-[var(--fx-blue)]" : "text-[var(--gold)]"}`}>{r.value}</span>
          </li>
        ))}
      </ul>
      {!done && !instant && (
        <button type="button" onClick={() => { setSkipped(true); setDone(true); }} className="mx-auto mt-2 flex min-h-11 items-center rounded-lg px-3 text-xs text-muted hover:bg-white/5 hover:text-text">
          {X.skip}
        </button>
      )}
    </section>
  );
}

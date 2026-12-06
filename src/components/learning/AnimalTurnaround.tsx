"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { BASE_PATH } from "@/lib/basePath";
import { speak } from "@/lib/speech/speak";

/**
 * An animal turning slowly on the spot: front, side, back, the other side. Each view is one painting;
 * a quick sideways squash between them reads as a turn. The animal breathes while it stands, drag
 * sideways turns it by hand, and a tap makes it hop and says its name. Reduced motion: no breathing
 * or hop, and the views cross-fade instead of turning.
 */

type View = "front" | "side" | "back" | "side-r";
const LOOP: View[] = ["front", "side", "back", "side-r"];
const STEP_MS = 1900;

export const animalArt = (id: string, view: "front" | "side" | "back") => `${BASE_PATH}/art/animals/${id}-${view}.webp`;

export function AnimalTurnaround({ id, name, labels }: { id: string; name: string; labels: { front: string; side: string; back: string; pause: string; turn: string; hint: string } }) {
  const [view, setView] = useState<View>("front");
  const [shown, setShown] = useState<View>("front");
  const [squash, setSquash] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [hop, setHop] = useState(0);
  const reduce = useRef(false);
  const drag = useRef<{ x: number; moved: number } | null>(null);

  useEffect(() => {
    reduce.current = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce.current) setPlaying(false);
    for (const v of ["front", "side", "back"] as const) new Image().src = animalArt(id, v);
  }, [id]);

  // The squash: shrink to a sliver, swap the painting, open back up.
  useEffect(() => {
    if (view === shown) return;
    setSquash(true);
    const t = window.setTimeout(() => {
      setShown(view);
      setSquash(false);
    }, reduce.current ? 200 : 160);
    return () => window.clearTimeout(t);
  }, [view, shown]);

  const step = useCallback((dir: 1 | -1) => setView((v) => LOOP[(LOOP.indexOf(v) + dir + LOOP.length) % LOOP.length]), []);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => step(1), STEP_MS);
    return () => window.clearInterval(t);
  }, [playing, step]);

  const say = () => {
    if (name) void speak({ text: name, lang: "en" });
  };
  const side = shown === "side" || shown === "side-r";
  const base = shown === "side-r" ? "side" : shown;

  return (
    <div>
      <div
        className="at-stage"
        role="img"
        aria-label={`${name}. ${labels.hint}`}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) >= 50) {
            setPlaying(false);
            step(dx < 0 ? 1 : -1);
            d.x = e.clientX;
            d.moved++;
          }
        }}
        onPointerUp={() => {
          if (drag.current && drag.current.moved === 0) {
            say();
            if (!reduce.current) setHop((h) => h + 1);
          }
          drag.current = null;
        }}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className={`at-turn ${squash ? "at-turn--squash" : ""}`}>
          <div key={hop} className={`at-breath ${side ? "at-breath--walk" : ""} ${hop ? "at-breath--hop" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={animalArt(id, base)} alt="" draggable={false} className="at-animal" style={shown === "side-r" ? { transform: "scaleX(-1)" } : undefined} />
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["front", "side", "back"] as const).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={base === v}
            onClick={() => {
              setPlaying(false);
              setView(v);
            }}
            className={`rounded-xl border px-1 pb-1 pt-1.5 text-xs ${base === v ? "border-[var(--gold)] bg-[var(--gold)]/10" : "border-white/10 bg-black/25"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={animalArt(id, v)} alt="" className="mx-auto mb-0.5 h-10 max-w-full object-contain" />
            {labels[v]}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-muted">
        <span>{labels.hint}</span>
        <button type="button" onClick={() => setPlaying((p) => !p)} className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-[var(--gold)]">
          {playing ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
          {playing ? labels.pause : labels.turn}
        </button>
      </div>
    </div>
  );
}

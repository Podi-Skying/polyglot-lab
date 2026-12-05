"use client";

import { useEffect, useRef } from "react";
import { art } from "@/components/game/Art";
import { fxLevel } from "@/lib/fx";
import { useFxText } from "./text";

const MS = 1400;

/**
 * The Forgotten Guardian's entrance, before the first question of a run: a dark cavern with drifting mist,
 * a summoning circle lighting up, the silhouette rising behind the fog, its eyes, then the name and the
 * encounter. 1.4 s, skippable by tap, key or the Skip button; `onDone` hands focus back to the question.
 * It is pure presentation: phases, question order and damage are untouched.
 */
export function BossIntro({ name, status, onDone }: { name: string; status: string; onDone: () => void }) {
  const X = useFxText();
  const done = useRef(false);
  const finish = useRef(onDone);
  finish.current = onDone;

  useEffect(() => {
    const end = () => {
      if (done.current) return;
      done.current = true;
      finish.current();
    };
    if (fxLevel() === "reduced") {
      end();
      return;
    }
    const timer = window.setTimeout(end, MS);
    // Skip on a click (not pointerdown), so the whole tap lands on this overlay and never on an answer
    // below it. The skipping key is swallowed too, so it can't type into or submit the question.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      end();
    };
    const onClick = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      end();
    };
    const arm = window.setTimeout(() => {
      window.addEventListener("click", onClick, true);
      window.addEventListener("keydown", onKey, true);
    }, 80);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(arm);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);

  return (
    <div className="boss-intro" role="dialog" aria-label={`${name} · ${status}`}>
      <div className="boss-intro__cave" />
      {/* A few motes rising from the circle; the slower far layer and faster near layer give the parallax. */}
      <div className="boss-intro__motes" aria-hidden>
        {Array.from({ length: 9 }, (_, i) => (
          <i key={i} style={{ ["--x" as string]: `${(i - 4) * 7}%`, animationDelay: `${380 + ((i * 47) % 260)}ms` }} />
        ))}
      </div>
      <div className="boss-intro__mist boss-intro__mist--far" />
      <svg className="boss-intro__circle" viewBox="-100 -30 200 60" aria-hidden>
        <ellipse rx="92" ry="22" />
        <ellipse rx="74" ry="17" className="thin" />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <circle key={i} cx={Math.cos(a) * 83} cy={Math.sin(a) * 19.5} r="1.6" style={{ animationDelay: `${300 + i * 30}ms` }} />;
        })}
      </svg>
      <div className="boss-intro__figure" aria-hidden>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("boss-guardian")} alt="" />
        <i className="boss-intro__eye" style={{ left: "52.8%" }} />
        <i className="boss-intro__eye" style={{ left: "58.3%" }} />
      </div>
      <div className="boss-intro__mist boss-intro__mist--near" />
      <div className="boss-intro__title">
        <p className="boss-intro__name font-display">{name}</p>
        <p className="boss-intro__status">{status}</p>
      </div>
      <button type="button" autoFocus className="boss-intro__skip" onClick={() => !done.current && ((done.current = true), onDone())}>
        {X.skip}
      </button>
    </div>
  );
}

/**
 * Phase change inside a battle: a thin rune line opens across the stage and the phase name settles in.
 * About 900 ms, not blocking anything underneath.
 */
export function PhaseBanner({ label, line }: { label: string; line?: string }) {
  return (
    <div className={`phase-banner ${line ? "phase-banner--line" : ""}`} aria-hidden>
      <div className="flex items-center gap-3">
        <i />
        <span className="font-display">{label}</span>
        <i />
      </div>
      {line && <p className="phase-banner__line">{line}</p>}
    </div>
  );
}

/** The boss speaking over the stage for a moment (its opening line); never blocks the question. */
export function BossSpeech({ line }: { line: string }) {
  return (
    <p className="boss-speech" role="status">
      {line}
    </p>
  );
}

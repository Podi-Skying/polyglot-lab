"use client";

import { useSyncExternalStore } from "react";

/**
 * Short sound cues, synthesised with Web Audio (no sound files to download). Like the visual effects in
 * fx.ts they only mark an event that already happened (an answer was graded and saved); they never decide
 * anything. Quiet by design, and the player can turn them off in Settings ("pl-sfx" in this browser).
 *
 * Tones: a rising two-note chime for a right answer (one step higher for every answer of a combo), a low
 * soft blip for a miss, a bright pluck for EXP, a three-note fanfare for a level-up or victory.
 */

export type SfxChoice = "on" | "off";
const KEY = "pl-sfx";
const listeners = new Set<() => void>();
let chosen: SfxChoice | null = null;

export function sfxChoice(): SfxChoice {
  if (typeof window === "undefined") return "on";
  if (chosen) return chosen;
  try {
    chosen = localStorage.getItem(KEY) === "off" ? "off" : "on";
  } catch {
    chosen = "on";
  }
  return chosen;
}

export function setSfxChoice(choice: SfxChoice) {
  chosen = choice;
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    // storage blocked: the choice lasts for this visit
  }
  listeners.forEach((l) => l());
  if (choice === "on") sfx.correct();
}

export function useSfxChoice(): SfxChoice {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    sfxChoice,
    () => "on",
  );
}

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (typeof window === "undefined" || sfxChoice() === "off") return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    // Browsers start the context suspended until a tap; every cue follows a tap, so resuming here works.
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** One note: a soft attack and an exponential fade, so nothing clicks. */
function note(freq: number, at: number, dur: number, { type = "sine", gain = 0.08 }: { type?: OscillatorType; gain?: number } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + at;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** A pentatonic step above C5 for each combo step, so a long combo climbs without sounding harsh. */
const STEPS = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const step = (i: number) => STEPS[Math.max(0, Math.min(STEPS.length - 1, i))];

export const sfx = {
  /** A right answer. `combo` (1 = first in a row) raises the chime one step per answer. */
  correct(combo = 1) {
    const i = Math.max(0, combo - 1);
    note(step(i), 0, 0.18, { type: "triangle", gain: 0.07 });
    note(step(i + 2), 0.07, 0.26, { type: "triangle", gain: 0.06 });
  },
  /** A hinted right answer: one soft note. */
  assisted() {
    note(523.25, 0, 0.2, { type: "sine", gain: 0.05 });
  },
  /** A miss: low and short, never a buzzer. */
  wrong() {
    note(196, 0, 0.22, { type: "sine", gain: 0.07 });
    note(164.81, 0.08, 0.28, { type: "sine", gain: 0.05 });
  },
  /** EXP arriving in the bar. */
  exp() {
    note(1318.51, 0, 0.09, { type: "sine", gain: 0.035 });
    note(1567.98, 0.05, 0.12, { type: "sine", gain: 0.03 });
  },
  /** A blow landing on a boss. */
  hit() {
    note(220, 0, 0.12, { type: "square", gain: 0.03 });
    note(110, 0.02, 0.18, { type: "sine", gain: 0.08 });
  },
  /** The explorer losing a heart. */
  hurt() {
    note(146.83, 0, 0.3, { type: "sawtooth", gain: 0.025 });
    note(110, 0.06, 0.3, { type: "sine", gain: 0.07 });
  },
  /** A new card found. */
  discover() {
    [783.99, 987.77, 1174.66].forEach((f, i) => note(f, i * 0.06, 0.3, { type: "sine", gain: 0.04 }));
  },
  /** A level-up or a victory. */
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => note(f, i * 0.1, i === 3 ? 0.6 : 0.22, { type: "triangle", gain: 0.06 }));
  },
};

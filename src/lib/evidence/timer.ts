/**
 * Active-time accounting for study sessions (spec §3.2). Pure so it can be
 * unit-tested; the React hook only feeds it clock ticks and input events.
 *
 * - Time counts as active only while the page is visible, the learner has not
 *   paused, and the last real input (key, click/tap, scroll, typing, media
 *   control) was within `idleAfterMs`. Mouse movement alone never counts.
 * - Visible but quiet time is idle time. Hidden or paused time is not counted.
 * - A single tick never adds more than MAX_STEP_MS, so a sleeping laptop or a
 *   throttled background tab can't add a burst of time.
 */

export const MAX_STEP_MS = 5_000;

/** Idle allowance by kind of work: reading and thinking need longer than flashcards. */
export const IDLE_AFTER_MS = {
  flashcards: 90_000,
  recall: 180_000,
  reading: 300_000,
} as const;

export interface TimerState {
  activeMs: number;
  idleMs: number;
  lastTick: number;
  lastInput: number;
  paused: boolean;
}

export type TimerStatus = "active" | "idle" | "paused" | "hidden";

export function startTimer(now: number): TimerState {
  return { activeMs: 0, idleMs: 0, lastTick: now, lastInput: now, paused: false };
}

export function timerStatus(s: TimerState, now: number, visible: boolean, idleAfterMs: number): TimerStatus {
  if (s.paused) return "paused";
  if (!visible) return "hidden";
  return now - s.lastInput <= idleAfterMs ? "active" : "idle";
}

export function tick(s: TimerState, now: number, visible: boolean, idleAfterMs: number): TimerState {
  const dt = Math.max(0, Math.min(now - s.lastTick, MAX_STEP_MS));
  const status = timerStatus(s, now, visible, idleAfterMs);
  if (status === "active") return { ...s, activeMs: s.activeMs + dt, lastTick: now };
  if (status === "idle") return { ...s, idleMs: s.idleMs + dt, lastTick: now };
  return { ...s, lastTick: now };
}

/** A real input: settle time up to now, then mark the learner as present. */
export function input(s: TimerState, now: number, visible: boolean, idleAfterMs: number): TimerState {
  return { ...tick(s, now, visible, idleAfterMs), lastInput: now };
}

export function setPaused(s: TimerState, paused: boolean, now: number, visible: boolean, idleAfterMs: number): TimerState {
  const settled = tick(s, now, visible, idleAfterMs);
  return { ...settled, paused, lastInput: paused ? settled.lastInput : now };
}

/** Minutes for StudySession.durationMinutes, to one decimal. */
export function activeMinutes(activeMs: number): number {
  return Math.round(activeMs / 6_000) / 10;
}

"use client";

import { useSyncExternalStore } from "react";
import { sfx } from "./sfx";

/**
 * Polyglot Lab's visual effects: short, meaningful bursts drawn in one fixed layer above the page.
 * They only decorate events that already happened (an answer was graded, a card was found); they never
 * change grading, scheduling or progress, and they never take input (pointer-events: none).
 *
 * Each effect also plays its short sound cue (sfx.ts), which the player can turn off on its own.
 *
 * Colour roles: gold = success, blue = learning progress, violet = rare discovery, crimson = error.
 * "reduced" (the setting, or the system's reduced-motion) keeps a soft glow and drops movement and particles.
 */

export type FxLevel = "full" | "reduced";
const KEY = "pl-fx";
const listeners = new Set<() => void>();
let chosen: FxLevel | null = null;

function systemReduced() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function readChoice(): FxLevel {
  if (chosen) return chosen;
  try {
    const v = localStorage.getItem(KEY);
    chosen = v === "reduced" ? "reduced" : "full";
  } catch {
    chosen = "full";
  }
  return chosen;
}

/** The player's choice (not the system setting); "full" unless they picked reduced. */
export function fxChoice(): FxLevel {
  return typeof window === "undefined" ? "full" : readChoice();
}

/** What actually plays: reduced when either the player or the system asks for less motion. */
export function fxLevel(): FxLevel {
  return fxChoice() === "reduced" || systemReduced() ? "reduced" : "full";
}

export function setFxChoice(level: FxLevel) {
  chosen = level;
  try {
    localStorage.setItem(KEY, level);
  } catch {
    // storage blocked: the choice lasts for this visit
  }
  applyFxAttribute();
  listeners.forEach((l) => l());
}

/** Mirrors the choice on <html data-fx>, so CSS can calm ambient effects too. */
export function applyFxAttribute() {
  if (typeof document !== "undefined") document.documentElement.dataset.fx = fxChoice();
}

export function useFxChoice(): FxLevel {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    fxChoice,
    () => "full",
  );
}

// ---------- the layer ----------

let layer: HTMLDivElement | null = null;
function getLayer() {
  if (layer && document.body.contains(layer)) return layer;
  layer = document.createElement("div");
  layer.className = "fx-layer";
  layer.setAttribute("aria-hidden", "true");
  document.body.appendChild(layer);
  return layer;
}

type Origin = Element | { x: number; y: number } | null | undefined;
function pointOf(origin: Origin) {
  if (!origin) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  if ("getBoundingClientRect" in origin) {
    const r = origin.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  return origin;
}

/** Adds one element to the layer at a point and removes it when its animation ends (or after `ms`). */
function spawn(className: string, origin: Origin, html = "", ms = 1400, vars: Record<string, string | number> = {}) {
  if (typeof document === "undefined") return null;
  const { x, y } = pointOf(origin);
  const el = document.createElement("div");
  el.className = className;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, String(v));
  el.innerHTML = html;
  getLayer().appendChild(el);
  window.setTimeout(() => el.remove(), ms);
  return el;
}

function sparks(count: number, tone: string) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (360 / count) * i + (i % 2 ? 8 : -8);
    const dist = 34 + (i % 3) * 10;
    return `<i style="--a:${angle}deg;--d:${dist}px;--c:${tone};animation-delay:${(i % 4) * 18}ms"></i>`;
  }).join("");
}

/** The glyph ring used by success and discovery: a thin circle of runes that turns and fades. */
const RUNE_RING = `<svg viewBox="-50 -50 100 100"><circle r="40" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="2 5"/><circle r="31" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.6"/>${Array.from(
  { length: 8 },
  (_, i) => `<path transform="rotate(${i * 45}) translate(0 -40)" d="M0 -3 L2 0 L0 3 L-2 0Z" fill="currentColor"/>`,
).join("")}</svg>`;

/** Briefly tints an element's outline (the reduced form of every effect: colour only, no movement). */
function glow(el: Element | null | undefined, cls: string) {
  if (!el || !("classList" in el)) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  window.setTimeout(() => el.classList.remove(cls), 900);
}

export const fx = {
  /**
   * A correct answer, played only after grading: the answer card lifts slightly with a warm gold border and
   * one glow pulse, a few gold motes rise from it, and a faint glyph turns behind the success mark.
   * 250–450 ms, nothing full-screen; text stays where it is and readable.
   */
  success(answer?: Element | null, mark?: Element | null, combo = 1) {
    sfx.correct(combo);
    glow(answer, fxLevel() === "reduced" ? "fx-glow-gold" : "fx-correct");
    if (fxLevel() === "reduced") return;
    spawn("fx-sparks fx-small", answer, sparks(8, "var(--fx-gold)"), 500);
    if (mark) spawn("fx-glyph fx-gold", mark, RUNE_RING, 500);
  },
  /**
   * A wrong answer: a soft crimson border pulse on the answer, a muted crimson rune behind the mark, and a
   * few motes drawn inward, as if the word went back to a sealed memory. No shake, no flash, no overlay;
   * the correction and explanation show at once.
   */
  error(answer?: Element | null, mark?: Element | null) {
    sfx.wrong();
    glow(answer, fxLevel() === "reduced" ? "fx-glow-crimson" : "fx-wrong");
    if (fxLevel() === "reduced") return;
    spawn("fx-sparks fx-inward", answer, sparks(6, "var(--fx-crimson)"), 600);
    if (mark) spawn("fx-glyph fx-crimson fx-muted", mark, RUNE_RING, 600);
  },
  /** A rare find (a new card): violet glyphs and star motes. */
  discover(origin?: Element | null) {
    sfx.discover();
    if (fxLevel() === "reduced") return glow(origin, "fx-glow-violet");
    spawn("fx-ring fx-violet", origin, RUNE_RING, 1100);
    spawn("fx-sparks fx-stars", origin, sparks(12, "var(--fx-violet)"), 1100);
  },
  /** A number or word that rises from where it was earned (EXP, damage, a new level). */
  float(origin: Origin, text: string, tone: "gold" | "blue" | "violet" | "crimson" = "blue") {
    const el = spawn(`fx-float fx-${tone}${fxLevel() === "reduced" ? " fx-still" : ""}`, origin, "", 1300);
    if (el) el.textContent = text;
  },
  /** A blow landing on a boss: a gold slash across it and the damage rising. */
  hit(target: Element | null | undefined, damage: number) {
    sfx.hit();
    if (fxLevel() === "full") spawn("fx-slash", target, "<i></i>", 600);
    if (damage > 0) fx.float(target, `−${damage}`, "gold");
  },
  /** A victory: a magic circle turns open behind the result, with gold motes. About 1.4 s, never blocking. */
  victory(origin?: Element | null) {
    sfx.fanfare();
    if (fxLevel() === "reduced") return glow(origin, "fx-glow-gold");
    spawn("fx-circle fx-gold", origin, RUNE_RING, 1500);
    spawn("fx-sparks fx-wide", origin, sparks(18, "var(--fx-gold)"), 1500);
  },
};

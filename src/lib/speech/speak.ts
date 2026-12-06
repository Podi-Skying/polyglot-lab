"use client";

import { useSyncExternalStore } from "react";
import { BASE_PATH } from "@/lib/basePath";
import { audioKey } from "@/lib/japanese/audio";
import { JA_AUDIO_LINES } from "@/data/japaneseAudio";
import { EN_AUDIO_LINES } from "@/data/englishAudio";
import { deviceSupported, speakDevice, stopDevice, type DeviceFailure, type SpeechLang } from "./device";
import { naturalActive, naturalCached, naturalReady, prefetchNatural, preloadNatural, speakNatural, stopNatural, unlockAudio } from "./natural";

/**
 * The one way the app reads text aloud. Every read-aloud button, listening question and word card goes through
 * `speak()`, which picks the engine, falls back when one stays silent, and records what happened, so a silent
 * button can be traced on any page (the read-aloud check, components/speech/SpeechCheck).
 *
 * English: the natural on-device voice (Kokoro) once its model is ready, the device's English voice meanwhile
 *   and as the fallback.
 * English lines with a pre-recorded clip (public/audio/en, the restaurant's dialogue) play the clip first.
 * Japanese: a pre-recorded clip when the line has one (public/audio/ja), else the device's Japanese voice.
 */

export type { SpeechLang };
export type Engine = "clip" | "natural" | "device";
export type SpeakFailure = DeviceFailure | "empty" | "natural" | "clip";

export interface SpeakRequest {
  text: string;
  lang: SpeechLang;
  /** Played without a tap (a listening question opening): a browser may refuse that. */
  auto?: boolean;
  /** Runs when the speech finishes (or fails). */
  onEnd?: () => void;
}

export interface SpeakResult {
  ok: boolean;
  engine?: Engine;
  /** Why the last engine tried stayed silent. */
  reason?: SpeakFailure;
  tried: Engine[];
}

export interface SpeechLogEntry extends SpeakResult {
  id: number;
  at: number;
  text: string;
  lang: SpeechLang;
  ms: number;
  auto: boolean;
}

/* ----------------------------------- log ---------------------------------- */

let log: SpeechLogEntry[] = [];
let logId = 0;
const logListeners = new Set<() => void>();
function record(e: SpeechLogEntry) {
  log = [e, ...log].slice(0, 40);
  logListeners.forEach((l) => l());
}
const subscribeLog = (l: () => void) => {
  logListeners.add(l);
  return () => logListeners.delete(l);
};
const EMPTY: SpeechLogEntry[] = [];
/** The latest read-aloud attempts on any page, newest first. */
export function useSpeechLog() {
  return useSyncExternalStore(subscribeLog, () => log, () => EMPTY);
}

/* ---------------------------------- clips --------------------------------- */

export const clipCount = () => JA_AUDIO_LINES.size;
export const hasJaClip = (text: string) => JA_AUDIO_LINES.has(text);
export const hasEnClip = (text: string) => EN_AUDIO_LINES.has(text);
const clipUrl = (text: string, lang: SpeechLang) => `${BASE_PATH}/audio/${lang}/${audioKey(text)}.mp3`;

/** Fetches the clips for these lines ahead of time, so the taps that play them start at once. */
export function preloadClips(texts: string[], lang: SpeechLang = "en") {
  const has = lang === "en" ? hasEnClip : hasJaClip;
  for (const t of new Set(texts.map((x) => x.trim()))) if (has(t)) void fetch(clipUrl(t, lang)).catch(() => {});
}

let clip: HTMLAudioElement | null = null;
function stopClip() {
  clip?.pause();
  clip = null;
}

function playClip(text: string, onEnd?: () => void, lang: SpeechLang = "ja"): Promise<boolean> {
  stopClip();
  stopNatural();
  stopDevice();
  // Created and played inside the tap, so iOS Safari allows it.
  const a = new Audio(clipUrl(text, lang));
  clip = a;
  if (onEnd) a.addEventListener("ended", onEnd, { once: true });
  return a.play().then(
    () => true,
    () => false,
  );
}

/* ---------------------------------- speak --------------------------------- */

/** English with a blank ("______") reads the blank as a short pause. */
const spoken = (text: string, lang: SpeechLang) => (lang === "en" ? text.replace(/_{2,}/g, "…") : text).trim();

async function device(text: string, lang: SpeechLang, onEnd?: () => void): Promise<SpeakResult> {
  stopClip();
  stopNatural();
  const r = await speakDevice(text, lang, onEnd);
  return r.ok ? { ok: true, engine: "device", tried: ["device"] } : { ok: false, reason: r.reason, tried: ["device"] };
}

async function natural(text: string, onEnd?: () => void): Promise<SpeakResult> {
  stopClip();
  stopDevice();
  const ok = await speakNatural(text, undefined, onEnd);
  return ok ? { ok: true, engine: "natural", tried: ["natural"] } : { ok: false, reason: "natural", tried: ["natural"] };
}

/** Tries `first`, then `then` if it stayed silent; the result lists both. */
async function chain(first: () => Promise<SpeakResult>, then?: () => Promise<SpeakResult>): Promise<SpeakResult> {
  const a = await first();
  if (a.ok || !then) return a;
  const b = await then();
  return { ...b, tried: [...a.tried, ...b.tried], reason: b.ok ? undefined : (b.reason ?? a.reason) };
}

/** Reads text aloud. Call it inside the tap (Safari and iOS only allow audio that starts there). */
export async function speak(req: SpeakRequest): Promise<SpeakResult> {
  const started = performance.now();
  const text = spoken(req.text, req.lang);
  let result: SpeakResult;
  if (!text) result = { ok: false, reason: "empty", tried: [] };
  else if (req.lang === "ja") {
    if (hasJaClip(req.text.trim())) {
      // Clip first; the device voice if the clip can't play (missing file, blocked).
      result = await chain(
        async () => ((await playClip(req.text.trim(), req.onEnd)) ? { ok: true, engine: "clip", tried: ["clip"] } : { ok: false, reason: "clip", tried: ["clip"] }),
        () => device(text, "ja", req.onEnd),
      );
    } else result = await device(text, "ja", req.onEnd);
  } else if (hasEnClip(req.text.trim())) {
    // Clip first; the device voice if the clip can't play (missing file, blocked, offline).
    result = await chain(
      async () => ((await playClip(req.text.trim(), req.onEnd, "en")) ? { ok: true, engine: "clip", tried: ["clip"] } : { ok: false, reason: "clip", tried: ["clip"] }),
      () => device(text, "en", req.onEnd),
    );
  } else {
    if (!req.auto) unlockAudio();
    const nat = naturalActive();
    // The natural voice when its clip is already made (it plays at once). Otherwise the device voice right
    // in the tap, while the natural clip is made in the background for next time: making one takes several
    // seconds, and a tap that waits that long sounds broken. Each falls back to the other.
    const naturalNow = nat && ((naturalReady() && naturalCached(text)) || !deviceSupported());
    if (nat) preloadNatural();
    if (nat && !naturalNow) prefetchNatural(text);
    result = naturalNow ? await chain(() => natural(text, req.onEnd), () => device(text, "en", req.onEnd)) : await chain(() => device(text, "en", req.onEnd), nat ? () => natural(text, req.onEnd) : undefined);
  }
  if (!result.ok) req.onEnd?.();
  record({ ...result, id: ++logId, at: Date.now(), text: req.text, lang: req.lang, ms: Math.round(performance.now() - started), auto: !!req.auto });
  return result;
}

/** Stops whatever is being read. */
export function stopSpeaking() {
  stopClip();
  stopNatural();
  stopDevice();
}

/** Whether the app can read this language aloud at all on this device. */
export function canSpeak(lang: SpeechLang) {
  if (lang === "ja") return true; // clips work everywhere; other lines say why if the device has no voice
  return deviceSupported() || naturalActive();
}

/** Starts making the natural English clip ahead of a likely tap (hover, focus), so the tap plays it at once. */
export function warmUp(text: string, lang: SpeechLang) {
  if (lang === "en" && !hasEnClip(text.trim())) prefetchNatural(spoken(text, "en"));
}

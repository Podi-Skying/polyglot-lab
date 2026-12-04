"use client";

import { useSyncExternalStore } from "react";
import { BASE_PATH } from "@/lib/basePath";

/**
 * Natural English speech made on this device: Kokoro-82M (Apache 2.0) runs in a Web Worker
 * (public/tts-worker.js). The model (~90 MB) downloads from Hugging Face once and the browser caches it;
 * no account, no key, and the text never leaves the browser. Until it is ready, or on a browser that
 * can't run it, callers fall back to the device's own voice.
 */

export type NaturalVoiceId = "bf_emma" | "bm_george" | "af_heart" | "device";
export const NATURAL_VOICES: NaturalVoiceId[] = ["bf_emma", "bm_george", "af_heart", "device"];
const VOICE_KEY = "pl-en-voice";

export type NaturalState = { state: "idle" | "loading" | "ready" | "failed" | "unsupported"; progress: number; voice: NaturalVoiceId };

let snapshot: NaturalState = { state: "idle", progress: 0, voice: "bf_emma" };
const listeners = new Set<() => void>();
function set(next: Partial<NaturalState>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

let worker: Worker | null = null;
let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let seq = 0;
const pending = new Map<number, (r: { pcm?: Float32Array; rate?: number }) => void>();
const clips = new Map<string, { pcm: Float32Array; rate: number }>();
let initialised = false;

function supported() {
  return typeof window !== "undefined" && typeof Worker !== "undefined" && typeof WebAssembly !== "undefined" && !!(window.AudioContext ?? (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);
}

function init() {
  if (initialised || typeof window === "undefined") return;
  initialised = true;
  let voice: NaturalVoiceId = "bf_emma";
  try {
    const saved = localStorage.getItem(VOICE_KEY) as NaturalVoiceId | null;
    if (saved && NATURAL_VOICES.includes(saved)) voice = saved;
  } catch {
    // storage blocked: keep the default voice
  }
  snapshot = { ...snapshot, voice, state: supported() ? "idle" : "unsupported" };
}

function getWorker() {
  if (worker) return worker;
  worker = new Worker(`${BASE_PATH}/tts-worker.js`, { type: "module" });
  worker.onmessage = ({ data }) => {
    if (data.type === "progress") set({ progress: data.value });
    else if (data.type === "ready") set({ state: "ready", progress: 100 });
    else if (data.type === "failed") set({ state: "failed" });
    else if (data.type === "audio") {
      pending.get(data.id)?.(data.error ? {} : { pcm: data.pcm, rate: data.rate });
      pending.delete(data.id);
    }
  };
  worker.onerror = () => set({ state: "failed" });
  return worker;
}

/** Starts the one-time model download in the background (no-op if the device voice is chosen). */
export function preloadNatural() {
  init();
  if (snapshot.voice === "device" || snapshot.state !== "idle") return;
  set({ state: "loading" });
  getWorker().postMessage({ type: "load" });
}

/** Call inside a tap: iOS Safari only lets audio start from a gesture, and a resumed context stays allowed. */
export function unlockAudio() {
  if (!supported()) return;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
}

/** True when natural speech should be tried for this request (chosen, supported, not failed). */
export function naturalActive() {
  init();
  return snapshot.voice !== "device" && snapshot.state !== "unsupported" && snapshot.state !== "failed";
}

const making = new Map<string, Promise<{ pcm: Float32Array; rate: number } | null>>();

/** The clip for a text, made once per voice and kept in memory (deduped while it is being made). */
function clipFor(text: string, voice: NaturalVoiceId) {
  const key = `${voice}|${text}`;
  const done = clips.get(key);
  if (done) return Promise.resolve(done);
  let job = making.get(key);
  if (!job) {
    const id = ++seq;
    job = new Promise<{ pcm?: Float32Array; rate?: number }>((resolve) => {
      pending.set(id, resolve);
      getWorker().postMessage({ type: "speak", id, text, voice });
    }).then((r) => {
      making.delete(key);
      if (!r.pcm || !r.rate) return null;
      const clip = { pcm: r.pcm, rate: r.rate };
      if (clips.size > 300) clips.delete(clips.keys().next().value as string);
      clips.set(key, clip);
      return clip;
    });
    making.set(key, job);
  }
  return job;
}

/** Makes the clip ahead of time (e.g. when a card appears), so the tap plays at once. Only once the model is ready. */
export function prefetchNatural(text: string) {
  init();
  const clean = text.trim();
  if (!clean || snapshot.voice === "device" || snapshot.state !== "ready") return;
  void clipFor(clean, snapshot.voice);
}

/** Speaks with the natural voice. Resolves true once audio starts, false if it couldn't (caller falls back). */
export async function speakNatural(text: string, voice = snapshot.voice, onEnd?: () => void): Promise<boolean> {
  init();
  const clean = text.trim();
  if (!clean || voice === "device" || !naturalActive()) return false;
  preloadNatural();
  const clip = await clipFor(clean, voice);
  if (!clip) return false;
  unlockAudio();
  if (!ctx) return false;
  // A context the browser keeps suspended (no tap yet) would "play" in silence: report it instead.
  if (ctx.state !== "running") {
    await Promise.race([ctx.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 400))]);
    if ((ctx.state as AudioContextState) !== "running") return false;
  }
  try {
    source?.stop();
  } catch {
    // already stopped
  }
  const buffer = ctx.createBuffer(1, clip.pcm.length, clip.rate);
  buffer.getChannelData(0).set(clip.pcm);
  const node = ctx.createBufferSource();
  node.buffer = buffer;
  node.connect(ctx.destination);
  if (onEnd) node.onended = onEnd;
  node.start();
  source = node;
  return true;
}

export function setNaturalVoice(voice: NaturalVoiceId) {
  init();
  try {
    localStorage.setItem(VOICE_KEY, voice);
  } catch {
    // storage blocked: the choice lasts for this visit
  }
  set({ voice });
  if (voice !== "device") preloadNatural();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}
const server: NaturalState = { state: "idle", progress: 0, voice: "bf_emma" };

export function useNaturalVoice(): NaturalState {
  return useSyncExternalStore(
    subscribe,
    () => {
      init();
      return snapshot;
    },
    () => server,
  );
}

/** Stops the natural voice if it is playing (another line is about to start). */
export function stopNatural() {
  try {
    source?.stop();
  } catch {
    // already stopped
  }
  source = null;
}

/** True once the natural voice's model is loaded and chosen. */
export function naturalReady() {
  init();
  return snapshot.voice !== "device" && snapshot.state === "ready";
}

/** The natural voice's state right now (outside React). */
export function naturalSnapshot(): NaturalState {
  init();
  return snapshot;
}

/** Whether the natural clip for this text is already made (a tap can play it at once). */
export function naturalCached(text: string, voice = snapshot.voice) {
  return clips.has(`${voice}|${text.trim()}`);
}

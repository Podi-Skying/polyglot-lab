"use client";

import { BASE_PATH } from "@/lib/basePath";
import { audioKey } from "@/lib/japanese/audio";
import { speak, stopSpeaking } from "@/lib/speech/speak";
import { ZH_AUDIO_LINES } from "@/data/patternAudio";

/**
 * The Pattern Workshop's narrator (level 1): Chinese teaching lines with English words in them. A line is
 * cut into Chinese pieces (pre-recorded clips, or the device's Chinese voice) and English words (the app's
 * English voice), played one after another. Starting a new line stops the old one.
 */

export type Segment = { lang: "zh" | "en"; text: string };

/** "pede 就是 foot，腳。" → [en "pede"], [zh "就是"], [en "foot"], [zh "，腳。"] */
export function segments(line: string): Segment[] {
  const out: Segment[] = [];
  const re = /[A-Za-z][A-Za-z']*(?:\s+[A-Za-z][A-Za-z']*)*/g;
  let at = 0;
  for (const m of line.matchAll(re)) {
    const zh = line.slice(at, m.index).trim();
    if (/[^\s，。、！？：；,.!?]/.test(zh)) out.push({ lang: "zh", text: zh });
    out.push({ lang: "en", text: m[0] });
    at = m.index! + m[0].length;
  }
  const rest = line.slice(at).trim();
  if (/[^\s，。、！？：；,.!?]/.test(rest)) out.push({ lang: "zh", text: rest });
  return out;
}

/** Every Chinese piece of these lines: what the recording script records. */
export const zhPieces = (lines: string[]) => [...new Set(lines.flatMap((l) => segments(l).filter((s) => s.lang === "zh").map((s) => s.text)))];

const clipUrl = (text: string) => `${BASE_PATH}/audio/zh/${audioKey(text)}.mp3`;

// One audio element for every clip: once a tap has started it, iOS lets it play the next clips too.
let player: HTMLAudioElement | null = null;
let run = 0;

function playZh(text: string): Promise<void> {
  return new Promise((done) => {
    if (ZH_AUDIO_LINES.has(text)) {
      player ??= new Audio();
      player.src = clipUrl(text);
      player.onended = () => done();
      player.onerror = () => done();
      player.play().catch(() => done());
      return;
    }
    if (typeof speechSynthesis === "undefined") return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-TW";
    const voice = speechSynthesis.getVoices().find((v) => /^zh[-_](TW|HK|Hant)/i.test(v.lang)) ?? speechSynthesis.getVoices().find((v) => /^zh/i.test(v.lang));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.onend = () => done();
    u.onerror = () => done();
    speechSynthesis.speak(u);
  });
}

function playEn(text: string): Promise<void> {
  return new Promise((done) => {
    void speak({ text, lang: "en", onEnd: () => done() }).then((r) => {
      if (!r.ok) done();
    });
  });
}

export function stopNarration() {
  run++;
  player?.pause();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  stopSpeaking();
}

/** Reads the lines in order. Resolves true when finished, false when another narration replaced it. */
export async function narrate(lines: string[]): Promise<boolean> {
  stopNarration();
  const me = run;
  for (const line of lines) {
    for (const s of segments(line)) {
      if (me !== run) return false;
      await (s.lang === "zh" ? playZh(s.text) : playEn(s.text));
    }
  }
  return me === run;
}

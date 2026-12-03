"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The browser's own text-to-speech (free, offline on most systems). Absent → listening questions are skipped.
 *
 * Browsers are fussy about it: Safari and iOS only speak when `speak()` runs inside the tap itself, Chrome and
 * Safari can drop a `speak()` that follows `cancel()`, Chrome can sit paused after the tab was in the
 * background, voices load late, and an utterance can be garbage-collected mid-sentence. So: speak right in the
 * tap, pick a real voice for the language once voices arrive, resume first, cancel only when something is
 * already playing, and keep the utterance referenced until it ends.
 */
export function useSpeech(lang = "en-GB") {
  const [canSpeak, setCanSpeak] = useState(false);
  const voice = useRef<SpeechSynthesisVoice | null>(null);
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const ok = typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
    setCanSpeak(ok);
    if (!ok) return;
    const synth = window.speechSynthesis;
    const norm = (l: string) => l.replace("_", "-").toLowerCase();
    const pick = () => {
      const voices = synth.getVoices();
      const want = norm(lang);
      const base = want.split("-")[0];
      voice.current =
        voices.find((v) => norm(v.lang) === want && v.localService) ??
        voices.find((v) => norm(v.lang) === want) ??
        voices.find((v) => norm(v.lang).startsWith(`${base}-`) || norm(v.lang) === base) ??
        null;
    };
    pick();
    synth.addEventListener("voiceschanged", pick);
    return () => synth.removeEventListener("voiceschanged", pick);
  }, [lang]);

  /** Speaks the text. Resolves true once speech starts, false if the browser can't or stays silent. */
  const speak = useCallback(
    (text: string) =>
      new Promise<boolean>((resolve) => {
        if (!canSpeak || !text.trim()) return resolve(false);
        const synth = window.speechSynthesis;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        try {
          if (voice.current) u.voice = voice.current;
        } catch {
          // A voice object the browser won't take: the language alone still picks one.
        }
        u.rate = 0.9;
        let settled = false;
        const done = (ok: boolean) => {
          if (settled) return;
          settled = true;
          resolve(ok);
        };
        u.onstart = () => done(true);
        u.onerror = () => done(false);
        u.onend = () => {
          if (current.current === u) current.current = null;
          done(true);
        };
        current.current = u;
        if (synth.speaking || synth.pending) synth.cancel();
        synth.resume();
        synth.speak(u);
        // No start event within three seconds: treat it as silent so the caller can say so.
        window.setTimeout(() => done(synth.speaking), 3000);
      }),
    [canSpeak, lang],
  );
  return { canSpeak, speak };
}

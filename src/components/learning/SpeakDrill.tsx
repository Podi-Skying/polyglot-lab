"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square } from "lucide-react";
import { LangSay } from "@/components/game/SayButton";
import { recorderMime } from "@/lib/baseline";

/**
 * Say the model line yourself, then hear yourself next to the model (Kai's revamp, item A, 2026-12-07).
 * The recording stays in this tab's memory and is gone when you move on; nothing is uploaded.
 * Optionally (off by default, remembered on this device) the browser's speech recognition writes down
 * what it heard and marks the model words it didn't catch. In Chrome that sends the audio to Google,
 * which the switch says. English only, like the questions around it.
 */

const MAX_SECONDS = 20;
const KEY = "polyglot.speak.transcribe";

type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
};

function recognitionCtor(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const words = (s: string): string[] => s.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) ?? [];

/** The model's words, each marked whether the recogniser heard it. Pure. */
export function heardWords(model: string, heard: string): { word: string; heard: boolean }[] {
  const pool = words(heard);
  return model.split(/\s+/).filter(Boolean).map((token) => {
    const w = words(token)[0];
    if (!w) return { word: token, heard: true };
    const i = pool.indexOf(w);
    if (i >= 0) pool.splice(i, 1);
    return { word: token, heard: i >= 0 };
  });
}

export function SpeakDrill({ text, className = "" }: { text: string; className?: string }) {
  const [state, setState] = useState<"idle" | "recording" | "done" | "error">("idle");
  const [url, setUrl] = useState<string | null>(null);
  const [secs, setSecs] = useState(0);
  const [transcribe, setTranscribe] = useState(false);
  const [canTranscribe, setCanTranscribe] = useState(false);
  const [heard, setHeard] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const recog = useRef<Recognition | null>(null);
  const said = useRef("");
  const player = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setCanTranscribe(!!recognitionCtor());
    try {
      setTranscribe(localStorage.getItem(KEY) === "1");
    } catch {}
  }, []);
  useEffect(
    () => () => {
      if (rec.current?.state === "recording") rec.current.stop();
      recog.current?.stop();
    },
    [],
  );
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  // The recording stops itself after MAX_SECONDS.
  useEffect(() => {
    if (state !== "recording") return;
    const start = Date.now();
    const id = window.setInterval(() => {
      const s = Math.floor((Date.now() - start) / 1000);
      setSecs(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
    return () => window.clearInterval(id);
  }, [state]);

  const start = async () => {
    const mime = recorderMime();
    if (!mime || !navigator.mediaDevices?.getUserMedia) return setState("error");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      return setState("error");
    }
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream, { mimeType: mime });
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setUrl(URL.createObjectURL(new Blob(chunks, { type: mime })));
      setState("done");
    };
    rec.current = r;
    said.current = "";
    setHeard(null);
    const Ctor = transcribe ? recognitionCtor() : undefined;
    if (Ctor) {
      const g = new Ctor();
      g.continuous = true;
      g.interimResults = false;
      g.lang = "en-AU";
      g.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) said.current += ` ${e.results[i][0].transcript}`;
      };
      recog.current = g;
      try {
        g.start();
      } catch {}
    }
    r.start();
    setSecs(0);
    setState("recording");
  };

  const stop = () => {
    const g = recog.current;
    recog.current = null;
    if (g) {
      try {
        g.stop();
      } catch {}
    }
    // A moment for the recogniser's last words before the result is shown.
    window.setTimeout(
      () => {
        if (rec.current?.state === "recording") rec.current.stop();
        if (g) setHeard(said.current.trim());
      },
      g ? 600 : 0,
    );
  };

  const playMine = () => {
    if (!url) return;
    player.current?.pause();
    player.current = new Audio(url);
    void player.current.play();
  };

  return (
    <div className={`rounded-2xl border border-white/10 bg-black/25 p-3 ${className}`} lang="en">
      <p className="text-xs text-muted">Say it yourself, then compare</p>
      {heard === null && <p className="mt-1 text-base">{text}</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {state === "recording" ? (
          <button type="button" onClick={stop} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-red-300/50 bg-red-400/10 px-3 text-sm text-red-200">
            <Square className="size-4 fill-current" aria-hidden />
            Stop · {secs}s
          </button>
        ) : (
          <button type="button" onClick={() => void start()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-3 text-sm hover:border-[var(--gold)]/60">
            <Mic className="size-4" aria-hidden />
            {state === "done" ? "Record again" : "Record"}
          </button>
        )}
        {state === "done" && url && (
          <button type="button" onClick={playMine} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 text-sm text-[var(--gold)]">
            <Play className="size-4" aria-hidden />
            Me
          </button>
        )}
        <span className="inline-flex items-center gap-1 text-sm text-muted">
          Model
          <LangSay text={text} lang="en" className="size-10" />
        </span>
      </div>
      {state === "error" && <p className="mt-2 text-xs text-[var(--warning)]">The microphone isn&apos;t available. Allow it for this site in your browser settings.</p>}
      {heard !== null && (
        <p className="mt-2 text-sm leading-relaxed">
          {heard ? (
            heardWords(text, heard).map((w, i) => (
              <span key={i} className={w.heard ? "" : "rounded bg-amber-300/15 text-amber-200 underline decoration-amber-300/70 decoration-dotted underline-offset-4"}>
                {w.word}{" "}
              </span>
            ))
          ) : (
            <span className="text-muted">Nothing was recognised. Try again a little louder.</span>
          )}
          {heard && <span className="mt-1 block text-xs text-muted">Words the recogniser didn&apos;t catch are underlined. It&apos;s a rough guide, not a score.</span>}
        </p>
      )}
      {canTranscribe && (
        <label className="mt-2 flex items-start gap-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={transcribe}
            onChange={(e) => {
              setTranscribe(e.target.checked);
              try {
                localStorage.setItem(KEY, e.target.checked ? "1" : "0");
              } catch {}
            }}
            className="mt-0.5 size-4 accent-[var(--gold)]"
          />
          <span>Check which words were heard. Chrome sends the audio to Google for this; leave it off to keep your voice on this device.</span>
        </label>
      )}
    </div>
  );
}

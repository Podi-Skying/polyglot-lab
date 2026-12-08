"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mic, Play, Square } from "lucide-react";
import { fmt } from "@/i18n";
import { RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { SpeakDrill } from "@/components/learning/SpeakDrill";
import { useReadingText } from "@/components/reading/text";
import { articleById } from "@/data/reading";
import { canSpeak, speak, stopSpeaking } from "@/lib/speech/speak";
import { LISTEN_GOAL, loadReading, saveReading, sentencesOf, shadowPauseMs, withListen, type ReadingProgress } from "@/lib/reading";

/**
 * Listening to an article and shadowing it (100LS, docs/LEARNING_PRINCIPLES.md P11). Kept apart from reading,
 * so reading itself is never interrupted (P5). The article is read sentence by sentence with the sentence
 * marked; in shadowing a pause follows each sentence to say it back. The text can be hidden for later
 * passes. A listen counts (P12) only when it ran from the first sentence to the last without a jump.
 */
export default function ListenPage() {
  return (
    <Suspense>
      <Listen />
    </Suspense>
  );
}

function Listen() {
  const R = useReadingText();
  const article = articleById(useSearchParams().get("id"));
  const lines = useMemo(() => (article ? article.paragraphs.map((para, p) => sentencesOf(para).map((s) => ({ p, text: s.text }))).flat() : []), [article]);
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  const [voice, setVoice] = useState(true);
  const [current, setCurrent] = useState<number | null>(null);
  const [turn, setTurn] = useState(false);
  const [shadow, setShadow] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [drill, setDrill] = useState<number | null>(null);
  const [justCounted, setJustCounted] = useState(false);
  // Each run gets a number; stopping or starting again makes the old run's callbacks do nothing.
  const run = useRef(0);
  const fromStart = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lineRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    setProgress(loadReading());
    setVoice(canSpeak("en"));
    // Leaving the page ends the run: its callbacks check this counter.
    const runs = run;
    const pause = timer;
    return () => {
      runs.current++;
      stopSpeaking();
      if (pause.current) clearTimeout(pause.current);
    };
  }, []);

  useEffect(() => {
    if (current !== null) lineRefs.current[current]?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current]);

  if (!article)
    return (
      <RealmFrame backdrop={false}>
        <Link href="/reading/" className={realmSecondary}>
          {R.back}
        </Link>
      </RealmFrame>
    );

  const stop = () => {
    run.current++;
    stopSpeaking();
    if (timer.current) clearTimeout(timer.current);
    setCurrent(null);
    setTurn(false);
  };

  const finished = () => {
    const next = withListen(loadReading(), article.id);
    saveReading(next);
    setProgress(next);
    setJustCounted(true);
  };

  const say = (i: number, id: number) => {
    if (id !== run.current) return;
    if (i >= lines.length) {
      setCurrent(null);
      setTurn(false);
      if (fromStart.current) finished();
      return;
    }
    setCurrent(i);
    setTurn(false);
    void speak({
      text: lines[i].text,
      lang: "en",
      onEnd: () => {
        if (id !== run.current) return;
        if (!shadow) return say(i + 1, id);
        setTurn(true);
        timer.current = setTimeout(() => say(i + 1, id), shadowPauseMs(lines[i].text));
      },
    });
  };

  // Started inside the tap, as Safari requires for audio.
  const start = (i: number) => {
    stop();
    setDrill(null);
    setJustCounted(false);
    fromStart.current = i === 0;
    say(i, run.current);
  };

  const listens = progress?.listens[article.id] ?? 0;
  const playing = current !== null;

  return (
    <RealmFrame backdrop={false}>
      <Link href="/reading/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {R.back}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <p className="text-xs text-muted">{R.listenTitle}</p>
        <h1 className="mt-1 font-display text-2xl" lang="en">
          {article.title}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{R.listenLore}</p>
        <div className="mt-4 rounded-2xl bg-white/5 p-3">
          <p className="font-display text-xl tabular-nums">{fmt(R.listenCount, { n: listens })}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
            <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.min(100, (listens / LISTEN_GOAL) * 100)}%`, minWidth: listens ? 4 : 0 }} />
          </div>
          <p className="mt-2 text-xs text-muted">{R.listenCountNote}</p>
        </div>
        {!voice && <p className="mt-3 text-sm text-[var(--warning)]">{R.noVoice}</p>}
      </section>

      <div className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[var(--bg)]/90 p-2 backdrop-blur">
        {playing ? (
          <button type="button" onClick={stop} className={`${realmPrimary} min-w-32`}>
            <Square className="size-4" aria-hidden />
            {R.pause}
          </button>
        ) : (
          <button type="button" disabled={!voice} onClick={() => start(0)} className={`${realmPrimary} min-w-32`}>
            <Play className="size-4" aria-hidden />
            {R.play}
          </button>
        )}
        <div role="radiogroup" aria-label={R.modeShadow} className="flex rounded-full bg-white/5 p-1 text-sm">
          {([false, true] as const).map((v) => (
            <button
              key={String(v)}
              type="button"
              role="radio"
              aria-checked={shadow === v}
              disabled={playing}
              onClick={() => setShadow(v)}
              className={`min-h-11 rounded-full px-3 transition-colors disabled:opacity-60 ${shadow === v ? "bg-[var(--primary)]/25 text-text" : "text-muted hover:text-text"}`}
            >
              {v ? R.modeShadow : R.modeListen}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setHidden((h) => !h)} aria-pressed={hidden} className={realmGhost}>
          {hidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
          {hidden ? R.showText : R.hideText}
        </button>
      </div>

      {justCounted && (
        <p role="status" className="mt-3 rounded-2xl border border-[var(--success)]/40 bg-[var(--success)]/10 p-3 text-sm">
          {fmt(R.listenedOnce, { n: listens })}
        </p>
      )}

      <article className="mt-4 space-y-4 rounded-3xl border border-white/10 bg-black/25 p-5 text-lg leading-relaxed sm:p-7" lang="en">
        {article.paragraphs.map((_, p) => (
          <div key={p}>
            {lines.map((line, i) =>
              line.p !== p ? null : (
                <span key={i}>
                  <button
                    ref={(el) => {
                      lineRefs.current[i] = el;
                    }}
                    type="button"
                    disabled={!voice}
                    onClick={() => (drill === i ? setDrill(null) : setDrill(i))}
                    aria-current={current === i ? "true" : undefined}
                    className={`inline rounded-md px-0.5 text-left transition-[background-color,filter] duration-200 motion-reduce:transition-none ${
                      current === i ? (turn ? "bg-[var(--gold)]/25" : "bg-[var(--primary)]/25") : "hover:bg-white/5"
                    } ${hidden && current !== i ? "blur-[5px] select-none" : ""}`}
                  >
                    {line.text}
                  </button>{" "}
                  {current === i && turn && (
                    <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-[var(--gold)]/20 px-2 py-0.5 text-xs text-[var(--gold)]" lang={undefined}>
                      <Mic className="size-3" aria-hidden />
                      {R.yourTurn}
                    </span>
                  )}
                  {drill === i && !playing && (
                    <div className="my-2 rounded-2xl bg-white/5 p-3 text-base">
                      <button type="button" onClick={() => start(i)} className={`${realmSecondary} mb-2`}>
                        <Play className="size-4" aria-hidden />
                        {R.playFrom}
                      </button>
                      <span className="block text-xs text-muted">{R.practise}</span>
                      <SpeakDrill text={line.text} className="mt-1" />
                    </div>
                  )}
                </span>
              ),
            )}
          </div>
        ))}
      </article>
    </RealmFrame>
  );
}

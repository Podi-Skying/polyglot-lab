"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Headphones } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { QuestionGroups } from "@/components/mock/QuestionGroups";
import { LISTENING_TESTS } from "@/data/mockTests";
import { BASE_PATH } from "@/lib/basePath";
import { bandFor, baselineDB } from "@/lib/baseline";
import { newId } from "@/lib/id";
import { scoreMock } from "@/lib/mockTest";

/**
 * The in-app IELTS-format listening test (data/mockTests): four parts, forty questions, each recording
 * heard once. Before each part there's time to read the questions, after it time to check, and two
 * minutes at the end to go over everything; then it's marked and saved as a baseline result.
 * The test itself is in English only; the screens around it follow the app's language.
 */

const LOOK = 30;
const CHECK_PART = 30;
const CHECK_END = 120;

const TEXT = {
  en: {
    back: "Baseline test",
    title: "Listening mock test",
    body: "Four parts, 40 questions, about 30 minutes. Like the real test, each recording plays once, and you can't pause it. Answer while you listen.",
    note: "Written for Polyglot Lab in the IELTS format; the band is an estimate. Use headphones and find a quiet place.",
    start: "Start the test",
    score: "{c} / 40",
    band: "about band {b}",
    saved: "Saved to your baseline results.",
    review: "Go through your answers",
    script: "Show what was said",
    again: "Back to the baseline page",
  },
  "zh-Hant": {
    back: "基準測試",
    title: "聽力模擬考",
    body: "共 4 段、40 題，約 30 分鐘。跟正式考試一樣，每段錄音只播一次、不能暫停，邊聽邊作答。",
    note: "題目是 Polyglot Lab 依 IELTS 格式自編，band 為估計值。請戴耳機、找安靜的地方。",
    start: "開始考試",
    score: "{c} / 40",
    band: "約 band {b}",
    saved: "已存進你的基準測試紀錄。",
    review: "對答案",
    script: "顯示錄音內容",
    again: "回基準測試頁",
  },
} as const;

type Stage = { part: number; step: "look" | "play" | "after" } | { part: -1; step: "intro" | "check" | "done" };

export default function ListeningMockPage() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const { today } = useAppData();
  const test = LISTENING_TESTS[0];
  const [stage, setStage] = useState<Stage>({ part: -1, step: "intro" });
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [left, setLeft] = useState(0);
  const [progress, setProgress] = useState(0);
  const [audioError, setAudioError] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [result, setResult] = useState<{ correct: number } | null>(null);
  const inTest = stage.step !== "intro" && stage.step !== "done";

  // Leaving mid-test loses the answers: ask first.
  useEffect(() => {
    if (!inTest) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [inTest]);
  useEffect(() => () => audio.current?.pause(), []);

  const finish = async () => {
    audio.current?.pause();
    const all = test.parts.flatMap((p) => p.answers);
    const s = scoreMock(all, answers);
    setResult({ correct: s.correct });
    setStage({ part: -1, step: "done" });
    await baselineDB().records.add({ id: newId(), date: today, kind: "listening", source: "polyglot", testId: test.id, correct: s.correct, total: s.total, answers, createdAt: new Date().toISOString() });
  };

  const play = (part: number) => {
    setAudioError(false);
    setProgress(0);
    const a = new Audio(`${BASE_PATH}/audio/mock/${test.id}-${test.parts[part].id}.mp3`);
    audio.current?.pause();
    audio.current = a;
    a.ontimeupdate = () => a.duration && setProgress(a.currentTime / a.duration);
    a.onended = () => setStage({ part, step: "after" });
    a.onerror = () => setAudioError(true);
    void a.play().catch(() => setAudioError(true));
    setStage({ part, step: "play" });
  };

  const next = () => {
    if (stage.part >= 0 && stage.part + 1 < test.parts.length) setStage({ part: stage.part + 1, step: "look" });
    else setStage({ part: -1, step: "check" });
  };

  // The countdowns: reading time before a part, checking time after it and at the end.
  useEffect(() => {
    const secs = stage.step === "look" ? LOOK : stage.step === "after" ? CHECK_PART : stage.step === "check" ? CHECK_END : 0;
    if (!secs) return;
    setLeft(secs);
    const end = Date.now() + secs * 1000;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(s);
      if (s > 0) return;
      window.clearInterval(id);
      if (stage.step === "look") play(stage.part);
      else if (stage.step === "after") next();
      else void finish();
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage.part, stage.step]);

  const answer = (n: number, v: string) => setAnswers((a) => ({ ...a, [n]: v }));
  const band = result ? bandFor("listening", result.correct, 40) : null;

  if (stage.step === "intro")
    return (
      <RealmFrame backdrop={false}>
        <Back T={T} />
        <section className="mx-auto mt-2 max-w-2xl rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-6">
          <Headphones className="size-8 text-[var(--gold)]" aria-hidden />
          <h1 className="mt-2 font-display text-2xl">{T.title}</h1>
          <p className="mt-2 text-sm text-text/85">{T.body}</p>
          <p className="mt-2 text-xs text-muted">{T.note}</p>
          <button type="button" className={`${realmPrimary} mt-5 w-full`} onClick={() => setStage({ part: 0, step: "look" })}>
            {T.start}
          </button>
        </section>
      </RealmFrame>
    );

  if (stage.step === "done" && result)
    return (
      <RealmFrame backdrop={false}>
        <Back T={T} />
        <section className="mx-auto mt-2 max-w-3xl rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-6 text-center">
          <h1 className="font-display text-2xl">{T.title}</h1>
          <p className="mt-3 font-display text-5xl tabular-nums text-[var(--gold)]">{fmt(T.score, { c: result.correct })}</p>
          {band !== null && <p className="mt-1 text-lg">{fmt(T.band, { b: band })}</p>}
          <p className="mt-2 text-sm text-success">{T.saved}</p>
        </section>
        <h2 className="mx-auto mt-6 max-w-3xl font-display text-xl">{T.review}</h2>
        <div className="mx-auto mt-3 max-w-3xl space-y-6">
          {test.parts.map((p) => (
            <section key={p.id} className="rounded-3xl border border-white/10 bg-black/30 p-4 sm:p-5">
              <h3 className="font-display text-lg" lang="en">
                {p.title}
              </h3>
              <audio controls preload="none" className="mt-2 w-full" src={`${BASE_PATH}/audio/mock/${test.id}-${p.id}.mp3`} />
              <div className="mt-3">
                <QuestionGroups groups={p.groups} answers={answers} onAnswer={() => {}} review={p.answers} />
              </div>
              <details className="mt-3 rounded-2xl bg-black/25 p-3 text-sm">
                <summary className="cursor-pointer text-[var(--gold)]">{T.script}</summary>
                <div className="mt-2 space-y-2" lang="en">
                  {p.script.map((s, i) => (
                    <p key={i}>{s.text}</p>
                  ))}
                </div>
              </details>
            </section>
          ))}
        </div>
        <div className="mx-auto mt-6 max-w-3xl">
          <Link href="/baseline/" className={`${realmSecondary} w-full`}>
            {T.again}
          </Link>
        </div>
      </RealmFrame>
    );

  // In the test: English only.
  const parts = stage.part >= 0 ? [test.parts[stage.part]] : test.parts;
  const status =
    stage.step === "look"
      ? `You now have ${left} seconds to look at the questions.`
      : stage.step === "play"
        ? "Listen and answer the questions."
        : stage.step === "after"
          ? `You have ${left} seconds to check your answers.`
          : `You have ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")} to check all your answers.`;
  return (
    <RealmFrame backdrop={false}>
      <div lang="en" className="mx-auto max-w-3xl">
        <div className="sticky top-2 z-10 rounded-2xl border border-[var(--gold)]/30 bg-[#0f1424]/95 p-3 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display">{stage.part >= 0 ? `${test.title} · ${test.parts[stage.part].title} of 4` : test.title}</p>
            <p className="text-sm text-text/85" role="status">
              {status}
            </p>
          </div>
          {stage.step === "play" && (
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden>
              <div className="h-full bg-[var(--gold)] transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
            </div>
          )}
          {audioError && stage.part >= 0 && (
            <p className="mt-2 text-sm text-[var(--warning)]">
              The recording didn&apos;t start.{" "}
              <button type="button" className="underline" onClick={() => play(stage.part)}>
                Play it
              </button>
            </p>
          )}
          <div className="mt-2 flex gap-2">
            {stage.step === "look" && (
              <button type="button" className={realmSecondary} onClick={() => play(stage.part)}>
                I&apos;m ready: play the recording
              </button>
            )}
            {stage.step === "after" && (
              <button type="button" className={realmSecondary} onClick={next}>
                {stage.part + 1 < test.parts.length ? "Go to the next part" : "Check all answers"}
              </button>
            )}
            {stage.step === "check" && (
              <button type="button" className={realmPrimary} onClick={() => void finish()}>
                Submit my answers
              </button>
            )}
          </div>
        </div>
        <div className="mt-4 space-y-6">
          {parts.map((p) => (
            <section key={p.id}>
              {stage.part < 0 && <h2 className="mb-2 font-display text-lg">{p.title}</h2>}
              <QuestionGroups groups={p.groups} answers={answers} onAnswer={answer} />
            </section>
          ))}
        </div>
      </div>
    </RealmFrame>
  );
}

function Back({ T }: { T: { back: string } }) {
  return (
    <Link href="/baseline/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
      ← {T.back}
    </Link>
  );
}

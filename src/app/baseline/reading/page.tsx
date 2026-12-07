"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { QuestionGroups } from "@/components/mock/QuestionGroups";
import { READING_TESTS } from "@/data/mockTests";
import { bandFor, baselineDB } from "@/lib/baseline";
import { newId } from "@/lib/id";
import { groupNumbers, scoreMock } from "@/lib/mockTest";

/**
 * The in-app IELTS-format reading test (data/mockTests): three passages, forty questions, sixty minutes.
 * The passage and its questions sit side by side on a wide screen; the test is marked and saved as a
 * baseline result when time runs out or it's handed in. The test itself is in English only.
 */

const MINUTES = 60;

const TEXT = {
  en: {
    back: "Baseline test",
    title: "Reading mock test",
    body: "Three passages, 40 questions, 60 minutes. The test hands itself in when time runs out.",
    note: "Academic module. Written for Polyglot Lab in the IELTS format; the band is an estimate.",
    start: "Start the test",
    score: "{c} / 40",
    band: "about band {b}",
    saved: "Saved to your baseline results.",
    review: "Go through your answers",
    again: "Back to the baseline page",
  },
  "zh-Hant": {
    back: "基準測試",
    title: "閱讀模擬考",
    body: "共 3 篇、40 題，60 分鐘。時間到會自動交卷。",
    note: "學術組（Academic）。題目是 Polyglot Lab 依 IELTS 格式自編，band 為估計值。",
    start: "開始考試",
    score: "{c} / 40",
    band: "約 band {b}",
    saved: "已存進你的基準測試紀錄。",
    review: "對答案",
    again: "回基準測試頁",
  },
} as const;

export default function ReadingMockPage() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const { today } = useAppData();
  const test = READING_TESTS[0];
  const [step, setStep] = useState<"intro" | "test" | "done">("intro");
  const [passage, setPassage] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [endAt, setEndAt] = useState(0);
  const [left, setLeft] = useState(MINUTES * 60);
  const [correct, setCorrect] = useState<number | null>(null);

  useEffect(() => {
    if (step !== "test") return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [step]);

  const finish = async () => {
    const s = scoreMock(
      test.passages.flatMap((p) => p.answers),
      answers,
    );
    setCorrect(s.correct);
    setStep("done");
    window.scrollTo({ top: 0 });
    await baselineDB().records.add({ id: newId(), date: today, kind: "reading", module: test.module, source: "polyglot", testId: test.id, correct: s.correct, total: s.total, answers, createdAt: new Date().toISOString() });
  };

  useEffect(() => {
    if (step !== "test") return;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(id);
        void finish();
      }
    }, 500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, endAt]);

  const answered = Object.values(answers).filter((v) => v.trim()).length;
  const handIn = () => {
    const blank = 40 - answered;
    if (blank > 0 && !window.confirm(`${blank} question${blank === 1 ? " is" : "s are"} still unanswered. Hand in anyway?`)) return;
    void finish();
  };

  if (step === "intro")
    return (
      <RealmFrame backdrop={false}>
        <Back T={T} />
        <section className="mx-auto mt-2 max-w-2xl rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-6">
          <BookOpen className="size-8 text-[var(--gold)]" aria-hidden />
          <h1 className="mt-2 font-display text-2xl">{T.title}</h1>
          <p className="mt-2 text-sm text-text/85">{T.body}</p>
          <p className="mt-2 text-xs text-muted">{T.note}</p>
          <button
            type="button"
            className={`${realmPrimary} mt-5 w-full`}
            onClick={() => {
              setEndAt(Date.now() + MINUTES * 60_000);
              setLeft(MINUTES * 60);
              setStep("test");
            }}
          >
            {T.start}
          </button>
        </section>
      </RealmFrame>
    );

  const band = correct !== null ? bandFor("reading", correct, 40, test.module) : null;
  const p = test.passages[passage];
  const nums = p.groups.flatMap(groupNumbers);

  return (
    <RealmFrame backdrop={false}>
      {step === "done" && correct !== null ? (
        <>
          <Back T={T} />
          <section className="mx-auto mt-2 max-w-3xl rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-6 text-center">
            <h1 className="font-display text-2xl">{T.title}</h1>
            <p className="mt-3 font-display text-5xl tabular-nums text-[var(--gold)]">{fmt(T.score, { c: correct })}</p>
            {band !== null && <p className="mt-1 text-lg">{fmt(T.band, { b: band })}</p>}
            <p className="mt-2 text-sm text-success">{T.saved}</p>
          </section>
          <h2 className="mx-auto mt-6 max-w-3xl font-display text-xl">{T.review}</h2>
        </>
      ) : (
        <div lang="en" className="sticky top-2 z-10 rounded-2xl border border-[var(--gold)]/30 bg-[#0f1424]/95 p-3 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display">{test.title}</p>
            <p className={`tabular-nums ${left < 300 ? "text-[var(--warning)]" : "text-text/85"}`} role="timer" aria-label="Time left">
              {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left · {answered}/40 answered
            </p>
            <button type="button" className={realmSecondary} onClick={handIn}>
              Hand in
            </button>
          </div>
        </div>
      )}

      <div lang="en" className="mt-3 flex gap-2" role="tablist" aria-label="Passages">
        {test.passages.map((x, i) => (
          <button
            key={x.id}
            type="button"
            role="tab"
            aria-selected={passage === i}
            onClick={() => {
              setPassage(i);
              window.scrollTo({ top: 0 });
            }}
            className={`min-h-11 flex-1 rounded-xl border px-3 text-sm ${passage === i ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]" : "border-white/10 text-text/80"}`}
          >
            Passage {i + 1}
          </button>
        ))}
      </div>

      <div lang="en" className="mt-4 grid gap-5 xl:grid-cols-2">
        <article className="rounded-3xl border border-white/10 bg-black/30 p-5 xl:sticky xl:top-24 xl:max-h-[calc(100vh-7rem)] xl:overflow-y-auto">
          <p className="text-xs text-muted">
            Questions {nums[0]}–{nums[nums.length - 1]}
          </p>
          <h2 className="mt-1 font-display text-xl">{p.title}</h2>
          <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-text/90">
            {p.paragraphs.map((para, i) => {
              const m = p.lettered ? para.match(/^([A-Z]) ([\s\S]*)$/) : null;
              return (
                <p key={i}>
                  {m && <span className="mr-2 font-semibold text-[var(--gold)]">{m[1]}</span>}
                  {m ? m[2] : para}
                </p>
              );
            })}
          </div>
        </article>
        <div>
          <QuestionGroups groups={p.groups} answers={answers} onAnswer={(n, v) => setAnswers((a) => ({ ...a, [n]: v }))} review={step === "done" ? p.answers : undefined} />
          {passage + 1 < test.passages.length && (
            <button
              type="button"
              className={`${realmSecondary} mt-4 w-full`}
              onClick={() => {
                setPassage(passage + 1);
                window.scrollTo({ top: 0 });
              }}
            >
              Next passage
            </button>
          )}
          {step === "done" && (
            <Link href="/baseline/" className={`${realmSecondary} mt-4 w-full`}>
              {T.again}
            </Link>
          )}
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

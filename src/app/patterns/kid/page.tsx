"use client";

import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Ear, RotateCcw, Star } from "lucide-react";
import { fmt } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { MouthPair } from "@/components/patterns/Mouth";
import { narrate, stopNarration } from "@/components/patterns/narrate";
import { usePatternText } from "@/components/patterns/text";
import { BASE_PATH } from "@/lib/basePath";
import { addPatternCards, loadPatternProgress, planKidSession, recordPatternGuess, type KidSession } from "@/lib/patterns";
import { patternById, patternCardId, type Pattern, type PatternExample } from "@/data/patterns";

/**
 * Pattern Workshop level 1, the picture level (Kai, 2026-12-14: pictures, a voice that teaches, something a
 * primary-school child understands; P1, P15). Every step is read aloud as it opens:
 *  1. a story: long ago these words were one family; the English branch changed a sound;
 *  2. the mouth: the two sounds are made in the same place, only the air or the voice differs, and the
 *     child tries it with a hand in front of the mouth (the reason behind the rule, felt, not memorised);
 *  3. picture cards: the word you know, the new word, a picture of the new word;
 *  4. the new word with its picture, and three known words: which one is its family? (P7; one right answer,
 *     the other two belong to other rules). A wrong answer replays the mouth and the explanation (P13);
 *  5. real family or look-alike? (where the rule stops);
 *  6. the new words become cards (P8).
 * Questions and options are English; the narrator's teaching is Chinese (Kai's rule: no Chinese in quizzes).
 */
export default function PatternKidPage() {
  return (
    <Suspense>
      <KidPlay />
    </Suspense>
  );
}

type Step = { kind: "story" } | { kind: "mouth" } | { kind: "card"; i: number } | { kind: "quiz"; i: number } | { kind: "family"; i: number } | { kind: "finish" };

/** The new word's picture; until the picture exists, the word itself on a card. */
function Picture({ e, className = "" }: { e: PatternExample; className?: string }) {
  const [missing, setMissing] = useState(false);
  if (missing || !e.kid)
    return (
      <div className={`flex aspect-square items-center justify-center rounded-3xl bg-white/5 font-display text-4xl ${className}`} lang="en">
        {e.to}
      </div>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`${BASE_PATH}/art/${e.kid.pic}.webp`} alt={e.gloss} onError={() => setMissing(true)} className={`aspect-square w-full rounded-3xl object-cover ${className}`} />;
}

function KidPlay() {
  const params = useSearchParams();
  const pattern = patternById(params.get("id") ?? "");
  const P = usePatternText();
  const [plan, setPlan] = useState<KidSession | null>(null);
  useEffect(() => {
    if (pattern?.kid && !plan) setPlan(planKidSession(pattern, loadPatternProgress()));
  }, [pattern, plan]);
  useEffect(() => () => stopNarration(), []);
  if (!pattern?.kid)
    return (
      <RealmFrame backdrop={false}>
        <Link href="/patterns/" className={realmSecondary}>
          {P.back}
        </Link>
      </RealmFrame>
    );
  if (!plan) return null;
  return <Session pattern={pattern} plan={plan} />;
}

function Session({ pattern, plan }: { pattern: Pattern; plan: KidSession }) {
  const P = usePatternText();
  const { today } = useAppData();
  const kid = pattern.kid!;
  const [step, setStep] = useState<Step>({ kind: "story" });
  const [started, setStarted] = useState(false);
  const [talking, setTalking] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [saved, setSaved] = useState<string[] | null>(null);
  const [beat, setBeat] = useState<0 | 1>(0);
  const lastLines = useRef<string[]>([]);

  // The two mouths take turns lighting up while the mouth step is on screen.
  useEffect(() => {
    if (step.kind !== "mouth" && !(step.kind === "quiz" && picked)) return;
    const t = setInterval(() => setBeat((b) => (b ? 0 : 1)), 1100);
    return () => clearInterval(t);
  }, [step.kind, picked]);

  useEffect(() => {
    if (step.kind !== "finish" || saved) return;
    void addPatternCards(pattern, plan.pairs, today).then(setSaved);
  }, [step.kind, saved, pattern, plan.pairs, today]);

  /** Reads lines aloud (always from a tap, so phones allow the sound). */
  const say = (lines: string[]) => {
    lastLines.current = lines;
    setTalking(true);
    void narrate(lines).then((done) => done && setTalking(false));
  };

  const linesFor = (s: Step): string[] => {
    if (s.kind === "story") return [kid.story];
    if (s.kind === "mouth") return [kid.mouthSay];
    if (s.kind === "card") {
      const e = plan.pairs[s.i]!;
      return [`${e.from}。${e.to}。`, e.kid!.say];
    }
    if (s.kind === "quiz") return [`${plan.pairs[s.i]!.to}. Which word is in its family?`];
    if (s.kind === "family") {
      const q = plan.family[s.i]!;
      return [`${q.a}, ${q.b}. Real family, or just look-alikes?`];
    }
    return ["做得好！這些新字都變成卡片了，之後會再複習。"];
  };

  const go = (s: Step) => {
    setPicked(null);
    setStep(s);
    window.scrollTo({ top: 0 });
    say(linesFor(s));
  };

  const next = () => {
    const n = plan.pairs.length;
    if (step.kind === "story") go({ kind: "mouth" });
    else if (step.kind === "mouth") go({ kind: "card", i: 0 });
    else if (step.kind === "card") go(step.i + 1 < n ? { kind: "card", i: step.i + 1 } : { kind: "quiz", i: 0 });
    else if (step.kind === "quiz") go(step.i + 1 < n ? { kind: "quiz", i: step.i + 1 } : { kind: "family", i: 0 });
    else if (step.kind === "family") go(step.i + 1 < plan.family.length ? { kind: "family", i: step.i + 1 } : { kind: "finish" });
  };

  const answerQuiz = (e: PatternExample, word: string) => {
    if (picked) return;
    setPicked(word);
    const ok = word === e.from.toLowerCase();
    if (ok) setRight((r) => r + 1);
    recordPatternGuess(loadPatternProgress(), patternCardId(pattern, e), ok);
    say(ok ? ["答對了！", e.kid!.say] : [`再想想看。它的親戚是 ${e.from}。`, kid.mouthSay.split("。")[0] + "。", e.kid!.say]);
  };

  const answerFamily = (i: number, a: "family" | "lookalike") => {
    if (picked) return;
    const q = plan.family[i]!;
    setPicked(a);
    const ok = a === q.answer;
    if (ok) setRight((r) => r + 1);
    recordPatternGuess(loadPatternProgress(), q.id, ok);
    say([ok ? "答對了！" : "其實不是喔。", q.answer === "family" ? `${q.a} 和 ${q.b} 是真的一家人。` : `${q.a} 和 ${q.b} 只是長得像。`, q.truth]);
  };

  const total = plan.pairs.length * 2 + plan.family.length + 2;
  const done =
    step.kind === "story" ? 0 : step.kind === "mouth" ? 1 : step.kind === "card" ? 2 + step.i : step.kind === "quiz" ? 2 + plan.pairs.length + step.i : step.kind === "family" ? 2 + plan.pairs.length * 2 + step.i : total;

  const Replay = (
    <button type="button" onClick={() => say(lastLines.current)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm hover:bg-white/15">
      {talking ? <Ear className="size-4 animate-pulse" aria-hidden /> : <RotateCcw className="size-4" aria-hidden />} {P.kidReplay}
    </button>
  );
  const NextBtn = (
    <button type="button" className={`${realmPrimary} min-w-32 text-lg`} onClick={next}>
      {P.next}
    </button>
  );
  const optionClass = (o: string, answer: string) =>
    `min-h-16 w-full rounded-2xl border-2 px-4 py-3 text-center font-display text-2xl transition-transform duration-100 active:scale-[0.98] enabled:hover:border-[var(--primary)]/70 ${
      !picked ? "border-white/20 bg-white/5" : o === answer ? "border-[var(--success)] bg-[var(--success)]/15" : o === picked ? "border-[var(--error)] bg-[var(--error)]/10" : "border-white/10 opacity-50"
    }`;

  return (
    <RealmFrame backdrop={false}>
      <div className="flex items-center justify-between gap-3">
        <Link href="/patterns/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
          ← {P.back}
        </Link>
        <div className="flex gap-1" aria-label={`${done} / ${total}`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`size-2 rounded-full ${i < done ? "bg-[var(--primary)]" : "bg-white/15"}`} />
          ))}
        </div>
      </div>

      <section className="mx-auto mt-2 max-w-2xl space-y-5 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 text-center sm:p-7">
        {step.kind === "story" && (
          <>
            <p className="font-display text-2xl" lang="en">
              {pattern.title}
            </p>
            <Picture e={plan.pairs[0]!} className="mx-auto max-w-xs" />
            {!started ? (
              <button
                type="button"
                className={`${realmPrimary} text-lg`}
                onClick={() => {
                  setStarted(true);
                  say(linesFor(step));
                }}
              >
                ▶ {P.kidStart}
              </button>
            ) : (
              <>
                <p className="text-left text-base leading-relaxed">{kid.story}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  {Replay}
                  {NextBtn}
                </div>
              </>
            )}
          </>
        )}

        {step.kind === "mouth" && (
          <>
            <p className="text-sm uppercase tracking-widest text-muted">{P.kidMouthTitle}</p>
            <MouthPair a={kid.mouth[0]} b={kid.mouth[1]} active={beat} />
            <p className="text-left text-base leading-relaxed">{kid.mouthSay}</p>
            <p className="rounded-2xl bg-[var(--primary)]/10 px-4 py-3 text-sm">{P.kidTry}</p>
            <div className="flex flex-wrap justify-center gap-3">
              {Replay}
              {NextBtn}
            </div>
          </>
        )}

        {step.kind === "card" &&
          (() => {
            const e = plan.pairs[step.i]!;
            return (
              <>
                <p className="text-sm uppercase tracking-widest text-muted">
                  {P.kidCards} · {step.i + 1} / {plan.pairs.length}
                </p>
                <Picture e={e} className="mx-auto max-w-sm" />
                <p className="font-display text-4xl" lang="en">
                  {e.from} <span className="text-[var(--primary)]">→</span> <span className="text-[var(--primary)]">{e.to}</span>
                </p>
                <p className="text-base">{e.kid!.say}</p>
                <div className="flex flex-wrap justify-center gap-3">
                  {Replay}
                  {NextBtn}
                </div>
              </>
            );
          })()}

        {step.kind === "quiz" &&
          (() => {
            const e = plan.pairs[step.i]!;
            const answer = e.from.toLowerCase();
            return (
              <>
                <p className="text-sm uppercase tracking-widest text-muted">
                  {P.kidQuiz} · {step.i + 1} / {plan.pairs.length}
                </p>
                <Picture e={e} className="mx-auto max-w-[16rem]" />
                <p className="font-display text-4xl text-[var(--primary)]" lang="en">
                  {e.to}
                </p>
                <p className="text-lg" lang="en">
                  Which word is in its family?
                </p>
                <ul className="grid gap-3 sm:grid-cols-3" lang="en">
                  {plan.options[step.i]!.map((o) => (
                    <li key={o}>
                      <button type="button" disabled={!!picked} onClick={() => answerQuiz(e, o)} className={optionClass(o, answer)}>
                        {o}
                      </button>
                    </li>
                  ))}
                </ul>
                {picked && (
                  <div className="space-y-4" aria-live="polite">
                    <p className={`font-display text-2xl ${picked === answer ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>{picked === answer ? P.kidRight : P.kidWrong}</p>
                    {picked !== answer && <MouthPair a={kid.mouth[0]} b={kid.mouth[1]} active={beat} />}
                    <p className="text-base">{e.kid!.say}</p>
                    <div className="flex flex-wrap justify-center gap-3">
                      {Replay}
                      {NextBtn}
                    </div>
                  </div>
                )}
              </>
            );
          })()}

        {step.kind === "family" &&
          (() => {
            const q = plan.family[step.i]!;
            return (
              <>
                <p className="text-sm uppercase tracking-widest text-muted">{P.kidFamilyTitle}</p>
                <p className="font-display text-5xl" lang="en">
                  {q.a} <span className="text-muted">&amp;</span> {q.b}
                </p>
                <p className="text-lg" lang="en">
                  Real family, or just look-alikes?
                </p>
                <div className="grid gap-3 sm:grid-cols-2" lang="en">
                  <button type="button" disabled={!!picked} onClick={() => answerFamily(step.i, "family")} className={optionClass("family", q.answer)}>
                    👨‍👩‍👧 Real family
                  </button>
                  <button type="button" disabled={!!picked} onClick={() => answerFamily(step.i, "lookalike")} className={optionClass("lookalike", q.answer)}>
                    🎭 Just look-alikes
                  </button>
                </div>
                {picked && (
                  <div className="space-y-4" aria-live="polite">
                    <p className={`font-display text-2xl ${picked === q.answer ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>{picked === q.answer ? P.kidRight : P.kidNotReally}</p>
                    <p className="text-base">{q.truth}</p>
                    <div className="flex flex-wrap justify-center gap-3">
                      {Replay}
                      {NextBtn}
                    </div>
                  </div>
                )}
              </>
            );
          })()}

        {step.kind === "finish" && (
          <>
            <h1 className="font-display text-3xl">{P.kidFinish}</h1>
            <p className="flex justify-center gap-1" aria-label={fmt(P.finishScore, { c: right, n: plan.pairs.length + plan.family.length })}>
              {Array.from({ length: plan.pairs.length + plan.family.length }, (_, i) => (
                <Star key={i} className={`size-8 ${i < right ? "fill-[var(--primary)] text-[var(--primary)]" : "text-white/20"}`} aria-hidden />
              ))}
            </p>
            <div className="grid grid-cols-3 gap-3">
              {plan.pairs.map((e) => (
                <div key={e.to} className="space-y-1">
                  <Picture e={e} />
                  <p className="text-sm" lang="en">
                    {e.from} → <strong>{e.to}</strong>
                  </p>
                </div>
              ))}
            </div>
            <p className="text-sm text-muted">{P.kidFinishBody}</p>
            <div className="flex flex-wrap justify-center gap-3">
              {saved && saved.length > 0 && (
                <Link href={`/train/?ids=${saved.join(",")}`} className={realmPrimary}>
                  {P.trainNow}
                </Link>
              )}
              <Link href="/patterns/" className={realmSecondary}>
                {P.back}
              </Link>
            </div>
          </>
        )}
      </section>
    </RealmFrame>
  );
}

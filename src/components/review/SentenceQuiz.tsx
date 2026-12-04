"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import type { LearningUnit } from "@/types";
import { getDB } from "@/lib/db";
import { recordSentenceQuiz, sentenceQuizCount } from "@/lib/db/bookSentences";
import { orderIsRight, sentenceQuiz, type JudgeQuiz, type OrderQuiz, type SentenceQuiz as Quiz } from "@/lib/english/sentenceQuiz";
import { scoreRecall } from "@/lib/evidence/recall";
import { SayButton } from "@/components/game/SayButton";
import { RecallFeedback } from "@/components/learning/RecallFeedback";
import { Button, textareaClass } from "@/components/ui";

/** Inside the question: English only (quiz rule). */
const Q = {
  choose: "Choose the word that makes the sentence make sense.",
  judge: "Does this sentence make sense?",
  yes: "Makes sense",
  no: "Doesn't make sense",
  findWrong: "Tap the word that doesn't fit.",
  fix: "Which word belongs there?",
  order: "Put the sentence back in order.",
  check: "Check",
  reset: "Start again",
  correct: "Correct",
  wrong: "Not quite",
  wasReal: "It was the real sentence: it makes sense.",
  sentence: "The sentence",
  write: "Write it out (optional)",
  compare: "Compare",
  next: "Next",
  report: "Something's wrong with this question? Skip it",
  listen: "Listen",
} as const;

const chip = "min-h-11 rounded-xl border px-3 py-2 text-base transition-colors disabled:cursor-default";

/**
 * An English book sentence tested for understanding, not memory: pick the word that makes sense, judge
 * whether a sentence makes sense (and fix it), or put it in order. The answer is saved as soon as it is
 * given and schedules the sentence; a question that looks wrong can be skipped without saving anything.
 */
export function SentenceQuiz({ unit, today, ladder, onNext }: { unit: LearningUnit; today: string; ladder: number[]; onNext: () => void }) {
  const [setup, setSetup] = useState<{ n: number; others: string[] } | null>(null);
  useEffect(() => {
    let live = true;
    void Promise.all([sentenceQuizCount(unit.id), getDB().learningUnits.where("materialId").equals(unit.materialId).toArray()]).then(([n, units]) => {
      if (live) setSetup({ n, others: units.filter((u) => u.id !== unit.id && u.content).map((u) => u.content!) });
    });
    return () => {
      live = false;
    };
  }, [unit.id, unit.materialId]);
  const sentence = unit.content ?? "";
  const quiz = useMemo(() => (setup ? sentenceQuiz(sentence, setup.others, setup.n, `${unit.id}:${setup.n}`) : null), [setup, sentence, unit.id]);
  const [result, setResult] = useState<boolean | null>(null);

  async function finish(ok: boolean, answer: string) {
    if (!quiz || result !== null) return;
    setResult(ok);
    await recordSentenceQuiz(unit, quiz.kind, ok, answer, today, ladder);
  }

  if (!setup) return <p className="text-sm text-muted">…</p>;
  if (!quiz) return null;

  return (
    <div lang="en">
      {quiz.kind === "choose" && <Choose quiz={quiz} result={result} onAnswer={(w) => void finish(w === quiz.answer, w)} />}
      {quiz.kind === "judge" && <Judge quiz={quiz} result={result} onAnswer={(ok, a) => void finish(ok, a)} />}
      {quiz.kind === "order" && <Order quiz={quiz} result={result} onAnswer={(ok, a) => void finish(ok, a)} />}

      {result === null ? (
        <button type="button" onClick={onNext} className="mt-5 min-h-11 text-xs text-muted underline decoration-white/20 underline-offset-4 hover:text-text">
          {Q.report}
        </button>
      ) : (
        <Done sentence={sentence} ok={result} note={quiz.kind === "judge" && quiz.makesSense && !result ? Q.wasReal : undefined} onNext={onNext} />
      )}
    </div>
  );
}

function Verdict({ ok, note }: { ok: boolean; note?: string }) {
  return (
    <p role="status" className={`flex items-center gap-1.5 text-sm font-medium ${ok ? "text-success" : "text-error"}`}>
      {ok ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
      {ok ? Q.correct : Q.wrong}
      {note && <span className="font-normal text-text/80"> {note}</span>}
    </p>
  );
}

function Done({ sentence, ok, note, onNext }: { sentence: string; ok: boolean; note?: string; onNext: () => void }) {
  const [text, setText] = useState("");
  const [compared, setCompared] = useState(false);
  const score = compared && text.trim() ? scoreRecall(text, sentence) : null;
  return (
    <div className="mt-4">
      <Verdict ok={ok} note={note} />
      <div className="mt-3 rounded-xl border border-success/30 bg-success/5 px-3 py-2">
        <p className="text-xs text-muted">{Q.sentence}</p>
        <p className="flex items-start gap-2 text-lg font-medium">
          <span className="min-w-0 flex-1">{sentence}</span>
          <SayButton text={sentence} label={Q.listen} />
        </p>
      </div>
      <details className="mt-3">
        <summary className="min-h-11 cursor-pointer py-2 text-sm text-text/80">{Q.write}</summary>
        <textarea aria-label={Q.write} className={`${textareaClass} mt-1 min-h-16`} value={text} onChange={(e) => { setText(e.target.value); setCompared(false); }} spellCheck={false} autoComplete="off" />
        <Button size="sm" variant="secondary" className="mt-2" disabled={!text.trim()} onClick={() => setCompared(true)}>
          {Q.compare}
        </Button>
        {score && <RecallFeedback score={score} />}
      </details>
      <Button variant="primary" className="mt-5 w-full" onClick={onNext} autoFocus>
        {Q.next}
      </Button>
    </div>
  );
}

function Choose({ quiz, result, onAnswer }: { quiz: Extract<Quiz, { kind: "choose" }>; result: boolean | null; onAnswer: (w: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <div>
      <p className="text-sm text-muted">{Q.choose}</p>
      <p className="mt-2 flex items-start gap-2 text-xl leading-relaxed font-medium">
        <span className="min-w-0 flex-1 break-words">
          {quiz.before}
          <span className="mx-1 inline-block min-w-16 border-b-2 border-[var(--primary)] text-center text-[var(--primary)]">{result !== null ? quiz.answer : " "}</span>
          {quiz.after}
        </span>
        {/* The gap is read as a pause. */}
        <SayButton text={`${quiz.before}______${quiz.after}`} label={Q.listen} />
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {quiz.options.map((o) => {
          const tone = result === null ? "border-border hover:border-[var(--primary)]/60" : o === quiz.answer ? "border-success bg-success/10" : o === picked ? "border-error bg-error/10" : "border-border opacity-60";
          return (
            <button key={o} type="button" disabled={result !== null} onClick={() => { setPicked(o); onAnswer(o); }} className={`${chip} ${tone}`}>
              {o}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Judge({ quiz, result, onAnswer }: { quiz: JudgeQuiz; result: boolean | null; onAnswer: (ok: boolean, answer: string) => void }) {
  const [stage, setStage] = useState<"ask" | "find" | "fix">("ask");
  const [tapped, setTapped] = useState<number | null>(null);
  const [fixed, setFixed] = useState<string | null>(null);
  const shown = quiz.parts.join("");
  const say = (yes: boolean) => {
    if (yes || quiz.makesSense) onAnswer(yes === quiz.makesSense, yes ? Q.yes : Q.no);
    else setStage("find");
  };
  const tap = (i: number) => {
    if (stage !== "find" || result !== null) return;
    setTapped(i);
    if (i === quiz.wrongPart) setStage("fix");
    else onAnswer(false, `${Q.no}: ${quiz.parts[i]}`);
  };
  return (
    <div>
      <p className="text-sm text-muted">{stage === "find" ? Q.findWrong : stage === "fix" ? Q.fix : Q.judge}</p>
      <p className="mt-2 flex items-start gap-2 text-xl leading-relaxed font-medium">
        <span className="min-w-0 flex-1 break-words">
          {quiz.parts.map((p, i) =>
            i % 2 === 0 ? (
              <span key={i}>{p}</span>
            ) : stage === "ask" ? (
              <span key={i}>{p}</span>
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => tap(i)}
                disabled={stage !== "find" || result !== null}
                className={`rounded-md px-0.5 underline decoration-white/25 decoration-dotted underline-offset-4 ${
                  i === quiz.wrongPart && (stage === "fix" || result !== null) ? "bg-error/15 text-error line-through" : i === tapped ? "bg-error/15" : stage === "find" ? "hover:bg-white/10" : ""
                }`}
              >
                {i === quiz.wrongPart && fixed && result !== null ? <span className="text-success no-underline">{quiz.answer}</span> : p}
              </button>
            ),
          )}
        </span>
        {stage === "ask" && <SayButton text={shown} label={Q.listen} />}
      </p>
      {stage === "ask" && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" disabled={result !== null} onClick={() => say(true)} className={`${chip} border-border hover:border-success/60`}>
            {Q.yes}
          </button>
          <button type="button" disabled={result !== null} onClick={() => say(false)} className={`${chip} border-border hover:border-error/60`}>
            {Q.no}
          </button>
        </div>
      )}
      {stage === "fix" && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {quiz.fixOptions.map((o) => {
            const tone = result === null ? "border-border hover:border-[var(--primary)]/60" : o === quiz.answer ? "border-success bg-success/10" : o === fixed ? "border-error bg-error/10" : "border-border opacity-60";
            return (
              <button key={o} type="button" disabled={result !== null} onClick={() => { setFixed(o); onAnswer(o === quiz.answer, `${Q.no}: ${quiz.parts[quiz.wrongPart!]} → ${o}`); }} className={`${chip} ${tone}`}>
                {o}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Order({ quiz, result, onAnswer }: { quiz: OrderQuiz; result: boolean | null; onAnswer: (ok: boolean, answer: string) => void }) {
  const [placed, setPlaced] = useState<number[]>([]);
  const done = result !== null;
  return (
    <div>
      <p className="text-sm text-muted">{Q.order}</p>
      <div aria-live="polite" className={`mt-3 flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed px-2 py-2 ${!done ? "border-white/20" : result ? "border-success" : "border-error"}`}>
        {placed.map((i, k) => (
          <button key={k} type="button" disabled={done} onClick={() => setPlaced((p) => p.filter((_, j) => j !== k))} className={`${chip} border-transparent bg-white/10`}>
            {quiz.shuffled[i]}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {quiz.shuffled.map((c, i) =>
          placed.includes(i) ? null : (
            <button key={i} type="button" disabled={done} onClick={() => setPlaced((p) => [...p, i])} className={`${chip} border-border hover:border-white/40`}>
              {c}
            </button>
          ),
        )}
      </div>
      {!done && (
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" disabled={!placed.length} onClick={() => setPlaced([])}>
            {Q.reset}
          </Button>
          <Button
            variant="primary"
            className="flex-1"
            disabled={placed.length !== quiz.shuffled.length}
            onClick={() => {
              const answer = placed.map((i) => quiz.shuffled[i]);
              onAnswer(orderIsRight(quiz, answer), answer.join(" "));
            }}
          >
            {Q.check}
          </Button>
        </div>
      )}
    </div>
  );
}

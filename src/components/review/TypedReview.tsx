"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Eye, Volume2 } from "lucide-react";
import type { ReviewGrade } from "@/types";
import type { ReviewItem } from "@/lib/review/queue";
import { Button, textareaClass, inputClass } from "@/components/ui";
import { LangSay } from "@/components/game/SayButton";
import { speak } from "@/lib/speech/speak";
import { CatVerdict } from "@/components/learning/CatVerdict";
import { RecallFeedback } from "@/components/learning/RecallFeedback";
import { RetypeDrill } from "@/components/learning/RetypeDrill";
import { PassageCloze } from "@/components/learning/PassageCloze";
import { scoreRecall, type RecallScore } from "@/lib/evidence/recall";
import { checkAnswer, type AnswerVerdict } from "@/lib/cards/answer";
import { gradePassage, passageResults } from "@/lib/cards/training";
import { chunkPassage } from "@/lib/review/chunkTest";
import { acceptedForms, checkJa } from "@/lib/japanese/vocab";
import { gradeFromAnswer, gradeFromRecall } from "@/lib/review/autoGrade";

/** Inside a question: English only (quiz rule). */
const T = {
  unit: "Write the sentence in {lang}.",
  mistake: "This sentence has a mistake. Type the correct sentence.",
  chunk: "Type the missing expression in each sentence.",
  dictation: "Listen, then type what you hear.",
  play: "Play",
  answer: "Your answer",
  check: "Check",
  giveUp: "Show answer",
  also: "also right: {w}",
  good: "Correct",
  hard: "Almost. Look at the differences below; this card comes back sooner.",
  again: "Not yet. The answer is below; this card comes back today.",
  revealed: "The answer is below; this card comes back today.",
  next: "Next",
  answerIs: "Answer",
} as const;

const isJa = (code?: string) => code === "ja";

type Result = { grade: ReviewGrade; gaveUp: boolean; score?: RecallScore; passage?: { picks: string[]; verdicts: AnswerVerdict[] } };

/**
 * A review card that used to be a flashcard with a self-rating (chunks, course sentences, mistakes, a word
 * with nothing to test from): now the learner types, and the answer sets the grade (lib/review/autoGrade).
 * A sentence is compared word by word (scoreRecall); a chunk is typed into its own examples, or from
 * dictation when it has none (Kai, 2026-12-10, option A).
 */
export function TypedReview({
  item,
  langCode,
  langName,
  busy,
  onGrade,
  onNext,
  extra,
}: {
  item: ReviewItem;
  langCode?: string;
  langName: string;
  busy: boolean;
  /** Saves the grade (and the typed answer); resolves once saved. */
  onGrade: (grade: ReviewGrade, answer: string, gaveUp: boolean) => Promise<void>;
  onNext: () => void;
  /** Shown under the result, e.g. "add to the mistake bank" for a course sentence. */
  extra?: (answer: string) => React.ReactNode;
}) {
  const ja = isJa(langCode);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (result) nextBtn.current?.focus();
  }, [result]);

  /** What is asked, and the reference answer. */
  const spec = useMemo(() => {
    switch (item.kind) {
      case "unit":
        return { mode: "sentence" as const, prompt: item.item.prompt, reference: item.item.content ?? "" };
      case "mistake":
        return { mode: "sentence" as const, prompt: item.item.original, reference: item.item.correction };
      case "chunk": {
        const passage = chunkPassage(item.item.id, item.item.expression, item.item.examples, ja);
        return passage ? { mode: "passage" as const, passage, reference: item.item.expression } : { mode: "dictation" as const, reference: item.item.expression, reading: undefined as string | undefined };
      }
      case "vocabulary":
        return { mode: "dictation" as const, reference: item.item.word, reading: item.item.pronunciation };
    }
  }, [item, ja]);

  const instruction = item.kind === "unit" ? T.unit.replace("{lang}", langName) : item.kind === "mistake" ? T.mistake : spec.mode === "passage" ? T.chunk : T.dictation;

  const finish = async (r: Result, typed: string) => {
    setResult(r);
    await onGrade(r.grade, typed, r.gaveUp);
  };

  const checkSentence = (gaveUp: boolean) => {
    if (busy || result || (!gaveUp && !answer.trim())) return;
    let score = gaveUp ? undefined : scoreRecall(answer, spec.reference);
    // A mistake left as it was (or closer to the wrong sentence than to the fix) is not "almost".
    if (score && item.kind === "mistake" && score.verdict === "almost" && scoreRecall(answer, item.item.original).score >= score.score) score = { ...score, verdict: "incorrect" };
    void finish({ grade: gradeFromRecall(score?.verdict, gaveUp), gaveUp, score }, answer);
  };
  const checkDictation = (gaveUp: boolean) => {
    if (busy || result || (!gaveUp && !answer.trim())) return;
    const reading = spec.mode === "dictation" ? spec.reading : undefined;
    const v: AnswerVerdict = gaveUp ? "wrong" : ja ? (checkJa(answer, acceptedForms(spec.reference, reading ?? spec.reference)) ? "correct" : "wrong") : checkAnswer(answer, [spec.reference]);
    void finish({ grade: gradeFromAnswer(v, gaveUp), gaveUp }, answer);
  };

  const missed = result && result.grade !== "good";

  return (
    <div lang="en">
      <p className="text-sm text-muted">{instruction}</p>

      {spec.mode === "sentence" && (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            checkSentence(false);
          }}
        >
          <p className="flex items-start gap-2 text-xl leading-relaxed font-medium break-words" lang={item.kind === "mistake" ? langCode : undefined}>
            <span className="min-w-0 flex-1">{spec.prompt}</span>
          </p>
          <label htmlFor="typed-review" className="sr-only">
            {T.answer}
          </label>
          <textarea
            id="typed-review"
            lang={langCode}
            className={`${textareaClass} mt-3`}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                checkSentence(false);
              }
            }}
            readOnly={!!result}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            data-fx-answer=""
          />
          {!result && <Buttons busy={busy} empty={!answer.trim()} onGiveUp={() => checkSentence(true)} />}
        </form>
      )}

      {spec.mode === "dictation" && (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            checkDictation(false);
          }}
        >
          <Button type="button" variant="secondary" onClick={() => void speak({ text: spec.reference, lang: ja ? "ja" : "en" })}>
            <Volume2 className="size-4" aria-hidden />
            {T.play}
          </Button>
          <label htmlFor="typed-review" className="mt-3 mb-1.5 block text-sm font-medium">
            {T.answer}
          </label>
          <input
            id="typed-review"
            lang={langCode}
            className={inputClass}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            readOnly={!!result}
            autoFocus
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            data-fx-answer=""
          />
          {!result && <Buttons busy={busy} empty={!answer.trim()} onGiveUp={() => checkDictation(true)} />}
        </form>
      )}

      {spec.mode === "passage" && (
        <PassageCloze
          passage={spec.passage}
          lang={ja ? "ja" : "en"}
          result={result?.passage ?? null}
          onCheck={(picks, gaveUp) => {
            if (busy || result) return;
            const verdicts = gradePassage(spec.passage, picks, false, gaveUp);
            const v = passageResults(spec.passage, verdicts)[0]?.verdict;
            void finish({ grade: gradeFromAnswer(v, gaveUp), gaveUp: !!gaveUp, passage: { picks, verdicts } }, picks.join(" | "));
          }}
          labels={{ check: T.check, reveal: T.giveUp, answer: T.answer, also: T.also }}
        />
      )}

      {result && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <CatVerdict tone={result.gaveUp ? "revealed" : result.grade === "good" ? "correct" : result.grade === "hard" ? "assisted" : "wrong"}>
            {result.gaveUp ? T.revealed : T[result.grade as "good" | "hard" | "again"]}
          </CatVerdict>
          {result.score && <RecallFeedback score={result.score} />}
          <div className="rounded-xl border border-success/30 bg-success/5 px-3 py-2">
            <p className="text-xs text-muted">{T.answerIs}</p>
            <p className="flex items-start gap-2 text-lg font-medium" lang={langCode}>
              <span className="min-w-0 flex-1 break-words">{spec.reference}</span>
              <LangSay text={spec.reference} lang={langCode} />
            </p>
            {item.kind === "mistake" && item.item.explanation && <p className="mt-1 text-sm text-text/85">{item.item.explanation}</p>}
            {item.kind === "unit" && item.item.pattern && <p className="mt-1 text-sm text-text/85" lang={langCode}>{item.item.pattern}</p>}
            {item.kind === "chunk" && item.item.usageNotes && <p className="mt-1 text-sm text-text/85">{item.item.usageNotes}</p>}
          </div>
          {extra?.(answer)}
          {/* Missed: write it right once, straight away (practice only, not recorded). */}
          {missed && <RetypeDrill key={item.card.id} target={spec.reference} lang={langCode} />}
          <Button ref={nextBtn} type="button" variant="primary" className="w-full" disabled={busy} onClick={onNext}>
            {T.next}
          </Button>
        </div>
      )}
    </div>
  );
}

function Buttons({ busy, empty, onGiveUp }: { busy: boolean; empty: boolean; onGiveUp: () => void }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      <Button type="button" variant="secondary" disabled={busy} onClick={onGiveUp}>
        <Eye className="size-4" aria-hidden />
        {T.giveUp}
      </Button>
      <Button type="submit" variant="primary" disabled={busy || empty}>
        <Check className="size-4" aria-hidden />
        {T.check}
      </Button>
    </div>
  );
}

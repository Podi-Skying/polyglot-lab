"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Select } from "@/components/ui";
import { LangSay } from "@/components/game/SayButton";
import { realmGhost, realmPrimary } from "@/components/game/ui";
import type { AnswerVerdict } from "@/lib/cards/answer";
import type { TrainingQuestion } from "@/lib/cards/training";

/**
 * A passage with gaps, shared by training and the daily review: a text box per gap (Summary Completion,
 * typed like IELTS) or a select filled from a word box (Passage Cloze). At Level 1–2 a card's definition
 * is listed under the passage, numbered like its gap. `result` is the checked answers, once there are some.
 */
export function PassageCloze({
  passage,
  bank,
  result,
  onCheck,
  labels,
  lang = "en",
}: {
  passage: NonNullable<TrainingQuestion["passage"]>;
  bank?: string[];
  result: { picks: string[]; verdicts: AnswerVerdict[] } | null;
  onCheck: (picks: string[], revealed?: boolean) => void;
  labels: { check: string; reveal: string; answer: string; also: string };
  /** The passage's language: English, or Japanese (the Word Workshop). */
  lang?: "en" | "ja";
}) {
  const [chosen, setChosen] = useState<string[]>(() => passage.gaps.map(() => ""));
  const done = !!result;
  const shown = result ? result.picks : chosen;
  const typed = !bank;
  const hints = passage.gaps.map((g, i) => (g.hint ? { i, hint: g.hint } : null)).filter((x): x is { i: number; hint: string } => !!x);
  const multi = passage.gaps.length > 1;
  const filled = passage.segments.map((part) => (typeof part === "number" ? passage.gaps[part].answer : part)).join("");
  const set = (i: number, v: string) => setChosen((c) => c.map((x, j) => (j === i ? v : x)));
  return (
    <form
      className="mt-4"
      lang={lang}
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && chosen.every((c) => c.trim())) onCheck(chosen);
      }}
    >
      {bank && (
        <p className="flex flex-wrap gap-2 rounded-xl border border-dashed border-white/15 p-3 text-sm" aria-label="Word box">
          {bank.map((w) => (
            <span key={w} className="rounded-lg bg-white/5 px-2 py-1">
              {w}
            </span>
          ))}
        </p>
      )}
      <p className="mt-4 text-lg leading-loose whitespace-pre-line">
        {passage.segments.map((part, k) => {
          if (typeof part === "string") return <span key={k}>{part}</span>;
          const i = part;
          const gap = passage.gaps[i];
          const verdict = result?.verdicts[i];
          const ok = verdict === "correct" || verdict === "synonym";
          const border = !done ? "border-white/20 focus:border-[var(--primary)] hover:border-[var(--gold)]/50" : ok ? "border-[var(--success)]" : "border-[var(--error)]";
          const label = multi ? `${labels.answer} ${i + 1}` : labels.answer;
          return (
            <span key={k} className="inline-flex flex-wrap items-baseline gap-1">
              {multi && <span className="text-xs text-[var(--gold)]" aria-hidden>{`(${i + 1})`}</span>}
              {typed ? (
                <input
                  aria-label={label}
                  data-fx-answer={done ? "" : undefined}
                  value={shown[i] ?? ""}
                  disabled={done}
                  autoFocus={i === 0}
                  autoComplete="off"
                  autoCapitalize="none"
                  lang={lang}
                  spellCheck={false}
                  onChange={(e) => set(i, e.target.value)}
                  // Wide enough for the answer (a phrase needs more than a word), without giving its length away exactly.
                  style={{ width: `min(100%, ${Math.max(9, Math.ceil((gap.answer.length + 3) / 4) * 4)}ch)` }}
                  className={`mx-0.5 h-10 rounded-lg border bg-black/40 px-2 align-baseline text-base text-text focus:outline-none disabled:opacity-100 ${border}`}
                />
              ) : (
                <Select
                  id={`gap-${i}`}
                  aria-label={label}
                  value={shown[i] ?? ""}
                  disabled={done}
                  onChange={(v: string) => set(i, v)}
                  options={[{ value: "", label: "______" }, ...(bank ?? []).map((w) => ({ value: w, label: w }))]}
                  triggerClassName={`mx-1 inline-flex min-h-11 min-w-24 items-center justify-between gap-1 rounded-lg border bg-black/40 px-2 align-middle text-base disabled:opacity-100 ${border}`}
                />
              )}
              {done && verdict !== "correct" && (
                <span className={`text-sm ${verdict === "synonym" ? "text-[var(--gold)]" : "text-[var(--success)]"}`}>
                  {verdict === "synonym" ? `(${labels.also.replace("{w}", gap.answer)})` : `(${gap.answer})`}
                </span>
              )}
            </span>
          );
        })}
      </p>
      {done && (
        <p className="mt-2 flex items-start gap-1 text-sm text-text/80">
          <span className="flex-1 py-2">{filled}</span>
          <LangSay text={filled.replace(/\n?\d+\. /g, " ")} lang={lang} className="inline-flex" />
        </p>
      )}
      {hints.length > 0 && !done && (
        <ul className="mt-3 space-y-1 rounded-xl bg-white/5 p-3 text-sm text-text/80">
          {hints.map((h) => (
            <li key={h.i}>
              {multi && <span className="mr-1 text-[var(--gold)]">({h.i + 1})</span>}
              {h.hint}
            </li>
          ))}
        </ul>
      )}
      {!done && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={chosen.some((c) => !c.trim())} className={`${realmPrimary} min-w-28 flex-1`}>
            <Check className="size-5" aria-hidden />
            {labels.check}
          </button>
          {typed && (
            <button type="button" onClick={() => onCheck(chosen, true)} className={realmGhost}>
              {labels.reveal}
            </button>
          )}
        </div>
      )}
    </form>
  );
}

"use client";

import type { MockQuestion, QuestionGroup } from "@/data/mockTests/types";
import { isRight, shownAnswer } from "@/lib/mockTest";

/**
 * The question groups of a mock test (data/mockTests), answered in place: gaps are typed, choices and
 * matching are picked. With `review`, every answer shows whether it was right and, if not, the right one.
 * All in English, like the real test.
 */

type Answers = Record<number, string>;

interface Props {
  groups: QuestionGroup[];
  answers: Answers;
  onAnswer: (n: number, value: string) => void;
  /** After marking: the answer key, to show right and wrong. */
  review?: MockQuestion[];
}

const range = (ns: number[]) => (ns.length > 1 ? `Questions ${ns[0]}–${ns[ns.length - 1]}` : `Question ${ns[0]}`);

export function QuestionGroups({ groups, answers, onAnswer, review }: Props) {
  const key = (n: number) => review?.find((q) => q.n === n);
  return (
    <div className="space-y-6" lang="en">
      {groups.map((g, gi) => {
        const ns = g.kind === "gap" ? g.lines.flatMap((l) => [...l.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1]))) : g.items.map((i) => i.n);
        return (
          <section key={gi} className="rounded-2xl border border-white/10 bg-black/20 p-4">
            <h3 className="text-sm font-semibold text-[var(--gold)]">{range(ns)}</h3>
            <p className="mt-1 text-sm text-text/85">{g.instructions}</p>
            {g.kind === "gap" && <Gaps lines={g.lines} title={g.title} answers={answers} onAnswer={onAnswer} keyOf={key} review={!!review} />}
            {g.kind === "choice" && (
              <ol className="mt-3 space-y-4">
                {g.items.map((it) => (
                  <li key={it.n}>
                    <p className="font-medium">
                      <span className="mr-2 tabular-nums text-[var(--gold)]">{it.n}</span>
                      {it.stem}
                    </p>
                    <div className="mt-2 grid gap-1.5" role="radiogroup" aria-label={`Question ${it.n}`}>
                      {it.options.map(([letter, label]) => {
                        const picked = answers[it.n] === letter;
                        const right = review && key(it.n)?.accept[0] === letter.toLowerCase();
                        return (
                          <button
                            key={letter}
                            type="button"
                            role="radio"
                            aria-checked={picked}
                            disabled={!!review}
                            onClick={() => onAnswer(it.n, letter)}
                            className={`flex min-h-11 items-start gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${
                              right ? "border-[var(--success)] bg-[var(--success)]/10" : picked ? (review ? "border-[var(--error)] bg-[var(--error)]/10" : "border-[var(--gold)] bg-[var(--gold)]/10") : "border-white/10 hover:border-white/25"
                            }`}
                          >
                            <span className="w-4 shrink-0 font-semibold">{letter}</span>
                            <span>{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </li>
                ))}
              </ol>
            )}
            {(g.kind === "match" || g.kind === "judge") && (
              <>
                {g.kind === "match" && (
                  <ul className="mt-3 grid gap-1 rounded-xl bg-white/5 p-3 text-sm sm:grid-cols-2">
                    {g.options.map(([l, t]) => (
                      <li key={l}>
                        <span className="mr-2 font-semibold">{l}</span>
                        {t}
                      </li>
                    ))}
                  </ul>
                )}
                <ol className="mt-3 space-y-2.5">
                  {g.items.map((it) => {
                    const letters = g.kind === "match" ? g.options.map((o) => o[0]) : [...g.labels];
                    const k = key(it.n);
                    const ok = review && k ? isRight(k, answers[it.n]) : undefined;
                    return (
                      <li key={it.n} className="grid grid-cols-[1.75rem_1fr] gap-x-1 gap-y-1.5 border-b border-white/5 pb-2.5 last:border-0">
                        <span className="tabular-nums text-[var(--gold)]">{it.n}</span>
                        <span className="text-sm">{it.stem}</span>
                        <div className="col-start-2 flex flex-wrap gap-1" role="radiogroup" aria-label={`Question ${it.n}`}>
                          {letters.map((l) => {
                            const picked = answers[it.n] === l;
                            const right = review && k?.accept[0] === l.toLowerCase();
                            return (
                              <button
                                key={l}
                                type="button"
                                role="radio"
                                aria-checked={picked}
                                disabled={!!review}
                                onClick={() => onAnswer(it.n, l)}
                                className={`min-h-10 min-w-10 rounded-lg border px-2 text-sm font-semibold ${
                                  right ? "border-[var(--success)] bg-[var(--success)]/15" : picked ? (review ? "border-[var(--error)] bg-[var(--error)]/15" : "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]") : "border-white/10 text-text/80 hover:border-white/25"
                                }`}
                              >
                                {l}
                              </button>
                            );
                          })}
                        </div>
                        {ok === false && <span className="sr-only">Wrong. The answer is {k && shownAnswer(k)}.</span>}
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Gaps({ lines, title, answers, onAnswer, keyOf, review }: { lines: string[]; title?: string; answers: Answers; onAnswer: (n: number, v: string) => void; keyOf: (n: number) => MockQuestion | undefined; review: boolean }) {
  return (
    <div className="mt-3 rounded-xl bg-white/5 p-3">
      {title && <p className="mb-2 font-semibold">{title}</p>}
      <div className="space-y-2 text-sm leading-relaxed">
        {lines.map((line, i) => {
          const parts = line.split(/(\{\d+\})/);
          const heading = parts.length === 1 && !line.startsWith("•");
          return (
            <p key={i} className={heading ? "pt-1 font-semibold" : ""}>
              {parts.map((p, j) => {
                const m = p.match(/^\{(\d+)\}$/);
                if (!m) return <span key={j}>{p}</span>;
                const n = Number(m[1]);
                const k = keyOf(n);
                const ok = review && k ? isRight(k, answers[n]) : undefined;
                return (
                  <span key={j} className="mx-1 inline-flex flex-wrap items-center gap-1 align-middle">
                    <label className="sr-only" htmlFor={`q${n}`}>{`Question ${n}`}</label>
                    <span className="tabular-nums text-xs text-[var(--gold)]" aria-hidden>
                      {n}
                    </span>
                    <input
                      id={`q${n}`}
                      value={answers[n] ?? ""}
                      onChange={(e) => onAnswer(n, e.target.value)}
                      readOnly={review}
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className={`h-9 w-36 rounded-lg border bg-black/30 px-2 text-sm outline-none ${
                        ok === true ? "border-[var(--success)]" : ok === false ? "border-[var(--error)]" : "border-white/20 focus:border-[var(--gold)]"
                      }`}
                    />
                    {ok === false && k && <span className="text-xs text-[var(--success)]">→ {shownAnswer(k)}</span>}
                  </span>
                );
              })}
            </p>
          );
        })}
      </div>
    </div>
  );
}

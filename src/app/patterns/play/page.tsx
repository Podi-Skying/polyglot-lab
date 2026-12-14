"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { fmt, useI18n } from "@/i18n";
import { Loading } from "@/components/ui/Loading";
import { RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { SayButton } from "@/components/game/SayButton";
import { usePatternText } from "@/components/patterns/text";
import { getDB } from "@/lib/db";
import { addPatternCards, loadPatternProgress, planPatternSession, recordPatternGuess, type FamilyQuestion, type PatternSession } from "@/lib/patterns";
import { PATTERN_ZH, filledClue, patternById, patternCardId, type Pattern, type PatternExample } from "@/data/patterns";

/**
 * One Pattern Workshop session (P16, with P3's limit of four new words). The rule first; then two worked
 * examples, each a word you know leading to a new one; then new words worked out from the rule in a
 * sentence (P7, P10: one blank, one right answer); then one real pair and one false friend to sort, which
 * teaches where the rule stops. In a pattern's later sessions the rule hides behind a hint (fading). At the
 * end the new words become cards on the Lv.1–7 schedule (P8).
 */
export default function PatternPlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}

/** The sentence with one word in bold. */
function Marked({ text, word }: { text: string; word: string }) {
  const i = text.toLowerCase().indexOf(word.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-semibold text-[var(--primary)]">{text.slice(i, i + word.length)}</strong>
      {text.slice(i + word.length)}
    </>
  );
}

const shuffle = <T,>(xs: T[]) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
};

const FAMILY_OPTIONS: { id: FamilyQuestion["answer"]; label: string }[] = [
  { id: "family", label: "Same family: one old root" },
  { id: "lookalike", label: "They only look or sound alike" },
  { id: "meaning-only", label: "Same meaning, different roots" },
];

type Step = { kind: "intro" } | { kind: "worked"; i: number } | { kind: "predict"; i: number } | { kind: "family"; i: number } | { kind: "finish" };

function Play() {
  const { t, locale } = useI18n();
  const zh = locale !== "en";
  const P = usePatternText();
  const params = useSearchParams();
  const pattern = patternById(params.get("id") ?? "");
  const { today } = useAppData();
  const cards = useLiveQuery(() => getDB().vocabulary.where("languageId").equals("lang-en").toArray(), []);
  // Fixed when the session starts: new cards made at the end must not reshuffle it.
  const [plan, setPlan] = useState<PatternSession | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (pattern && cards && !plan) setPlan(planPatternSession(pattern, cards, loadPatternProgress()));
  }, [pattern, cards, plan]);

  if (!pattern)
    return (
      <RealmFrame backdrop={false}>
        <Link href="/patterns/" className={realmSecondary}>
          {P.back}
        </Link>
      </RealmFrame>
    );
  if (!plan) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  return (
    <Session
      key={`${pattern.id}-${round}`}
      pattern={pattern}
      plan={plan}
      zh={zh}
      today={today}
      onMore={() => {
        setPlan(null);
        setRound((r) => r + 1);
      }}
    />
  );
}

function Session({ pattern, plan, zh, today, onMore }: { pattern: Pattern; plan: PatternSession; zh: boolean; today: string; onMore: () => void }) {
  const P = usePatternText();
  const all = [...plan.worked, ...plan.predict];
  const [step, setStep] = useState<Step>(all.length ? (plan.first ? { kind: "intro" } : { kind: "predict", i: 0 }) : { kind: "finish" });
  const [options] = useState<string[][]>(() => plan.predict.map((e) => shuffle([e.answer, ...e.distractors])));
  const [picked, setPicked] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [right, setRight] = useState(0);
  const [saved, setSaved] = useState<string[] | null>(null);

  useEffect(() => {
    if (step.kind !== "finish" || saved || !all.length) return;
    void addPatternCards(pattern, all, today).then(setSaved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.kind]);

  const afterPredict: Step = plan.family.length ? { kind: "family", i: 0 } : { kind: "finish" };
  const advance = () => {
    setPicked(null);
    setHint(false);
    window.scrollTo({ top: 0 });
    if (step.kind === "intro") setStep(plan.worked.length ? { kind: "worked", i: 0 } : plan.predict.length ? { kind: "predict", i: 0 } : afterPredict);
    else if (step.kind === "worked") setStep(step.i + 1 < plan.worked.length ? { kind: "worked", i: step.i + 1 } : plan.predict.length ? { kind: "predict", i: 0 } : afterPredict);
    else if (step.kind === "predict") setStep(step.i + 1 < plan.predict.length ? { kind: "predict", i: step.i + 1 } : afterPredict);
    else if (step.kind === "family") setStep(step.i + 1 < plan.family.length ? { kind: "family", i: step.i + 1 } : { kind: "finish" });
  };

  const choose = (e: PatternExample, o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === e.answer;
    if (ok) setRight((n) => n + 1);
    // Only an answer made without the rule hint (in later sessions) counts as first-sight.
    if (plan.first || !hint) recordPatternGuess(loadPatternProgress(), patternCardId(pattern, e), ok);
  };

  const chooseFamily = (q: FamilyQuestion, o: FamilyQuestion["answer"]) => {
    if (picked) return;
    setPicked(o);
    recordPatternGuess(loadPatternProgress(), q.id, o === q.answer);
  };

  const Rule = (
    <div className="rounded-2xl bg-white/5 p-4">
      <p className="font-display text-2xl tracking-wide" lang="en">
        {pattern.title}
      </p>
      <p className="mt-1 text-sm" lang="en">
        <span className="text-muted">{P.rule}: </span>
        {pattern.rule}
      </p>
      {zh && <p className="mt-1 text-xs text-muted">{pattern.zh.rule}</p>}
    </div>
  );

  /** "heart → cardiac": the pair, with what the new word means. */
  const Pair = ({ e }: { e: PatternExample }) => (
    <div lang="en" className="rounded-xl border-l-2 border-[var(--primary)] bg-white/5 px-3 py-2">
      <p className="font-display text-xl">
        {e.from} <span className="text-muted">→</span> <span className="text-[var(--primary)]">{e.to}</span>
      </p>
      <p className="text-sm">
        <span className="text-muted">{e.to} = </span>
        {e.gloss}
      </p>
      {zh && <p className="text-xs text-muted">{PATTERN_ZH[e.to]}</p>}
    </div>
  );

  const optionClass = (o: string, answer: string) =>
    `min-h-11 w-full rounded-xl border px-3 py-2 text-left text-sm transition-transform duration-100 active:scale-[0.99] enabled:hover:border-[var(--primary)]/60 ${
      !picked ? "border-white/15" : o === answer ? "border-[var(--success)] bg-[var(--success)]/10" : o === picked ? "border-[var(--error)] bg-[var(--error)]/10" : "border-white/15 opacity-60"
    }`;

  const total = all.length + plan.family.length;
  const done =
    step.kind === "worked" ? step.i : step.kind === "predict" ? plan.worked.length + step.i : step.kind === "family" ? all.length + step.i : step.kind === "finish" ? total : 0;

  return (
    <RealmFrame backdrop={false}>
      <div className="flex items-center justify-between gap-3">
        <Link href="/patterns/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
          ← {P.back}
        </Link>
        {total > 0 && step.kind !== "finish" && (
          <span className="text-xs tabular-nums text-muted">
            {done} / {total}
          </span>
        )}
      </div>

      <section className="mt-2 space-y-4 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        {step.kind === "intro" && (
          <>
            <p className="text-xs uppercase tracking-widest text-muted">{P.rule}</p>
            {Rule}
            <button type="button" className={realmPrimary} onClick={advance}>
              {P.next}
            </button>
          </>
        )}

        {step.kind === "worked" &&
          (() => {
            const e = plan.worked[step.i]!;
            const sentence = filledClue(e);
            return (
              <>
                <p className="text-xs uppercase tracking-widest text-muted">
                  {P.worked} · {step.i + 1} / {plan.worked.length}
                </p>
                {step.i === 0 && <p className="text-sm text-muted">{P.workedNote}</p>}
                {Rule}
                <Pair e={e} />
                <p lang="en" className="flex items-start gap-2 text-base">
                  <span>
                    <Marked text={sentence} word={e.to} />
                  </span>
                  <SayButton text={sentence} />
                </p>
                <button type="button" className={realmPrimary} onClick={advance}>
                  {P.next}
                </button>
              </>
            );
          })()}

        {step.kind === "predict" &&
          (() => {
            const e = plan.predict[step.i]!;
            const ok = picked === e.answer;
            return (
              <>
                <p className="text-xs uppercase tracking-widest text-muted">
                  {P.predictTitle} · {step.i + 1} / {plan.predict.length}
                </p>
                <p className="text-sm text-muted">{plan.first ? P.predictNote : P.predictNoteLater}</p>
                {plan.first || hint || picked ? (
                  Rule
                ) : (
                  <button type="button" className={realmGhost} onClick={() => setHint(true)}>
                    {P.showRule}
                  </button>
                )}
                <div lang="en">
                  <p className="text-lg">
                    <Marked text={e.clue} word={e.from.includes("+") ? "___" : e.to} />
                  </p>
                  <ul className="mt-3 grid gap-2">
                    {options[step.i]!.map((o) => (
                      <li key={o}>
                        <button type="button" disabled={!!picked} onClick={() => choose(e, o)} className={optionClass(o, e.answer)}>
                          {o}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                {picked && (
                  <div className="space-y-2" aria-live="polite">
                    <p className={`font-medium ${ok ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>{ok ? P.right : P.wrong}</p>
                    <Pair e={e} />
                    <p lang="en" className="flex items-start gap-2 text-sm">
                      <span>{filledClue(e)}</span>
                      <SayButton text={filledClue(e)} />
                    </p>
                    {!plan.first && hint && <p className="text-xs text-muted">{P.hintUsed}</p>}
                    <button type="button" className={realmPrimary} onClick={advance}>
                      {P.next}
                    </button>
                  </div>
                )}
              </>
            );
          })()}

        {step.kind === "family" &&
          (() => {
            const q = plan.family[step.i]!;
            const ok = picked === q.answer;
            return (
              <>
                <p className="text-xs uppercase tracking-widest text-muted">
                  {P.familyTitle} · {step.i + 1} / {plan.family.length}
                </p>
                {step.i === 0 && <p className="text-sm text-muted">{P.familyNote}</p>}
                <div lang="en">
                  <p className="font-display text-3xl">
                    {q.a} <span className="text-muted">&amp;</span> {q.b}
                  </p>
                  <ul className="mt-3 grid gap-2">
                    {FAMILY_OPTIONS.map((o) => (
                      <li key={o.id}>
                        <button type="button" disabled={!!picked} onClick={() => chooseFamily(q, o.id)} className={optionClass(o.id, q.answer)}>
                          {o.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
                {picked && (
                  <div className="space-y-2" aria-live="polite">
                    <p className={`font-medium ${ok ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>{ok ? P.right : P.wrong}</p>
                    <p lang="en" className="rounded-xl border-l-2 border-[var(--primary)] bg-white/5 px-3 py-2 text-sm">
                      {q.truth}
                    </p>
                    <button type="button" className={realmPrimary} onClick={advance}>
                      {P.next}
                    </button>
                  </div>
                )}
              </>
            );
          })()}

        {step.kind === "finish" && (
          <>
            <h1 className="font-display text-2xl">{all.length ? P.finishTitle : P.done}</h1>
            {all.length > 0 && (
              <>
                <p className="text-sm text-text/85">{fmt(P.finishBody, { n: all.length })}</p>
                {plan.predict.length > 0 && <p className="text-sm text-muted">{fmt(P.finishScore, { c: right, n: plan.predict.length })}</p>}
                <ul lang="en" className="flex flex-wrap gap-2">
                  {all.map((e) => (
                    <li key={e.to} className="rounded-full bg-white/5 px-3 py-1 text-sm">
                      {e.from} → {e.to}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {saved && saved.length > 0 && (
                <Link href={`/train/?ids=${saved.join(",")}`} className={realmPrimary}>
                  {P.trainNow}
                </Link>
              )}
              {saved && plan.left > 0 && (
                <button type="button" className={realmSecondary} onClick={onMore}>
                  {P.nextBatch}
                </button>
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

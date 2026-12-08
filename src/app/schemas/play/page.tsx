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
import { SchemaPicture } from "@/components/schemas/SchemaPicture";
import { useSchemaText } from "@/components/schemas/text";
import { getDB } from "@/lib/db";
import { addSchemaCards, loadSchemaProgress, planSession, recordGuess, type SessionPlan } from "@/lib/schemas";
import { predictOptions, schemaById, schemaCardId, type Schema, type SchemaPhrase } from "@/data/schemas";

/**
 * One Schema Workshop session (cognitive load theory: one schema, at most four new phrases). The picture
 * and rule first; then two worked examples showing how the picture becomes a meaning; then unseen phrases
 * in context, guessed from the picture before the answer shows. In a schema's later sessions the picture
 * is hidden behind a hint (fading). At the end the phrases become cards on the Lv.1–7 schedule.
 */
export default function SchemaPlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}

/** The sentence with the phrase in bold. */
function Marked({ text, phrase }: { text: string; phrase: string }) {
  const i = text.toLowerCase().indexOf(phrase.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-semibold text-[var(--primary)]">{text.slice(i, i + phrase.length)}</strong>
      {text.slice(i + phrase.length)}
    </>
  );
}

type Step = { kind: "intro" } | { kind: "worked"; i: number } | { kind: "predict"; i: number } | { kind: "finish" };

function Play() {
  const { t, locale } = useI18n();
  const zh = locale !== "en";
  const S = useSchemaText();
  const params = useSearchParams();
  const schema = schemaById(params.get("id"));
  const { today } = useAppData();
  const cards = useLiveQuery(() => getDB().vocabulary.where("languageId").equals("lang-en").toArray(), []);
  // Fixed when the session starts: new cards made at the end must not reshuffle it.
  const [plan, setPlan] = useState<SessionPlan | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (schema && cards && !plan) setPlan(planSession(schema, cards));
  }, [schema, cards, plan]);

  if (!schema)
    return (
      <RealmFrame backdrop={false}>
        <Link href="/schemas/" className={realmSecondary}>
          {S.back}
        </Link>
      </RealmFrame>
    );
  if (!plan) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  return <Session key={`${schema.id}-${round}`} schema={schema} plan={plan} zh={zh} today={today} onMore={() => {
    setPlan(null);
    setRound((r) => r + 1);
  }} />;
}

function Session({ schema, plan, zh, today, onMore }: { schema: Schema; plan: SessionPlan; zh: boolean; today: string; onMore: () => void }) {
  const S = useSchemaText();
  const [step, setStep] = useState<Step>(plan.worked.length || plan.predict.length ? (plan.first ? { kind: "intro" } : { kind: "predict", i: 0 }) : { kind: "finish" });
  const [options] = useState<string[][]>(() => plan.predict.map((p) => predictOptions(schema, p)));
  const [picked, setPicked] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [right, setRight] = useState(0);
  const [saved, setSaved] = useState<string[] | null>(null);

  const all = [...plan.worked, ...plan.predict];

  useEffect(() => {
    if (step.kind !== "finish" || saved || !all.length) return;
    void addSchemaCards(schema, all, today).then(setSaved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.kind]);

  const advance = () => {
    setPicked(null);
    setHint(false);
    window.scrollTo({ top: 0 });
    if (step.kind === "intro") setStep(plan.worked.length ? { kind: "worked", i: 0 } : plan.predict.length ? { kind: "predict", i: 0 } : { kind: "finish" });
    else if (step.kind === "worked") setStep(step.i + 1 < plan.worked.length ? { kind: "worked", i: step.i + 1 } : plan.predict.length ? { kind: "predict", i: 0 } : { kind: "finish" });
    else if (step.kind === "predict") setStep(step.i + 1 < plan.predict.length ? { kind: "predict", i: step.i + 1 } : { kind: "finish" });
  };

  const choose = (p: SchemaPhrase, def: string) => {
    if (picked) return;
    setPicked(def);
    const ok = def === p.definition;
    if (ok) setRight((n) => n + 1);
    // Only a guess made without the picture hint (in later sessions) counts as first-sight.
    if (plan.first || !hint) recordGuess(loadSchemaProgress(), schemaCardId(schema, p), ok);
  };

  const Picture = (
    <div className="flex flex-col items-center gap-3 rounded-2xl bg-white/5 p-4 sm:flex-row sm:items-center">
      <SchemaPicture id={schema.id} className="h-24 w-40 shrink-0" />
      <div>
        <p className="font-display text-2xl tracking-wide">{schema.word}</p>
        <p className="text-sm text-text/90" lang="en">
          {schema.picture}
        </p>
        <p className="mt-1 text-sm" lang="en">
          <span className="text-muted">{S.rule}: </span>
          {schema.rule}
        </p>
        {zh && <p className="mt-1 text-xs text-muted">{schema.zh.picture} {schema.zh.rule}</p>}
      </div>
    </div>
  );

  const total = plan.worked.length + plan.predict.length;
  const done = step.kind === "worked" ? step.i : step.kind === "predict" ? plan.worked.length + step.i : step.kind === "finish" ? total : 0;

  return (
    <RealmFrame backdrop={false}>
      <div className="flex items-center justify-between gap-3">
        <Link href="/schemas/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
          ← {S.back}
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
            <p className="text-xs uppercase tracking-widest text-muted">{S.picture}</p>
            {Picture}
            <button type="button" className={realmPrimary} onClick={advance}>
              {S.next}
            </button>
          </>
        )}

        {step.kind === "worked" &&
          (() => {
            const p = plan.worked[step.i]!;
            return (
              <>
                <p className="text-xs uppercase tracking-widest text-muted">
                  {S.worked} · {step.i + 1} / {plan.worked.length}
                </p>
                {step.i === 0 && <p className="text-sm text-muted">{S.workedNote}</p>}
                {Picture}
                <div lang="en" className="space-y-2">
                  <p className="font-display text-2xl">{p.phrase}</p>
                  <p className="flex items-start gap-2 text-base">
                    <span>
                      <Marked text={p.example} phrase={p.phrase} />
                    </span>
                    <SayButton text={p.example} />
                  </p>
                  <p className="rounded-xl border-l-2 border-[var(--primary)] bg-white/5 px-3 py-2 text-sm">{p.link}</p>
                  <p className="text-sm">
                    <span className="text-muted">= </span>
                    {p.definition}
                  </p>
                </div>
                {zh && <p className="text-xs text-muted">{p.zh}</p>}
                <button type="button" className={realmPrimary} onClick={advance}>
                  {S.next}
                </button>
              </>
            );
          })()}

        {step.kind === "predict" &&
          (() => {
            const p = plan.predict[step.i]!;
            const opts = options[step.i]!;
            const ok = picked === p.definition;
            return (
              <>
                <p className="text-xs uppercase tracking-widest text-muted">
                  {S.predictTitle} · {step.i + 1} / {plan.predict.length}
                </p>
                <p className="text-sm text-muted">{S.predictNote}</p>
                {plan.first || hint || picked ? (
                  Picture
                ) : (
                  <button type="button" className={realmGhost} onClick={() => setHint(true)}>
                    {S.showPicture}
                  </button>
                )}
                <div lang="en">
                  <p className="flex items-start gap-2 text-lg">
                    <span>
                      <Marked text={p.example} phrase={p.phrase} />
                    </span>
                    <SayButton text={p.example} />
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    What does <strong className="text-text">{p.phrase}</strong> mean here?
                  </p>
                  <ul className="mt-3 grid gap-2">
                    {opts.map((o) => {
                      const state = !picked ? "border-white/15" : o === p.definition ? "border-[var(--success)] bg-[var(--success)]/10" : o === picked ? "border-[var(--error)] bg-[var(--error)]/10" : "border-white/15 opacity-60";
                      return (
                        <li key={o}>
                          <button
                            type="button"
                            disabled={!!picked}
                            onClick={() => choose(p, o)}
                            className={`min-h-11 w-full rounded-xl border px-3 py-2 text-left text-sm transition-transform duration-100 active:scale-[0.99] enabled:hover:border-[var(--primary)]/60 ${state}`}
                          >
                            {o}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                {picked && (
                  <div className="space-y-2" aria-live="polite">
                    <p className={`font-medium ${ok ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>{ok ? S.right : S.wrong}</p>
                    <p lang="en" className="rounded-xl border-l-2 border-[var(--primary)] bg-white/5 px-3 py-2 text-sm">
                      {p.link}
                    </p>
                    {zh && <p className="text-xs text-muted">{p.phrase}：{p.zh}</p>}
                    {!plan.first && hint && <p className="text-xs text-muted">{S.hintUsed}</p>}
                    <button type="button" className={realmPrimary} onClick={advance}>
                      {S.next}
                    </button>
                  </div>
                )}
              </>
            );
          })()}

        {step.kind === "finish" && (
          <>
            <h1 className="font-display text-2xl">{all.length ? S.finishTitle : S.done}</h1>
            {all.length > 0 && (
              <>
                <p className="text-sm text-text/85">{fmt(S.finishBody, { n: all.length })}</p>
                {plan.predict.length > 0 && <p className="text-sm text-muted">{fmt(S.finishScore, { c: right, n: plan.predict.length })}</p>}
                <ul lang="en" className="flex flex-wrap gap-2">
                  {all.map((p) => (
                    <li key={p.key} className="rounded-full bg-white/5 px-3 py-1 text-sm">
                      {p.phrase}
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {saved && saved.length > 0 && (
                <Link href={`/train/?ids=${saved.join(",")}`} className={realmPrimary}>
                  {S.trainNow}
                </Link>
              )}
              {saved && plan.left > 0 && (
                <button type="button" className={realmSecondary} onClick={onMore}>
                  {S.nextBatch}
                </button>
              )}
              <Link href="/schemas/" className={realmSecondary}>
                {S.back}
              </Link>
            </div>
          </>
        )}
      </section>
    </RealmFrame>
  );
}

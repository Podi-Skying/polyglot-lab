"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Check, Lightbulb, Trash2, Volume2, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { nounById, verbById, type MissionDef } from "@/data/japanese";
import {
  PARTICLES,
  canonical,
  checkSentence,
  chooseOptions,
  fixStart,
  renderSentence,
  seededShuffle,
  verbSurface,
  type Assembly,
  type CheckResult,
  type Part,
  type Particle,
  type VerbForm,
} from "@/lib/japanese/sentence";
import type { CardSkill, MistakeCategory } from "@/types";
import { realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { Jp } from "./Jp";
import { hintText, issueText } from "./text";

export interface AnswerRecord {
  skill: CardSkill;
  questionId: string;
  answer: string;
  evidence: { cardId: string; isCorrect: boolean }[];
  hintUsed: boolean;
  mistake?: { original: string; correction: string; explanation: string; category: MistakeCategory };
}

const categoryOf = (r: CheckResult): MistakeCategory => {
  const first = r.issues.find((i) => i.level !== "natural");
  if (first?.code === "register") return "natural_expression";
  if (first?.code === "topicNotFirst") return "word_order";
  return "grammar";
};

/** One sentence task: build it from tiles, fix a wrong one, or choose the one that fits. */
export function MissionTask({
  mission,
  furigana,
  canSpeak,
  speak,
  onAnswer,
  onNext,
  last,
}: {
  mission: MissionDef;
  furigana: boolean;
  canSpeak: boolean;
  speak: (text: string) => void;
  onAnswer: (r: AnswerRecord) => Promise<void>;
  /** Moves on; says whether the first check passed. */
  onNext: (firstTry: boolean) => void;
  last: boolean;
}) {
  const { t, locale } = useI18n();
  const G = t.grammar;
  const en = locale === "en";
  const start = useMemo(() => (mission.kind === "fix" ? fixStart(mission) : null), [mission]);
  const [parts, setParts] = useState<Part[]>(start?.parts ?? []);
  const [form, setForm] = useState<Partial<VerbForm>>(start?.form ?? {});
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [firstTry, setFirstTry] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const verb = verbById(mission.verb)!;
  const model = canonical(mission);
  const modelText = renderSentence(model);
  const questionId = `jm:${mission.id}`;
  const options = useMemo(() => (mission.kind === "choose" ? chooseOptions(mission) : []), [mission]);
  const tray = useMemo(
    () => seededShuffle([...new Set([...Object.values(mission.roles), ...mission.distractors, "watashi"])], mission.id).filter((id) => nounById(id)),
    [mission],
  );
  const complete = form.polarity && form.tense && form.politeness;
  const assembly: Assembly | null = complete ? { parts, verb: mission.verb, form: form as VerbForm } : null;

  const record = async (r: CheckResult, a: Assembly, skill: CardSkill) => {
    const sentence = renderSentence(a);
    const answer = `${r.pass ? "pass" : "fail"}|${sentence}`;
    if (firstTry === null) {
      setFirstTry(r.pass);
      await onAnswer({
        skill,
        questionId,
        answer,
        evidence: [...r.points].map(([cardId, isCorrect]) => ({ cardId, isCorrect })),
        hintUsed: hint,
        mistake: r.pass ? undefined : { original: sentence, correction: modelText, explanation: issueText(r.issues.find((i) => i.level !== "natural")!, mission, t), category: categoryOf(r) },
      });
    } else if (result) {
      // A fix after a miss: progress for the cards that were wrong, never a first-time pass.
      const fixed = [...result.points].filter(([, ok]) => !ok).map(([cardId]) => ({ cardId, isCorrect: r.points.get(cardId) ?? false }));
      await onAnswer({ skill, questionId, answer, evidence: fixed, hintUsed: true });
    }
  };

  const check = async () => {
    if (!assembly || busy) return;
    setBusy(true);
    const r = checkSentence(assembly, mission);
    await record(r, assembly, "application");
    setResult(r);
    setSelected(null);
    setBusy(false);
  };

  const choose = async (i: number) => {
    if (busy || picked !== null) return;
    setBusy(true);
    const r = checkSentence(options[i].assembly, mission);
    await record(r, options[i].assembly, "recognition");
    setPicked(i);
    setResult(r);
    setBusy(false);
  };

  const add = (noun: string) => {
    if (result) return;
    setParts((p) => [...p, { noun, particle: "" }]);
    setSelected(parts.length);
  };
  const setParticle = (i: number, particle: Particle) => setParts((p) => p.map((x, j) => (j === i ? { ...x, particle } : x)));
  const remove = (i: number) => {
    setParts((p) => p.filter((_, j) => j !== i));
    setSelected(null);
  };
  const moveLeft = (i: number) => {
    if (i === 0) return;
    setParts((p) => {
      const n = [...p];
      [n[i - 1], n[i]] = [n[i], n[i - 1]];
      return n;
    });
    setSelected(i - 1);
  };
  const retry = () => setResult(null);

  const say = en ? mission.sayEn : mission.say;
  const vs = assembly ? verbSurface(assembly) : null;
  const locked = !!result;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="rounded-full bg-white/5 px-3 py-1 text-muted">{G.kinds[mission.kind]}</span>
        <span className="text-muted">{fmt(G.talkingTo, { who: G.listeners[mission.listener] })}</span>
      </div>
      <p className="mt-3 text-xl leading-relaxed font-semibold">{say}</p>
      {mission.kind === "fix" && !result && <p className="mt-1 text-sm text-muted">{G.fixIntro}</p>}
      {mission.kind === "choose" && <p className="mt-1 text-sm text-muted">{G.chooseIntro}</p>}

      {hint && !result && (
        <ul className="mt-3 space-y-1 rounded-xl bg-[var(--primary)]/10 px-4 py-3 text-sm">
          {hintText(mission, t).map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}

      {mission.kind === "choose" ? (
        <div className="mt-5 grid gap-2">
          {options.map((o, i) => {
            const state =
              picked === null
                ? "border-white/10 hover:border-[var(--primary)]/60"
                : o.correct
                  ? "border-[var(--success)] bg-[var(--success)]/15"
                  : picked === i
                    ? "realm-hit border-[var(--error)] bg-[var(--error)]/15"
                    : "border-white/10 opacity-50";
            return (
              <button
                key={i}
                type="button"
                disabled={picked !== null}
                onClick={() => void choose(i)}
                className={`flex min-h-14 items-center gap-2 rounded-xl border bg-white/5 px-4 py-2 text-left text-lg transition-[transform,opacity,background-color,border-color] duration-100 active:scale-[0.98] ${state}`}
              >
                <span className="flex-1" lang="ja">
                  {furigana ? <SentenceRuby a={o.assembly} /> : renderSentence(o.assembly)}
                </span>
                {picked !== null && o.correct && <Check className="size-5 shrink-0 text-[var(--success)]" aria-label="✓" />}
                {picked === i && !o.correct && <X className="size-5 shrink-0 text-[var(--error)]" aria-label="✕" />}
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {/* The sentence being built: noun + particle chips, the verb always last. */}
          <p className="mt-5 text-xs text-muted">{G.sentence}</p>
          <div className={`mt-1 flex min-h-16 flex-wrap items-end gap-2 rounded-2xl border border-dashed border-white/15 bg-black/25 p-3 ${result && !result.pass ? "realm-hit" : ""}`}>
            {parts.length === 0 && <span className="self-center text-sm text-muted">{G.emptySentence}</span>}
            {parts.map((p, i) => {
              const n = nounById(p.noun)!;
              return (
                <button
                  key={`${p.noun}-${i}`}
                  type="button"
                  disabled={locked}
                  onClick={() => setSelected(selected === i ? null : i)}
                  aria-pressed={selected === i}
                  className={`flex min-h-12 items-end gap-0.5 rounded-xl border bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-2 text-xl transition-transform active:scale-[0.97] ${
                    selected === i ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/60" : "border-white/15"
                  }`}
                >
                  <Jp text={n.surface} kana={n.kana} furigana={furigana} />
                  <span lang="ja" className={`min-w-5 text-center ${p.particle ? "text-[var(--gold)]" : "text-muted/60"}`}>
                    {p.particle || "·"}
                  </span>
                </button>
              );
            })}
            <span className="flex min-h-12 items-end rounded-xl border border-[var(--lavender)]/40 bg-[var(--lavender)]/10 px-3 py-2 text-xl">
              {vs ? <Jp text={vs.surface} kana={vs.kana} furigana={furigana} /> : <Jp text={verb.dict} kana={verb.kana} furigana={furigana} className="text-muted" />}
            </span>
          </div>

          {selected !== null && !locked && parts[selected] && (
            <div className="realm-rise mt-3 rounded-2xl bg-black/30 p-3">
              <p className="text-xs text-muted">
                {G.particle} · <span lang="ja">{nounById(parts[selected].noun)?.surface}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PARTICLES.map((pt) => (
                  <button
                    key={pt || "none"}
                    type="button"
                    onClick={() => setParticle(selected, pt)}
                    aria-pressed={parts[selected].particle === pt}
                    className={`min-h-11 min-w-11 rounded-lg border px-2 text-lg transition-transform active:scale-95 ${
                      parts[selected].particle === pt ? "border-[var(--gold)] bg-[var(--gold)]/15 text-[var(--gold)]" : "border-white/10 bg-white/5"
                    }`}
                  >
                    <span lang="ja">{pt || G.noParticle}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 flex gap-1">
                {selected > 0 && (
                  <button type="button" onClick={() => moveLeft(selected)} className={realmGhost}>
                    <ArrowLeft className="size-4" aria-hidden />
                    {G.moveLeft}
                  </button>
                )}
                <button type="button" onClick={() => remove(selected)} className={realmGhost}>
                  <Trash2 className="size-4" aria-hidden />
                  {G.remove}
                </button>
              </div>
            </div>
          )}

          {!locked && (
            <>
              <p className="mt-4 text-xs text-muted">{G.tray}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {tray
                  .filter((id) => !parts.some((p) => p.noun === id))
                  .map((id) => {
                    const n = nounById(id)!;
                    return (
                      <button key={id} type="button" onClick={() => add(id)} className="flex min-h-12 flex-col items-start rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-left transition-transform hover:border-[var(--primary)]/60 active:scale-[0.97]">
                        <Jp text={n.surface} kana={n.kana} furigana={furigana} className="text-lg" />
                        <span className="text-xs text-muted">{en ? n.meaningEn : n.meaning}</span>
                      </button>
                    );
                  })}
              </div>
              {parts.length === 0 && <p className="mt-2 text-xs text-muted">{G.trayHint}</p>}

              {/* The verb's form, one dimension at a time. */}
              <p className="mt-4 text-xs text-muted">
                {G.verbCard} · <span lang="ja">{verb.dict}</span> {en ? verb.meaningEn : verb.meaning}
              </p>
              <div className="mt-1 grid gap-2 sm:grid-cols-3">
                <Dim label={G.dims.polarity} value={form.polarity} options={["positive", "negative"] as const} names={G.polarity} onPick={(polarity) => setForm((f) => ({ ...f, polarity }))} />
                <Dim label={G.dims.tense} value={form.tense} options={["nonpast", "past"] as const} names={G.tense} onPick={(tense) => setForm((f) => ({ ...f, tense }))} />
                <Dim label={G.dims.politeness} value={form.politeness} options={["plain", "polite"] as const} names={G.politeness} onPick={(politeness) => setForm((f) => ({ ...f, politeness }))} />
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => void check()} disabled={!assembly || parts.length === 0 || busy} className={`${realmPrimary} flex-1`}>
                  <Check className="size-5" aria-hidden />
                  {G.check}
                </button>
                {!hint && firstTry === null && (
                  <button type="button" onClick={() => setHint(true)} className={realmGhost}>
                    <Lightbulb className="size-4" aria-hidden />
                    {G.hint}
                  </button>
                )}
              </div>
            </>
          )}
        </>
      )}

      {result && (
        <div className="realm-rise mt-5" aria-live="polite">
          <p
            className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
              result.pass ? "bg-[var(--success)]/15 text-[var(--success)]" : "bg-[var(--error)]/10 text-text"
            }`}
          >
            {result.pass ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden /> : <X className="mt-0.5 size-4 shrink-0 text-[var(--error)]" aria-hidden />}
            {G.verdicts[result.verdict]}
          </p>
          {result.issues.length > 0 && (
            <ul className="mt-2 space-y-1.5 text-sm">
              {result.issues.map((i, k) => (
                <li key={k} className={`rounded-lg px-3 py-2 ${i.level === "natural" ? "bg-white/5 text-muted" : "bg-[var(--error)]/10"}`}>
                  {issueText(i, mission, t)}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 rounded-xl bg-black/25 p-3">
            <p className="text-xs text-muted">{G.modelAnswer}</p>
            <p className="mt-1 flex items-center gap-2 text-xl" lang="ja">
              <SentenceRuby a={model} />
              {canSpeak && (
                <button type="button" onClick={() => speak(modelText)} aria-label={G.speak} title={G.speak} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--primary)] hover:bg-white/5">
                  <Volume2 className="size-5" aria-hidden />
                </button>
              )}
            </p>
            <p className="mt-1 text-xs text-muted">{G.alsoRight}</p>
          </div>
          {!result.pass && mission.kind !== "choose" && (
            <>
              <button type="button" onClick={retry} className={`${realmSecondary} mt-3 w-full`}>
                {G.retry}
              </button>
              <p className="mt-1 text-center text-xs text-muted">{G.retryNote}</p>
            </>
          )}
          <button type="button" onClick={() => onNext(!!firstTry)} className={`${result.pass || mission.kind === "choose" ? realmPrimary : realmGhost} mt-3 w-full`} autoFocus={result.pass}>
            {last ? G.finish : G.next}
          </button>
        </div>
      )}
    </div>
  );
}

/** A finished sentence with readings over every word. */
function SentenceRuby({ a }: { a: Assembly }) {
  const vs = verbSurface(a);
  return (
    <span lang="ja">
      {a.parts.map((p, i) => {
        const n = nounById(p.noun)!;
        return (
          <span key={i}>
            <Jp text={n.surface} kana={n.kana} furigana />
            {p.particle}
            {p.particle === "" && n.kind.startsWith("time") ? "、" : ""}
          </span>
        );
      })}
      <Jp text={vs.surface} kana={vs.kana} furigana />。
    </span>
  );
}

function Dim<T extends string>({ label, value, options, names, onPick }: { label: string; value?: T; options: readonly T[]; names: Record<T, string>; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <span className="text-[0.7rem] text-muted">{label}</span>
      <div className="mt-0.5 grid grid-cols-2 gap-1 rounded-xl bg-black/30 p-1 ring-1 ring-white/5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            aria-pressed={value === o}
            className={`min-h-11 rounded-lg text-sm font-medium transition-[color,background-color,transform] active:scale-[0.97] ${value === o ? "bg-[var(--lavender)]/20 text-text ring-1 ring-[var(--lavender)]/60" : "text-muted hover:text-text"}`}
          >
            {names[o]}
          </button>
        ))}
      </div>
    </div>
  );
}

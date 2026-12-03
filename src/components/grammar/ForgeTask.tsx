"use client";

import { useMemo, useState } from "react";
import { Check, Hammer, Lightbulb, Volume2, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { formPointId, gid, grammarPoint, verbById } from "@/data/japanese";
import { ENDINGS, conjugate, forgeCorrect, specFromKey, stemOptions, isTe, type ForgeForm, type VerbClass } from "@/lib/japanese/verbs";
import { seededShuffle } from "@/lib/japanese/sentence";
import { forgeQuestionId } from "@/lib/japanese/progress";
import { realmGhost, realmPrimary } from "@/components/game/ui";
import type { AnswerRecord } from "./MissionTask";
import { Jp, type Reading } from "./Jp";
import { toRomaji } from "@/lib/japanese/romaji";
import { stepText } from "./text";

type ClassPick = "godan" | "ichidan" | "irregular";
const classOf = (c: VerbClass): ClassPick => (c === "suru" || c === "kuru" ? "irregular" : c);

/**
 * Verb Forge, in the review's three layers: name the verb's class, then pick
 * the stem and the ending for the target form, then see the rule that made it.
 */
export function ForgeTask({
  verbId,
  form,
  reading,
  canSpeak,
  speak,
  onAnswer,
  onNext,
  last,
}: {
  verbId: string;
  form: ForgeForm;
  reading: Reading;
  canSpeak: boolean;
  speak: (text: string) => void;
  onAnswer: (r: AnswerRecord) => Promise<void>;
  onNext: (firstTry: boolean) => void;
  last: boolean;
}) {
  const { t, locale } = useI18n();
  const G = t.grammar;
  const en = locale === "en";
  const verb = verbById(verbId)!;
  const spec = specFromKey(form);
  const answer = conjugate(verb, spec);
  const point = grammarPoint(formPointId(form))!;
  const [cls, setCls] = useState<ClassPick | null>(null);
  const [stem, setStem] = useState<string | null>(null);
  const [ending, setEnding] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [done, setDone] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const stems = useMemo(() => seededShuffle(stemOptions(verb, spec), `${verbId}:${form}`), [verb, spec, verbId, form]);
  const endings = useMemo(() => {
    const others = seededShuffle(
      ENDINGS.filter((e) => e !== answer.ending),
      `${form}:${verbId}`,
    ).slice(0, 5);
    return seededShuffle([answer.ending, ...others], `${verbId}${form}`);
  }, [answer.ending, form, verbId]);

  const pickClass = async (c: ClassPick) => {
    if (cls || busy) return;
    setBusy(true);
    setCls(c);
    await onAnswer({ skill: "recall", questionId: forgeQuestionId(verbId, "class"), answer: c, evidence: [{ cardId: gid("v-class"), isCorrect: c === classOf(verb.cls) }], hintUsed: false });
    setBusy(false);
  };

  const strike = async () => {
    if (!stem || !ending || busy || done !== null) return;
    setBusy(true);
    const ok = forgeCorrect(verb, spec, stem, ending);
    await onAnswer({
      skill: "recall",
      questionId: forgeQuestionId(verbId, form),
      answer: stem + ending,
      evidence: [{ cardId: formPointId(form), isCorrect: ok }],
      hintUsed: hint,
      mistake: ok ? undefined : { original: `${verb.dict} → ${stem}${ending}`, correction: `${verb.dict} → ${answer.surface}`, explanation: answer.steps.map((s) => stepText(s, verb.dict, t)).filter(Boolean).join(" "), category: "grammar" },
    });
    setDone(ok);
    setBusy(false);
  };

  const target = isTe(spec) ? G.teForm : [G.politeness[spec.politeness], G.tense[spec.tense], G.polarity[spec.polarity]].join("・");
  const rightClass = classOf(verb.cls);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="rounded-full bg-white/5 px-3 py-1 text-muted">{G.kinds.forge}</span>
        <span className="text-muted">{en ? verb.meaningEn : verb.meaning}</span>
      </div>
      <p className="mt-4 text-center text-4xl font-semibold">
        <Jp text={verb.dict} kana={verb.kana} reading={reading} />
      </p>

      {/* Layer 1: the class */}
      <p className="mt-5 text-sm text-muted">{fmt(G.classQuestion, { verb: verb.dict })}</p>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {(["godan", "ichidan", "irregular"] as const).map((c) => {
          const state = !cls
            ? "border-white/10 hover:border-[var(--primary)]/60"
            : c === rightClass
              ? "border-[var(--success)] bg-[var(--success)]/15"
              : c === cls
                ? "realm-hit border-[var(--error)] bg-[var(--error)]/15"
                : "border-white/10 opacity-50";
          return (
            <button key={c} type="button" disabled={!!cls} onClick={() => void pickClass(c)} className={`min-h-12 rounded-xl border bg-white/5 px-3 text-sm font-medium transition-transform active:scale-[0.98] ${state}`}>
              {G.classes[c]}
            </button>
          );
        })}
      </div>
      {cls && <p className={`mt-2 text-sm ${cls === rightClass ? "text-[var(--success)]" : "text-text"}`}>{fmt(cls === rightClass ? G.classRight : G.classWrong, { cls: G.classes[rightClass] })}</p>}

      {/* Layer 2: stem + ending for the target form */}
      {cls && (
        <div className="realm-rise mt-5">
          <p className="text-sm">
            <span className="text-muted">{G.formTarget}：</span>
            <span className="font-semibold text-[var(--lavender)]">{target}</span>
          </p>
          {hint && <p className="mt-2 rounded-xl bg-[var(--primary)]/10 px-4 py-3 text-sm">{en ? point.ruleEn : point.rule}</p>}
          <p className="mt-3 text-xs text-muted">{G.pickStem}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {stems.map((s) => (
              <Piece key={s} label={s} on={stem === s} disabled={done !== null} onClick={() => setStem(s)} />
            ))}
          </div>
          <p className="mt-3 text-xs text-muted">{G.pickEnding}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {endings.map((e) => (
              <Piece key={e} label={e} on={ending === e} disabled={done !== null} onClick={() => setEnding(e)} />
            ))}
          </div>
          <p className={`mt-4 min-h-12 rounded-2xl border border-dashed px-4 py-2 text-center text-3xl ${done === null ? "border-white/15" : done ? "border-[var(--success)]" : "realm-hit border-[var(--error)]"}`} lang="ja">
            {stem ?? "＿"}
            <span className="text-[var(--gold)]">{ending ?? "＿"}</span>
          </p>
          {done === null && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => void strike()} disabled={!stem || !ending || busy} className={`${realmPrimary} flex-1`}>
                <Hammer className="size-5" aria-hidden />
                {G.forge}
              </button>
              {!hint && (
                <button type="button" onClick={() => setHint(true)} className={realmGhost}>
                  <Lightbulb className="size-4" aria-hidden />
                  {G.hint}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Layer 3: the result and the rule that made it */}
      {done !== null && (
        <div className="realm-rise mt-4" aria-live="polite">
          <p className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${done ? "bg-[var(--success)]/15 text-[var(--success)]" : "bg-[var(--error)]/10 text-text"}`}>
            {done ? <Check className="size-4 shrink-0" aria-hidden /> : <X className="size-4 shrink-0 text-[var(--error)]" aria-hidden />}
            {fmt(done ? G.forgeRight : G.forgeWrong, { form: answer.surface })}
            <span className="text-muted" lang="ja">（{answer.kana}{reading.romaji ? ` · ${toRomaji(answer.kana)}` : ""}）</span>
            {canSpeak && (
              <button type="button" onClick={() => speak(answer.surface)} aria-label={G.speak} title={G.speak} className="ml-auto inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--primary)] hover:bg-white/5">
                <Volume2 className="size-5" aria-hidden />
              </button>
            )}
          </p>
          <ol className="mt-2 space-y-1 rounded-xl bg-black/25 p-3 text-sm">
            {answer.steps
              .map((s) => stepText(s, verb.dict, t))
              .filter(Boolean)
              .map((line, i) => (
                <li key={i} lang="ja">
                  {i + 1}. {line}
                </li>
              ))}
          </ol>
          <button type="button" onClick={() => onNext(done && cls === rightClass && !hint)} className={`${realmPrimary} mt-3 w-full`} autoFocus>
            {last ? G.finish : G.next}
          </button>
        </div>
      )}
    </div>
  );
}

function Piece({ label, on, disabled, onClick }: { label: string; on: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-12 min-w-12 rounded-xl border px-3 text-xl transition-transform active:scale-95 disabled:opacity-60 ${on ? "border-[var(--gold)] bg-[var(--gold)]/15" : "border-white/10 bg-white/5 hover:border-[var(--primary)]/60"}`}
    >
      <span lang="ja">{label}</span>
    </button>
  );
}

"use client";

import { SpeakButton } from "@/components/game/SayButton";
import type { SwappedMission } from "@/lib/japanese/missionSwap";
import { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check, Lightbulb, Trash2, X } from "lucide-react";
import { fmt } from "@/i18n";
import { CHAPTER_PARTICLES, nounById, verbById, type MissionDef } from "@/data/japanese";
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
import { Jp, type Reading } from "./Jp";
import { hintText, issueText } from "./text";
import { useQuizText } from "./useQuizText";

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
  reading,
  canSpeak,
  onAnswer,
  onNext,
  last,
}: {
  mission: MissionDef;
  reading: Reading;
  canSpeak: boolean;
  onAnswer: (r: AnswerRecord) => Promise<void>;
  /** Moves on; says whether the first check passed. */
  onNext: (firstTry: boolean) => void;
  last: boolean;
}) {
  const t = useQuizText();
  const G = t.grammar;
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

  /* ---- drag: tray → sentence, and reorder inside the sentence (mouse and touch) ---- */
  const boxRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef<(HTMLElement | null)[]>([]);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const [drag, setDrag] = useState<{ source: "part" | "tray"; index: number; noun: string; x: number; y: number; active: boolean; over: number | null } | null>(null);

  /** Where a drop at (x, y) would land, or null when outside the sentence. */
  const dropIndex = (x: number, y: number, skip: number | null): number | null => {
    const box = boxRef.current?.getBoundingClientRect();
    if (!box || x < box.left - 24 || x > box.right + 24 || y < box.top - 24 || y > box.bottom + 24) return null;
    for (let i = 0; i < parts.length; i++) {
      if (i === skip) continue;
      const r = chipRefs.current[i]?.getBoundingClientRect();
      if (!r) continue;
      if (y < r.top || (y <= r.bottom && x < r.left + r.width / 2)) return i;
    }
    return parts.length;
  };
  const onDragDown = (e: React.PointerEvent, source: "part" | "tray", noun: string, index: number) => {
    if (locked || e.button !== 0) return;
    // No text selection while dragging with a mouse.
    if (e.pointerType === "mouse") e.preventDefault();
    dragStart.current = { x: e.clientX, y: e.clientY };
    dragged.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ source, index, noun, x: e.clientX, y: e.clientY, active: false, over: null });
  };
  const onDragMove = (e: React.PointerEvent) => {
    if (!drag || !dragStart.current) return;
    const moved = Math.hypot(e.clientX - dragStart.current.x, e.clientY - dragStart.current.y) > 6;
    const active = drag.active || moved;
    // Near the top or bottom edge, scroll so the sentence can be reached on a phone.
    if (active && e.clientY < 64) window.scrollBy(0, -14);
    else if (active && e.clientY > window.innerHeight - 64) window.scrollBy(0, 14);
    setDrag({ ...drag, x: e.clientX, y: e.clientY, active, over: active ? dropIndex(e.clientX, e.clientY, drag.source === "part" ? drag.index : null) : null });
  };
  const onDragUp = () => {
    if (!drag) return;
    if (drag.active) {
      dragged.current = true;
      const to = drag.over;
      if (drag.source === "part") {
        if (to === null) remove(drag.index);
        else
          setParts((p) => {
            const n = [...p];
            const [item] = n.splice(drag.index, 1);
            n.splice(to > drag.index ? to - 1 : to, 0, item);
            return n;
          });
        if (to !== null) setSelected(to > drag.index ? to - 1 : to);
      } else if (to !== null) {
        setParts((p) => [...p.slice(0, to), { noun: drag.noun, particle: "" }, ...p.slice(to)]);
        setSelected(to);
      }
    }
    dragStart.current = null;
    setDrag(null);
  };
  /** A tap still works as before; a drag swallows the click that follows it. */
  const tapped = (fn: () => void) => () => {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    fn();
  };
  const dragProps = (source: "part" | "tray", noun: string, index: number) => ({
    onPointerDown: (e: React.PointerEvent) => onDragDown(e, source, noun, index),
    onPointerMove: onDragMove,
    onPointerUp: onDragUp,
    onPointerCancel: () => {
      dragStart.current = null;
      setDrag(null);
    },
  });
  const marker = <span className="h-12 w-1 shrink-0 self-center rounded-full bg-[var(--gold)] shadow-[0_0_10px_rgba(235,201,143,0.8)]" aria-hidden />;

  const say = mission.sayEn;
  // The verb follows every switch as it is flipped; unset ones read as positive / non-past / plain until chosen.
  const vs = verbSurface({ verb: mission.verb, form: { polarity: form.polarity ?? "positive", tense: form.tense ?? "nonpast", politeness: form.politeness ?? "plain" } });
  const locked = !!result;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="rounded-full bg-white/5 px-3 py-1 text-muted">{G.kinds[mission.kind]}</span>
        <span className="text-muted">{fmt(G.talkingTo, { who: G.listeners[mission.listener] })}</span>
      </div>
      <p className="mt-3 text-xl leading-relaxed font-semibold">{say}</p>
      {!!(mission as SwappedMission).uses?.length && (
        <p className="mt-1 text-xs text-[var(--gold)]/80" lang="en">
          your words: <span lang="ja">{(mission as SwappedMission).uses!.map((id) => nounById(id)?.surface).join("、")}</span>
        </p>
      )}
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
                  {reading.kana || reading.romaji ? <SentenceRuby a={o.assembly} reading={reading} /> : renderSentence(o.assembly)}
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
          <div
            ref={boxRef}
            className={`mt-1 flex min-h-16 flex-wrap items-end gap-2 rounded-2xl border border-dashed bg-black/25 p-3 transition-colors ${drag?.active && drag.over !== null ? "border-[var(--gold)]/70" : "border-white/15"} ${result && !result.pass ? "realm-hit" : ""}`}
          >
            {parts.length === 0 && !(drag?.active && drag.over !== null) && <span className="self-center text-sm text-muted">{G.emptySentence}</span>}
            {parts.map((p, i) => {
              const n = nounById(p.noun)!;
              const moving = drag?.active && drag.source === "part" && drag.index === i;
              return (
                <span key={`${p.noun}-${i}`} className="contents">
                  {drag?.active && drag.over === i && marker}
                  <button
                    ref={(el) => {
                      chipRefs.current[i] = el;
                    }}
                    type="button"
                    disabled={locked}
                    onClick={tapped(() => setSelected(selected === i ? null : i))}
                    {...dragProps("part", p.noun, i)}
                    aria-pressed={selected === i}
                    className={`flex min-h-12 cursor-grab touch-none items-end gap-0.5 rounded-xl border bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-2 text-xl select-none transition-[transform,opacity] active:scale-[0.97] active:cursor-grabbing ${
                      selected === i ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/60" : "border-white/15"
                    } ${moving ? "opacity-30" : ""}`}
                  >
                    <Jp text={n.surface} kana={n.kana} reading={reading} />
                    <Jp text={p.particle || "·"} reading={reading} particle={!!p.particle} placeholder={!p.particle} className={`min-w-5 text-center ${p.particle ? "text-[var(--gold)]" : "text-muted/60"}`} />
                  </button>
                </span>
              );
            })}
            {drag?.active && drag.over === parts.length && marker}
            <span className="flex min-h-12 items-end rounded-xl border border-[var(--lavender)]/40 bg-[var(--lavender)]/10 px-3 py-2 text-xl">
              <Jp text={vs.surface} kana={vs.kana} reading={reading} className={complete ? "" : "text-text/70"} />
            </span>
          </div>
          {!locked && parts.length > 0 && <p className="mt-1 text-xs text-muted">{G.dragHint}</p>}
          {drag?.active &&
            // In a portal: the card animates with a transform, which would shift a fixed element inside it.
            createPortal(
            <span className="pointer-events-none fixed z-50 w-max -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-[var(--gold)] bg-[#1a212b] px-3 py-2 text-xl shadow-lg" style={{ left: drag.x, top: drag.y }} lang="ja" aria-hidden>
              {nounById(drag.noun)?.surface}
              {drag.source === "part" ? parts[drag.index]?.particle : ""}
            </span>,
            document.body,
          )}

          {selected !== null && !locked && parts[selected] && (
            <div className="realm-rise mt-3 rounded-2xl bg-black/30 p-3">
              <p className="text-xs text-muted">
                {G.particle} · <span lang="ja">{nounById(parts[selected].noun)?.surface}</span>
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PARTICLES.filter((pt) => CHAPTER_PARTICLES[mission.chapter].includes(pt)).map((pt) => (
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
                      <button
                        key={id}
                        type="button"
                        onClick={tapped(() => add(id))}
                        {...dragProps("tray", id, -1)}
                        className={`flex min-h-12 cursor-grab touch-none flex-col items-start rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-left select-none transition-[transform,opacity] hover:border-[var(--primary)]/60 active:scale-[0.97] ${drag?.active && drag.source === "tray" && drag.noun === id ? "opacity-30" : ""}`}
                      >
                        <Jp text={n.surface} kana={n.kana} reading={reading} className="text-lg" />
                        <span className="text-xs text-muted">{n.meaningEn}</span>
                      </button>
                    );
                  })}
              </div>
              {parts.length === 0 && <p className="mt-2 text-xs text-muted">{G.trayHint}</p>}

              {/* The verb's form, one dimension at a time. */}
              <p className="mt-4 text-xs text-muted">
                {G.verbCard} · <span lang="ja">{verb.dict}</span> {verb.meaningEn}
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
              <SentenceRuby a={model} reading={{ kana: true, romaji: reading.romaji }} />
              {canSpeak && (
                <SpeakButton text={modelText} lang="ja" label={G.speak} />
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

/** A finished sentence with the reading aids that are switched on. */
function SentenceRuby({ a, reading }: { a: Assembly; reading: Reading }) {
  const vs = verbSurface(a);
  return (
    <span lang="ja" className="inline-flex flex-wrap items-end">
      {a.parts.map((p, i) => {
        const n = nounById(p.noun)!;
        return (
          <span key={i} className="inline-flex items-end">
            <Jp text={n.surface} kana={n.kana} reading={reading} />
            {p.particle && <Jp text={p.particle} reading={reading} particle />}
            {p.particle === "" && n.kind.startsWith("time") ? <Jp text="、" reading={{ kana: reading.kana, romaji: false }} /> : null}
          </span>
        );
      })}
      <Jp text={vs.surface} kana={vs.kana} reading={reading} />
      <Jp text="。" reading={{ kana: reading.kana, romaji: false }} />
    </span>
  );
}

function Dim<T extends string>({ label, value, options, names, onPick }: { label: string; value?: T; options: readonly T[]; names: Record<T, string>; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={label}>
      <span className="text-xs text-muted">{label}</span>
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

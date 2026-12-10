"use client";

import { useMemo, useState } from "react";
import { BookOpen, Clock, CupSoda, Film, Landmark, Languages, Lightbulb, Mail, Swords, TrainFront, User, Users, Utensils, X, type LucideIcon } from "lucide-react";
import { fmt } from "@/i18n";
import { SpeakButton } from "@/components/game/SayButton";
import { realmGhost, realmSecondary } from "@/components/game/ui";
import { nounById, type MissionDef, type NounDef } from "@/data/japanese";
import type { SwappedMission } from "@/lib/japanese/missionSwap";
import { canonical, checkSentence, renderSentence, verbSurface, type CheckResult, type Part, type Particle, type VerbForm } from "@/lib/japanese/sentence";
import { assemble, damageFor, dealHand, isNewOrder, ORDER_COMBO, type Strip } from "@/lib/japanese/battle";
import type { MistakeCategory } from "@/types";
import type { AnswerRecord } from "./MissionTask";
import { Jp, type Reading } from "./Jp";
import { hintText, issueText } from "./text";
import { useQuizText } from "./useQuizText";

/** Inside a battle: Japanese and English only (quiz rule). */
const B = {
  mission: "Mission",
  strip: "Your sentence",
  stripEmpty: "Tap cards below to build the sentence",
  how: "Tap a noun, then a particle to pin it on. Tap two nouns in the sentence to swap them.",
  hand: "Your hand",
  attack: "Attack",
  hint: "Hint",
  removeCard: "Take back {w}",
  removeParticle: "Take {p} off",
  hit: "Hit! The sentence works.",
  tryAgain: "Fizzle. Fix it and attack again:",
  lost: "Blocked. A sentence that works:",
  comboOffer: "Combo: swap two nouns in the sentence and attack again (+{n}).",
  comboHit: "Free-order combo! Same meaning, new order (+{n}).",
  comboMiss: "That order isn't a clean sentence, so no combo. Your hit still counts.",
  comboNeedsOrder: "Swap two nouns first.",
  next: "Next guardian",
  finish: "See the result",
} as const;

const ICON: Record<NounDef["kind"], LucideIcon> = {
  self: User,
  person: Users,
  place: Landmark,
  vehicle: TrainFront,
  food: Utensils,
  drink: CupSoda,
  reading: BookOpen,
  letter: Mail,
  film: Film,
  language: Languages,
  timeRel: Clock,
  timeAbs: Clock,
};

const categoryOf = (r: CheckResult): MistakeCategory => (r.issues.find((i) => i.level !== "natural")?.code === "register" ? "natural_expression" : "grammar");
const formKey = (f: VerbForm) => `${f.polarity}-${f.tense}-${f.politeness}`;

/**
 * One guardian in the particle card battle (Kai's layout, 2026-12-10): the mission on top, one sentence strip,
 * a hand of noun, particle and verb cards below, and Attack at the bottom right. A wrong sentence fizzles with
 * one short hint and the wrong card lit up; one retry, then the model answer.
 */
export function BattleTask({
  mission,
  reading,
  canSpeak,
  onAnswer,
  onHit,
  onNext,
  last,
}: {
  mission: MissionDef;
  reading: Reading;
  canSpeak: boolean;
  onAnswer: (r: AnswerRecord) => Promise<void>;
  /** Damage dealt (a hit, or the order combo). */
  onHit: (damage: number, kind: "hit" | "combo") => void;
  onNext: (firstTry: boolean) => void;
  last: boolean;
}) {
  const t = useQuizText();
  const G = t.grammar;
  const hand = useMemo(() => dealHand(mission), [mission]);
  const [strip, setStrip] = useState<Strip>({ parts: [], verb: null });
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [tries, setTries] = useState(0);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [phase, setPhase] = useState<"build" | "hit" | "lost" | "combo" | "comboDone">("build");
  const [played, setPlayed] = useState<Part[]>([]);
  const [comboNote, setComboNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const model = canonical(mission);
  const modelText = renderSentence(model);
  const assembly = assemble(strip, mission.verb);
  const building = phase === "build";
  const swapping = building || phase === "combo";
  // The cards the last check found wrong, lit up until the sentence changes.
  const wrong = new Set(building && result && !result.pass ? result.issues.filter((i) => i.level !== "natural" && i.noun).map((i) => i.noun!) : []);
  const firstIssue = building && result && !result.pass ? result.issues.find((i) => i.level !== "natural") : undefined;

  const changed = (next: Strip) => {
    setStrip(next);
    if (result && !result.pass) setResult(null);
  };

  /* ---- playing cards ---- */
  const playNoun = (noun: string) => {
    if (!building) return;
    changed({ ...strip, parts: [...strip.parts, { noun, particle: "" }] });
    setSelected(strip.parts.length);
  };
  const playParticle = (p: Particle) => {
    if (!building || strip.parts.length === 0) return;
    const at = selected ?? strip.parts.length - 1;
    changed({ ...strip, parts: strip.parts.map((x, i) => (i === at ? { ...x, particle: p } : x)) });
    setSelected(null);
  };
  const playVerb = (f: VerbForm) => {
    if (building) changed({ ...strip, verb: f });
  };
  const tapPart = (i: number) => {
    if (!swapping) return;
    if (selected === null || selected === i) return setSelected(selected === i ? null : i);
    const parts = [...strip.parts];
    [parts[selected], parts[i]] = [parts[i], parts[selected]];
    changed({ ...strip, parts });
    setSelected(null);
  };
  const removePart = (i: number) => {
    changed({ ...strip, parts: strip.parts.filter((_, j) => j !== i) });
    setSelected(null);
  };
  const clearParticle = (i: number) => changed({ ...strip, parts: strip.parts.map((x, j) => (j === i ? { ...x, particle: "" } : x)) });

  /* ---- attacking ---- */
  const comboAttack = () => {
    if (!assembly) return;
    if (!isNewOrder(played, strip.parts)) return setComboNote(B.comboNeedsOrder);
    const r = checkSentence(assembly, mission);
    setPhase("comboDone");
    setSelected(null);
    // Only a clean sentence: moving the topic out of first place is allowed, but it isn't a combo.
    if (r.verdict === "correct") {
      setComboNote(fmt(B.comboHit, { n: ORDER_COMBO }));
      onHit(ORDER_COMBO, "combo");
    } else setComboNote(B.comboMiss);
  };

  const attack = async () => {
    if (!assembly || busy) return;
    if (phase === "combo") return comboAttack();
    setBusy(true);
    const r = checkSentence(assembly, mission);
    const n = tries + 1;
    const sentence = renderSentence(assembly);
    const answer = `${r.pass ? "pass" : "fail"}|${sentence}`;
    if (n === 1) {
      await onAnswer({
        skill: "application",
        questionId: `jb:${mission.id}`,
        answer,
        evidence: [...r.points].map(([cardId, isCorrect]) => ({ cardId, isCorrect })),
        hintUsed: hint,
        mistake: r.pass ? undefined : { original: sentence, correction: modelText, explanation: issueText(r.issues.find((i) => i.level !== "natural")!, mission, t), category: categoryOf(r) },
      });
    } else if (result) {
      // The retry: progress only for the cards that were wrong, never a first-time pass.
      const fixed = [...result.points].filter(([, ok]) => !ok).map(([cardId]) => ({ cardId, isCorrect: r.points.get(cardId) ?? false }));
      await onAnswer({ skill: "application", questionId: `jb:${mission.id}`, answer, evidence: fixed, hintUsed: true });
    }
    setTries(n);
    setResult(r);
    setSelected(null);
    if (r.pass) {
      setPlayed(strip.parts);
      setPhase("hit");
      onHit(damageFor(true, n), "hit");
    } else if (n >= 2) setPhase("lost");
    setBusy(false);
  };

  const canAttack = !!assembly && !busy && (building || phase === "combo");
  const done = phase === "hit" || phase === "lost" || phase === "comboDone";

  return (
    <div>
      {/* Mission. */}
      <div className="pcb-mission">
        <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
          <span>{B.mission}</span>
          <span>{fmt(G.talkingTo, { who: G.listeners[mission.listener] })}</span>
        </p>
        <p className="mt-1 text-lg leading-snug font-semibold">{mission.sayEn}</p>
        {!!(mission as SwappedMission).uses?.length && (
          <p className="mt-1 text-xs text-[var(--gold)]/80">
            your words: <span lang="ja">{(mission as SwappedMission).uses!.map((id) => nounById(id)?.surface).join("、")}</span>
          </p>
        )}
        {hint && building && (
          <ul className="mt-2 space-y-0.5 text-sm text-text/85">
            {hintText(mission, t).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
      </div>

      {/* The sentence strip. */}
      <div className={`pcb-strip mt-3 ${firstIssue || phase === "lost" ? "realm-hit" : ""}`} role="group" aria-label={B.strip}>
        {strip.parts.length === 0 && !strip.verb && <p className="pcb-empty">{B.stripEmpty}</p>}
        {strip.parts.map((p, i) => {
          const n = nounById(p.noun)!;
          return (
            <span key={`${p.noun}-${i}`} className="inline-flex items-stretch gap-1">
              <span className="relative inline-flex">
                <button
                  type="button"
                  disabled={!swapping}
                  onClick={() => tapPart(i)}
                  aria-pressed={selected === i}
                  aria-label={n.surface}
                  className={`pcb-chip pcb-chip--noun ${selected === i ? "pcb-chip--selected" : ""} ${wrong.has(p.noun) ? "pcb-chip--wrong" : ""}`}
                >
                  <Jp text={n.surface} kana={n.kana} reading={reading} />
                </button>
                {building && selected === i && (
                  <button type="button" onClick={() => removePart(i)} className="pcb-x" aria-label={fmt(B.removeCard, { w: n.surface })}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                )}
              </span>
              {p.particle && (
                <button type="button" disabled={!building} onClick={() => clearParticle(i)} className={`pcb-chip pcb-chip--particle ${wrong.has(p.noun) ? "pcb-chip--wrong" : ""}`} aria-label={fmt(B.removeParticle, { p: p.particle })}>
                  <Jp text={p.particle} reading={reading} particle />
                </button>
              )}
            </span>
          );
        })}
        {strip.verb && (
          <button type="button" disabled={!building} onClick={() => changed({ ...strip, verb: null })} className="pcb-chip pcb-chip--verb" aria-label={verbSurface({ verb: mission.verb, form: strip.verb }).surface}>
            <VerbText verb={mission.verb} form={strip.verb} reading={reading} />
          </button>
        )}
      </div>

      {/* Feedback: one short line. */}
      <div aria-live="polite">
        {firstIssue && (
          <p className="pcb-hint mt-2">
            <Lightbulb className="size-4 shrink-0 text-[var(--gold)]" aria-hidden />
            <span>
              <span className="text-muted">{B.tryAgain}</span> {issueText(firstIssue, mission, t)}
            </span>
          </p>
        )}
        {!building && result && (
          <div className="realm-rise mt-3 space-y-2">
            <p className={`rounded-xl px-4 py-2.5 text-sm font-medium ${result.pass ? "bg-[var(--success)]/15 text-[var(--success)]" : "bg-[var(--error)]/10"}`}>{result.pass ? B.hit : B.lost}</p>
            <p className="flex items-center gap-2 rounded-xl bg-black/25 px-4 py-2.5 text-xl" lang="ja">
              {modelText}
              {canSpeak && <SpeakButton text={modelText} lang="ja" label={G.speak} />}
            </p>
            {result.pass &&
              result.issues.map((i, k) => (
                <p key={k} className="rounded-lg bg-white/5 px-3 py-2 text-sm text-muted">
                  {issueText(i, mission, t)}
                </p>
              ))}
            {phase === "hit" && played.filter((p) => p.particle !== "は").length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  setPhase("combo");
                  setComboNote(null);
                }}
                className={`${realmSecondary} w-full`}
              >
                <Swords className="size-4" aria-hidden />
                {fmt(B.comboOffer, { n: ORDER_COMBO })}
              </button>
            )}
            {comboNote && <p className="rounded-xl bg-[var(--gold)]/10 px-4 py-2.5 text-sm">{comboNote}</p>}
          </div>
        )}
      </div>

      {/* The hand. */}
      {building && (
        <>
          <p className="mt-4 flex items-center justify-between gap-2 text-xs text-muted">
            <span>{B.hand}</span>
            <span className="hidden sm:inline">{B.how}</span>
          </p>
          <div className="pcb-hand mt-1.5">
            {hand.nouns
              .filter((id) => !strip.parts.some((p) => p.noun === id))
              .map((id) => {
                const n = nounById(id)!;
                const Icon = ICON[n.kind];
                return (
                  <button key={id} type="button" onClick={() => playNoun(id)} className="pcb-card pcb-card--noun" aria-label={`${n.surface} · ${n.meaningEn}`}>
                    <Icon className="size-6 opacity-70" aria-hidden />
                    <Jp text={n.surface} kana={n.kana} reading={reading} className="text-xl" />
                    <span className="text-[0.7rem] opacity-70">{n.meaningEn}</span>
                  </button>
                );
              })}
            {hand.particles.map((p) => (
              <button key={p} type="button" onClick={() => playParticle(p)} disabled={strip.parts.length === 0} className="pcb-card pcb-card--particle" aria-label={p}>
                <Jp text={p} reading={reading} particle className="text-2xl" />
              </button>
            ))}
            {hand.verbs
              .filter((f) => !strip.verb || formKey(f) !== formKey(strip.verb))
              .map((f) => (
                <button key={formKey(f)} type="button" onClick={() => playVerb(f)} className="pcb-card pcb-card--verb" aria-label={verbSurface({ verb: mission.verb, form: f }).surface}>
                  <Swords className="size-5 opacity-60" aria-hidden />
                  <VerbText verb={mission.verb} form={f} reading={reading} className="text-lg" />
                </button>
              ))}
          </div>
          <p className="mt-1.5 text-xs text-muted sm:hidden">{B.how}</p>
        </>
      )}

      {/* Bottom bar: Hint on the left, Attack at the bottom right. */}
      <div className="mt-4 flex items-center justify-end gap-2">
        {building && !hint && tries === 0 && (
          <button type="button" onClick={() => setHint(true)} className={`${realmGhost} mr-auto`}>
            <Lightbulb className="size-4" aria-hidden />
            {B.hint}
          </button>
        )}
        {done ? (
          <button type="button" onClick={() => onNext(tries === 1 && !!result?.pass)} className="pcb-attack" autoFocus>
            {last ? B.finish : B.next}
          </button>
        ) : (
          <button type="button" onClick={() => void attack()} disabled={!canAttack} className="pcb-attack">
            <Swords className="size-6" aria-hidden />
            {B.attack}
          </button>
        )}
      </div>
    </div>
  );
}

function VerbText({ verb, form, reading, className = "" }: { verb: string; form: VerbForm; reading: Reading; className?: string }) {
  const v = verbSurface({ verb, form });
  return <Jp text={v.surface} kana={v.kana} reading={reading} className={className} />;
}

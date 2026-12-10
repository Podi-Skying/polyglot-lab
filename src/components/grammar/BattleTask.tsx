"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Crown, Lightbulb, RotateCcw, Swords, Trash2 } from "lucide-react";
import { fmt } from "@/i18n";
import { SpeakButton } from "@/components/game/SayButton";
import { realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { CHAPTER_PARTICLES, nounById, verbById, type MissionDef } from "@/data/japanese";
import type { SwappedMission } from "@/lib/japanese/missionSwap";
import { canonical, checkSentence, PARTICLES, renderSentence, seededShuffle, verbSurface, type CheckResult, type Assembly, type Part, type Particle, type VerbForm } from "@/lib/japanese/sentence";
import { assemble, damageFor, isNewOrder, ORDER_COMBO, type Field } from "@/lib/japanese/battle";
import type { MistakeCategory } from "@/types";
import type { AnswerRecord } from "./MissionTask";
import { Jp, type Reading } from "./Jp";
import { hintText, issueText } from "./text";
import { useQuizText } from "./useQuizText";

/** Inside a battle: Japanese and English only (quiz rule). */
const B = {
  topicSlot: "Topic slot",
  topicHint: "A card here wears は",
  middle: "Free zone · any order",
  middleEmpty: "Tap a noun card to play it here",
  verbSlot: "Verb",
  hand: "Your noun cards",
  badges: "Particle badge for",
  toTopic: "To topic slot",
  toMiddle: "Back to free zone",
  remove: "Back to hand",
  left: "Move left",
  right: "Move right",
  attack: "Attack",
  hint: "Hint",
  hit: "Hit! The sentence works.",
  fizzle: "Fizzle! The sentence didn't hold. Fix the glowing card and attack again.",
  lost: "The guardian blocked it. Here is a sentence that works:",
  comboOffer: "Free-order combo: swap the free-zone cards into another order and attack again (+{n}).",
  comboTry: "Combo attack",
  comboHit: "Free-order combo! Same meaning, new order (+{n}).",
  comboMiss: "That order changed something else. The combo didn't land, but the hit counts.",
  comboNeedsOrder: "Change the order first.",
  next: "Next guardian",
  finish: "See the result",
  modelAnswer: "A sentence that works",
  verbForm: "Charge the verb",
} as const;

const categoryOf = (r: CheckResult): MistakeCategory => (r.issues.find((i) => i.level !== "natural")?.code === "register" ? "natural_expression" : "grammar");

/**
 * One guardian in the particle card battle: the sentence-mission checker in a battlefield of three slots
 * (topic は | free zone | verb). A sentence that says what the guardian asks is a hit; a wrong badge is a
 * fizzle that lights up the card, says why, and lets the learner fix it (one retry, then the model answer).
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
  const [field, setField] = useState<Field>({ topic: null, middle: [] });
  const [form, setForm] = useState<Partial<VerbForm>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState(false);
  const [tries, setTries] = useState(0);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [phase, setPhase] = useState<"build" | "fizzle" | "hit" | "lost" | "combo" | "comboDone">("build");
  const [played, setPlayed] = useState<Part[]>([]);
  const [comboNote, setComboNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const verb = verbById(mission.verb)!;
  const model = canonical(mission);
  const modelText = renderSentence(model);
  const hand = useMemo(
    () => seededShuffle([...new Set([...Object.values(mission.roles), ...mission.distractors, "watashi"])], mission.id).filter((id) => nounById(id)),
    [mission],
  );
  const complete = form.polarity && form.tense && form.politeness;
  const assembly: Assembly | null = complete ? assemble(field, mission.verb, form as VerbForm) : null;
  const editable = phase === "build" || phase === "combo";
  const cardsEditable = phase === "build";
  const badges = PARTICLES.filter((p) => CHAPTER_PARTICLES[mission.chapter].includes(p));
  const wrongNouns = new Set(phase === "fizzle" && result ? result.issues.filter((i) => i.level !== "natural" && i.noun).map((i) => i.noun!) : []);

  const attack = async () => {
    if (!assembly || busy || (!field.topic && field.middle.length === 0)) return;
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
      setPlayed(field.middle);
      setPhase("hit");
      onHit(damageFor(true, n), "hit");
    } else setPhase(n >= 2 ? "lost" : "fizzle");
    setBusy(false);
  };

  const comboAttack = () => {
    if (!assembly) return;
    if (!isNewOrder(played, field.middle)) {
      setComboNote(B.comboNeedsOrder);
      return;
    }
    const r = checkSentence(assembly, mission);
    setPhase("comboDone");
    // Only a clean sentence: moving the topic out of first place is allowed, but it isn't a combo.
    if (r.verdict === "correct") {
      setComboNote(fmt(B.comboHit, { n: ORDER_COMBO }));
      onHit(ORDER_COMBO, "combo");
    } else setComboNote(B.comboMiss);
  };

  /* ---- the field ---- */
  const play = (noun: string) => {
    if (!cardsEditable) return;
    setField((f) => ({ ...f, middle: [...f.middle, { noun, particle: "" }] }));
    setSelected(field.middle.length);
  };
  const setBadge = (i: number, particle: Particle) => setField((f) => ({ ...f, middle: f.middle.map((p, j) => (j === i ? { ...p, particle } : p)) }));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= field.middle.length) return;
    setField((f) => {
      const m = [...f.middle];
      [m[i], m[j]] = [m[j], m[i]];
      return { ...f, middle: m };
    });
    setSelected(j);
  };
  const toTopic = (i: number) =>
    setField((f) => ({ topic: f.middle[i].noun, middle: [...f.middle.filter((_, j) => j !== i), ...(f.topic ? [{ noun: f.topic, particle: "" as Particle }] : [])] }));
  const topicBack = () => setField((f) => (f.topic ? { topic: null, middle: [...f.middle, { noun: f.topic, particle: "" }] } : f));
  const removeCard = (i: number) => {
    setField((f) => ({ ...f, middle: f.middle.filter((_, j) => j !== i) }));
    setSelected(null);
  };
  const vs = verbSurface({ verb: mission.verb, form: { polarity: form.polarity ?? "positive", tense: form.tense ?? "nonpast", politeness: form.politeness ?? "plain" } });

  const card = (noun: string, particle: string, opts: { selected?: boolean; wrong?: boolean; topic?: boolean }) => {
    const n = nounById(noun)!;
    return (
      <span className={`pcb-card ${opts.selected ? "pcb-card--selected" : ""} ${opts.wrong ? "pcb-card--wrong" : ""} ${opts.topic ? "pcb-card--topic" : ""}`}>
        <Jp text={n.surface} kana={n.kana} reading={reading} className="text-xl" />
        <span className="pcb-badge" data-empty={!particle || undefined}>
          <Jp text={particle || "·"} reading={reading} particle={!!particle} placeholder={!particle} />
        </span>
      </span>
    );
  };

  return (
    <div>
      {/* The guardian's demand. */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="rounded-full bg-white/5 px-3 py-1 text-muted">{fmt(G.talkingTo, { who: G.listeners[mission.listener] })}</span>
      </div>
      <p className="mt-2 text-xl leading-relaxed font-semibold">{mission.sayEn}</p>
      {!!(mission as SwappedMission).uses?.length && (
        <p className="mt-1 text-xs text-[var(--gold)]/80">
          your words: <span lang="ja">{(mission as SwappedMission).uses!.map((id) => nounById(id)?.surface).join("、")}</span>
        </p>
      )}
      {hint && phase === "build" && (
        <ul className="mt-3 space-y-1 rounded-xl bg-[var(--primary)]/10 px-4 py-3 text-sm">
          {hintText(mission, t).map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}

      {/* The battlefield: topic | free zone | verb. */}
      <div className={`pcb-field mt-4 ${phase === "fizzle" || phase === "lost" ? "realm-hit" : ""}`}>
        <div className="pcb-slot pcb-slot--topic">
          <p className="pcb-label">{B.topicSlot}</p>
          {field.topic ? (
            <button type="button" disabled={!cardsEditable} onClick={topicBack} title={B.toMiddle} aria-label={`${nounById(field.topic)?.surface}は · ${B.toMiddle}`}>
              {card(field.topic, "は", { topic: true, wrong: wrongNouns.has(field.topic) })}
            </button>
          ) : (
            <p className="pcb-empty">{B.topicHint}</p>
          )}
        </div>
        <div className="pcb-slot pcb-slot--middle">
          <p className="pcb-label">{B.middle}</p>
          <div className="flex flex-wrap items-end gap-2">
            {field.middle.length === 0 && <p className="pcb-empty">{B.middleEmpty}</p>}
            {field.middle.map((p, i) => (
              <button
                key={`${p.noun}-${i}`}
                type="button"
                disabled={!editable}
                onClick={() => setSelected(selected === i ? null : i)}
                aria-pressed={selected === i}
                aria-label={`${nounById(p.noun)?.surface}${p.particle}`}
              >
                {card(p.noun, p.particle, { selected: selected === i, wrong: wrongNouns.has(p.noun) })}
              </button>
            ))}
          </div>
        </div>
        <div className="pcb-slot pcb-slot--verb">
          <p className="pcb-label">{B.verbSlot}</p>
          <span className="pcb-card pcb-card--verb">
            <Jp text={vs.surface} kana={vs.kana} reading={reading} className={`text-xl ${complete ? "" : "text-text/60"}`} />
          </span>
        </div>
      </div>

      {/* The selected card: its badge, its place. */}
      {selected !== null && editable && field.middle[selected] && (
        <div className="realm-rise mt-3 rounded-2xl bg-black/30 p-3">
          {cardsEditable && (
            <>
              <p className="text-xs text-muted">{B.badges} <span lang="ja">{nounById(field.middle[selected].noun)?.surface}</span></p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {badges.map((pt) => (
                  <button
                    key={pt || "none"}
                    type="button"
                    onClick={() => setBadge(selected, pt)}
                    aria-pressed={field.middle[selected].particle === pt}
                    aria-label={pt || G.noParticle}
                    className={`pcb-badge-pick ${field.middle[selected].particle === pt ? "pcb-badge-pick--on" : ""}`}
                  >
                    <span lang="ja">{pt || G.noParticle}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="mt-2 flex flex-wrap gap-1">
            <button type="button" onClick={() => move(selected, -1)} disabled={selected === 0} className={realmGhost}>
              <ArrowLeft className="size-4" aria-hidden />
              {B.left}
            </button>
            <button type="button" onClick={() => move(selected, 1)} disabled={selected === field.middle.length - 1} className={realmGhost}>
              <ArrowRight className="size-4" aria-hidden />
              {B.right}
            </button>
            {cardsEditable && (
              <>
                <button type="button" onClick={() => toTopic(selected)} className={realmGhost}>
                  <Crown className="size-4" aria-hidden />
                  {B.toTopic}
                </button>
                <button type="button" onClick={() => removeCard(selected)} className={realmGhost}>
                  <Trash2 className="size-4" aria-hidden />
                  {B.remove}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {phase === "build" && (
        <>
          <p className="mt-4 text-xs text-muted">{B.hand}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {hand
              .filter((id) => id !== field.topic && !field.middle.some((p) => p.noun === id))
              .map((id) => {
                const n = nounById(id)!;
                return (
                  <button key={id} type="button" onClick={() => play(id)} className="pcb-hand" aria-label={`${n.surface} · ${n.meaningEn}`}>
                    <Jp text={n.surface} kana={n.kana} reading={reading} className="text-lg" />
                    <span className="text-xs text-muted">{n.meaningEn}</span>
                  </button>
                );
              })}
          </div>

          <p className="mt-4 text-xs text-muted">
            {B.verbForm} · <span lang="ja">{verb.dict}</span> {verb.meaningEn}
          </p>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            <Dim label={G.dims.polarity} value={form.polarity} options={["positive", "negative"] as const} names={G.polarity} onPick={(polarity) => setForm((f) => ({ ...f, polarity }))} />
            <Dim label={G.dims.tense} value={form.tense} options={["nonpast", "past"] as const} names={G.tense} onPick={(tense) => setForm((f) => ({ ...f, tense }))} />
            <Dim label={G.dims.politeness} value={form.politeness} options={["plain", "polite"] as const} names={G.politeness} onPick={(politeness) => setForm((f) => ({ ...f, politeness }))} />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={() => void attack()} disabled={!assembly || (!field.topic && field.middle.length === 0) || busy} className={`${realmPrimary} flex-1`}>
              <Swords className="size-5" aria-hidden />
              {B.attack}
            </button>
            {!hint && tries === 0 && (
              <button type="button" onClick={() => setHint(true)} className={realmGhost}>
                <Lightbulb className="size-4" aria-hidden />
                {B.hint}
              </button>
            )}
          </div>
        </>
      )}

      {result && phase !== "build" && (
        <div className="realm-rise mt-5" aria-live="polite">
          <p className={`rounded-xl px-4 py-3 text-sm font-medium ${result.pass ? "bg-[var(--success)]/15 text-[var(--success)]" : "bg-[var(--error)]/10"}`}>
            {result.pass ? B.hit : phase === "lost" ? B.lost : B.fizzle}
          </p>
          {!result.pass && (
            <ul className="mt-2 space-y-1.5 text-sm">
              {result.issues
                .filter((i) => i.level !== "natural")
                .map((i, k) => (
                  <li key={k} className="rounded-lg bg-[var(--error)]/10 px-3 py-2">
                    {issueText(i, mission, t)}
                  </li>
                ))}
            </ul>
          )}
          {result.pass && result.issues.length > 0 && (
            <ul className="mt-2 space-y-1.5 text-sm">
              {result.issues.map((i, k) => (
                <li key={k} className="rounded-lg bg-white/5 px-3 py-2 text-muted">
                  {issueText(i, mission, t)}
                </li>
              ))}
            </ul>
          )}

          {phase === "fizzle" && (
            <button type="button" onClick={() => setPhase("build")} className={`${realmSecondary} mt-3 w-full`}>
              <RotateCcw className="size-4" aria-hidden />
              {G.retry}
            </button>
          )}

          {(phase === "lost" || result.pass) && (
            <div className="mt-3 rounded-xl bg-black/25 p-3">
              <p className="text-xs text-muted">{B.modelAnswer}</p>
              <p className="mt-1 flex items-center gap-2 text-xl" lang="ja">
                {modelText}
                {canSpeak && <SpeakButton text={modelText} lang="ja" label={G.speak} />}
              </p>
            </div>
          )}

          {phase === "hit" && played.length >= 2 && (
            <div className="mt-3 rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/10 p-3 text-sm">
              <p>{fmt(B.comboOffer, { n: ORDER_COMBO })}</p>
              <button type="button" onClick={() => { setPhase("combo"); setSelected(0); setComboNote(null); }} className={`${realmSecondary} mt-2 w-full`}>
                <Swords className="size-4" aria-hidden />
                {B.comboTry}
              </button>
            </div>
          )}
          {phase === "combo" && (
            <div className="mt-3 space-y-2">
              {comboNote && <p className="text-sm text-muted">{comboNote}</p>}
              <button type="button" onClick={comboAttack} className={`${realmPrimary} w-full`}>
                <Swords className="size-5" aria-hidden />
                {B.attack}
              </button>
            </div>
          )}
          {phase === "comboDone" && comboNote && <p className="mt-3 rounded-xl bg-[var(--gold)]/10 px-4 py-3 text-sm">{comboNote}</p>}

          {(phase === "hit" || phase === "lost" || phase === "combo" || phase === "comboDone") && (
            <button type="button" onClick={() => onNext(tries === 1 && result.pass)} className={`${phase === "combo" ? realmGhost : realmPrimary} mt-3 w-full`}>
              {last ? B.finish : B.next}
            </button>
          )}
        </div>
      )}
    </div>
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

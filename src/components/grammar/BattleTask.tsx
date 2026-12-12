"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { BookOpen, ChevronsRight, CircleDot, Package, PawPrint, Clock, CupSoda, Film, Landmark, Languages, Lightbulb, Mail, Search, Shirt, Snowflake, Sparkles, Swords, TrainFront, User, Users, Utensils, X, type LucideIcon } from "lucide-react";
import { fmt } from "@/i18n";
import { SpeakButton } from "@/components/game/SayButton";
import { art } from "@/components/game/Art";
import { frame, JbPanel } from "./jaBattleUi";
import { nounById, type MissionDef, type NounDef } from "@/data/japanese";
import type { SwappedMission } from "@/lib/japanese/missionSwap";
import { canonical, checkSentence, renderSentence, verbSurface, type CheckResult, type Part, type Particle, type VerbForm } from "@/lib/japanese/sentence";
import { assemble, damageFor, dealHand, isNewOrder, nounOf, particleOf, without, type CardKey, type Strip } from "@/lib/japanese/battle";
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
  deck: "Deck: {n} cards",
  discard: "Discard pile: {n} cards",
  attack: "Attack",
  hint: "Hint",
  removeCard: "Take back {w}",
  removeParticle: "Take {p} off",
  hit: "Hit! The sentence works.",
  tryAgain: "Fizzle. Fix it and attack again:",
  lost: "Blocked. A sentence that works:",
  comboOffer: "Combo: swap two nouns in the sentence and attack again (+{n}).",
  comboOfferDown: "Combo: swap two nouns in the sentence and attack again.",
  comboHit: "Free-order combo! Same meaning, new order (+{n}).",
  comboHitDown: "Free-order combo! Same meaning, new order.",
  comboMiss: "That order isn't a clean sentence, so no combo. Your hit still counts.",
  comboNeedsOrder: "Swap two nouns first.",
  next: "Next sentence",
  nextFoe: "Next foe",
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
  wear: Shirt,
  statue: Sparkles,
  weather: Snowflake,
  animal: PawPrint,
  thing: Package,
  hole: CircleDot,
};

/** Nouns that have a painted picture (public/art/jb-icon-<id>.webp); the rest keep the line icon. */
const JB_ICONS = new Set<string>([
  "watashi", "tomodachi", "haha", "sensei", "kinou", "kyou", "ashita", "maiasa", "shichiji", "nichiyoubi", "gakkou", "toshokan",
  "eki", "ie", "kouen", "sushi", "pan", "mizu", "koohii", "hon", "tegami", "eiga", "nihongo", "densha", "basu",
]);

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
  foeDown,
  held,
  fresh,
  inked,
  onBlocked,
  comboDamage,
  autoHint,
  piles,
  index,
}: {
  mission: MissionDef;
  /** "1 / 5", shown on the mission scroll. */
  index: string;
  reading: Reading;
  canSpeak: boolean;
  onAnswer: (r: AnswerRecord) => Promise<void>;
  /** Damage dealt (a hit, or the order combo). */
  onHit: (damage: number, kind: "hit" | "combo") => void;
  /** Done with this foe's sentence: whether it was right the first time, and the cards it used (to discard). */
  onNext: (firstTry: boolean, played: Part[]) => void;
  last: boolean;
  /** The foe is at 0 HP: Next brings out the next one, and a combo has nothing left to hit. */
  foeDown: boolean;
  /** The noun and particle cards in hand (they carry over between foes). */
  held: CardKey[];
  /** The cards just drawn for this foe (they slide in). */
  fresh: CardKey[];
  /** How many cards are left in the deck and the discard pile. */
  piles: { draw: number; discard: number };
  /** The Silent Book has blotted out the pictures: noun cards show only the word. */
  inked: boolean;
  /** The sentence was missed twice: the foe strikes back. */
  onBlocked: () => void;
  /** Damage of a free-order combo (the Brush boon doubles it). */
  comboDamage: number;
  /** The Insight boon: the hint opens by itself after the first fizzle. */
  autoHint: boolean;
}) {
  const t = useQuizText();
  const G = t.grammar;
  const verbHand = useMemo(() => dealHand(mission).verbs, [mission]);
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
      setComboNote(foeDown ? B.comboHitDown : fmt(B.comboHit, { n: comboDamage }));
      onHit(comboDamage, "combo");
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
    } else if (n === 1 && autoHint) setHint(true);
    else if (n >= 2) {
      setPhase("lost");
      onBlocked();
    }
    setBusy(false);
  };

  const canAttack = !!assembly && !busy && (building || phase === "combo");
  const done = phase === "hit" || phase === "lost" || phase === "comboDone";

  const fanOf = (i: number, n: number) => ({ "--rot": `${(i - (n - 1) / 2) * 3.2}deg`, "--lift": `${Math.abs(i - (n - 1) / 2) ** 2 * 1.6}px` }) as CSSProperties;
  // The cards still in hand: the held ones minus those on the strip (one card per noun, one per particle pinned).
  const onStrip = strip.parts.flatMap((p) => [`n:${p.noun}`, ...(p.particle ? [`p:${p.particle}`] : [])] as CardKey[]);
  const left = without(held, onStrip);
  const freshLeft = [...fresh];
  const cards = left.map((k, i) => {
    const j = freshLeft.indexOf(k);
    if (j >= 0) freshLeft.splice(j, 1);
    return { k, key: `${k}-${left.slice(0, i).filter((x) => x === k).length}`, drawn: j >= 0 };
  });
  const nouns = cards.filter((c) => nounOf(c.k));
  const particles = cards.filter((c) => particleOf(c.k));
  const verbs = verbHand.filter((f) => !strip.verb || formKey(f) !== formKey(strip.verb));
  const total = nouns.length + particles.length + verbs.length;

  return (
    <>
      {/* Mission scroll, top left over the stage. */}
      <JbPanel className="jb-mission">
        <p className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="jb-title">
            <span lang="ja">任務</span> {index}
          </span>
          <span className="text-xs text-[#cbbfa8]">{fmt(G.talkingTo, { who: G.listeners[mission.listener] })}</span>
        </p>
        <p className="mt-1.5 text-[1.05rem] leading-snug font-semibold">{mission.sayEn}</p>
        {!!(mission as SwappedMission).uses?.length && (
          <p className="mt-1 text-xs text-[var(--gold)]/85">
            your words: <span lang="ja">{(mission as SwappedMission).uses!.map((id) => nounById(id)?.surface).join("、")}</span>
          </p>
        )}
        {hint && building && (
          <ul className="mt-2 space-y-0.5 text-sm text-[#efe6d2]/90">
            {hintText(mission, t).map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        {building && !hint && tries === 0 && (
          <button type="button" onClick={() => setHint(true)} className="jb-pill mt-2.5">
            <Search className="size-4" aria-hidden />
            <span lang="ja">ヒント</span>
            <span className="text-xs opacity-70">Hint</span>
          </button>
        )}
      </JbPanel>

      {/* Feedback: one short line while building, the result card after. */}
      <div className="jb-feedback" aria-live="polite">
        {firstIssue && (
          <JbPanel className="jb-note">
            <p className="flex items-start gap-2 text-sm">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-[var(--gold)]" aria-hidden />
              <span>
                <span className="text-[#cbbfa8]">{B.tryAgain}</span> {issueText(firstIssue, mission, t)}
              </span>
            </p>
          </JbPanel>
        )}
        {!building && result && (
          <JbPanel className="jb-note realm-rise">
            <p className={`text-sm font-semibold ${result.pass ? "text-[#9fe3b0]" : "text-[#f2b8a8]"}`}>{result.pass ? B.hit : B.lost}</p>
            <p className="jb-jp mt-1 flex items-center gap-2 text-xl" lang="ja">
              {modelText}
              {canSpeak && <SpeakButton text={modelText} lang="ja" label={G.speak} />}
            </p>
            {result.pass &&
              result.issues.map((i, k) => (
                <p key={k} className="mt-1 text-xs text-[#cbbfa8]">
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
                className="jb-pill mt-2 w-full justify-center"
              >
                <Swords className="size-4" aria-hidden />
                {foeDown ? B.comboOfferDown : fmt(B.comboOffer, { n: comboDamage })}
              </button>
            )}
            {comboNote && <p className="mt-2 text-sm text-[var(--gold)]">{comboNote}</p>}
          </JbPanel>
        )}
      </div>

      {/* The sentence scroll. */}
      <div className={`jb-strip ${firstIssue || phase === "lost" ? "realm-hit" : ""}`} style={frame("ui-scroll")} role="group" aria-label={B.strip}>
        {strip.parts.length === 0 && !strip.verb && <p className="jb-strip__empty">{B.stripEmpty}</p>}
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
                  className={`jb-tile jb-tile--noun ${selected === i ? "jb-tile--selected" : ""} ${wrong.has(p.noun) ? "jb-tile--wrong" : ""}`}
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
                <button type="button" disabled={!building} onClick={() => clearParticle(i)} className={`jb-tile jb-tile--particle ${wrong.has(p.noun) ? "jb-tile--wrong" : ""}`} aria-label={fmt(B.removeParticle, { p: p.particle })}>
                  <Jp text={p.particle} reading={reading} particle />
                </button>
              )}
            </span>
          );
        })}
        {strip.verb && (
          <button type="button" disabled={!building} onClick={() => changed({ ...strip, verb: null })} className="jb-tile jb-tile--verb" aria-label={verbSurface({ verb: mission.verb, form: strip.verb }).surface}>
            <VerbText verb={mission.verb} form={strip.verb} reading={reading} />
          </button>
        )}
      </div>

      {/* The hand, fanned out like held cards. The English meaning is a tooltip: the picture comes first. */}
      <div className="jb-hand" role="group" aria-label={B.hand}>
        <span className="jb-pile jb-pile--draw" style={{ backgroundImage: `url(${art("card-ja-back")})` }} title={fmt(B.deck, { n: piles.draw })} aria-label={fmt(B.deck, { n: piles.draw })}>
          <span className="jb-pile__n">{piles.draw}</span>
        </span>
        <span className="jb-pile jb-pile--discard" title={fmt(B.discard, { n: piles.discard })} aria-label={fmt(B.discard, { n: piles.discard })}>
          <span className="jb-pile__n">{piles.discard}</span>
        </span>
        {building && (
          <>
            {nouns.map(({ k: card, key, drawn }, k) => {
              const id = nounOf(card)!;
              const n = nounById(id)!;
              const Icon = ICON[n.kind];
              return (
                <button key={key} type="button" onClick={() => playNoun(id)} className={`jb-card jb-card--noun ${drawn ? "jb-card--drawn" : ""}`} style={{ ...fanOf(k, total), "--i": k, backgroundImage: `url(${art("card-ja-noun")})` } as CSSProperties} aria-label={`${n.surface} · ${n.meaningEn}`} title={n.meaningEn}>
                  {inked ? (
                    <span className="jb-card__blot" aria-hidden />
                  ) : JB_ICONS.has(id) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={art(`jb-icon-${id}`)} alt="" aria-hidden draggable={false} className="jb-card__pic" />
                  ) : (
                    <Icon className="size-7 opacity-70" aria-hidden />
                  )}
                  <Jp text={n.surface} kana={n.kana} reading={reading} className="jb-jp text-lg" />
                </button>
              );
            })}
            {particles.map(({ k: card, key, drawn }, k) => {
              const p = particleOf(card)!;
              return (
                <button key={key} type="button" onClick={() => playParticle(p)} disabled={strip.parts.length === 0} className={`jb-card jb-card--particle ${drawn ? "jb-card--drawn" : ""}`} style={{ ...fanOf(nouns.length + k, total), "--i": nouns.length + k, backgroundImage: `url(${art("card-ja-particle")})` } as CSSProperties} aria-label={p}>
                  <Jp text={p} reading={reading} particle className="jb-jp text-3xl" />
                </button>
              );
            })}
            {verbs.map((f, k) => (
              <button key={formKey(f)} type="button" onClick={() => playVerb(f)} className="jb-card jb-card--verb" style={{ ...fanOf(nouns.length + particles.length + k, total), backgroundImage: `url(${art("card-ja-verb")})` }} aria-label={verbSurface({ verb: mission.verb, form: f }).surface}>
                <Sparkles className="size-5 opacity-60" aria-hidden />
                <VerbText verb={mission.verb} form={f} reading={reading} className="jb-jp text-base" />
              </button>
            ))}
          </>
        )}
      </div>

      {/* Attack: the gold badge at the bottom right (Next once the guardian has answered). */}
      <div className="jb-attack-slot">
        {done ? (
          <button type="button" onClick={() => onNext(tries === 1 && !!result?.pass, strip.parts)} className="jb-attack" style={{ backgroundImage: `url(${art("ui-attack")})` }} autoFocus>
            <ChevronsRight className="size-7" aria-hidden />
            <span className="jb-attack__label">{last ? B.finish : foeDown ? B.nextFoe : B.next}</span>
          </button>
        ) : (
          <button type="button" onClick={() => void attack()} disabled={!canAttack} className="jb-attack" style={{ backgroundImage: `url(${art("ui-attack")})` }}>
            <Swords className="size-7" aria-hidden />
            <span className="jb-attack__label">
              <span lang="ja" className="jb-jp">攻撃</span>
              <span className="block text-[0.7rem] font-normal opacity-75">{B.attack}</span>
            </span>
          </button>
        )}
      </div>
    </>
  );
}

function VerbText({ verb, form, reading, className = "" }: { verb: string; form: VerbForm; reading: Reading; className?: string }) {
  const v = verbSurface({ verb, form });
  return <Jp text={v.surface} kana={v.kana} reading={reading} className={className} />;
}

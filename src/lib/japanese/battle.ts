import { CHAPTER_PARTICLES, MISSIONS, nounById, type ChapterDef, type MissionDef } from "@/data/japanese";
import { canonical, seededShuffle, verbSurface, type Assembly, type Part, type Particle, type VerbForm } from "./sentence";

/**
 * The particle card battle (Kai, 2026-12-10): the sentence missions as a fight. The guardian states a
 * situation in English; the learner plays cards from a hand into one sentence strip: noun cards, particle
 * cards that attach to the noun before them, and one verb card (each verb card is one form). The sentence
 * checker (sentence.ts) decides; this file deals the hand and keeps score.
 */

export const HIT = 20;
/** A clean hit fells an ink creature; a hit on the second try only wounds it, so it stays for another sentence. */
export const MINION_HP = HIT;
/** The Silent Book takes two clean hits (or order combos on top of retry hits). */
export const BOSS_HP = HIT * 2;
/** The most sentences one battle asks for: three creatures and the book need five clean hits; four more cover misses. */
export const BATTLE_LIMIT = 9;

/** One foe in the wave: the art it uses and its HP. Each foe has its own HP bar and must fall before the next steps out. */
export interface Foe {
  art: string;
  max: number;
  boss: boolean;
}
export const BATTLE_FOES: readonly Foe[] = [
  { art: "enemy-blot", max: MINION_HP, boss: false },
  { art: "enemy-knot", max: MINION_HP, boss: false },
  { art: "enemy-moth", max: MINION_HP, boss: false },
  { art: "boss-silent-book", max: BOSS_HP, boss: true },
];

/** Where the fight stands: which foe is out and how much HP it has left. */
export interface FoeState {
  at: number;
  hp: number;
}
export const firstFoe = (): FoeState => ({ at: 0, hp: BATTLE_FOES[0].max });
/** Damage lands on the foe that is out; a foe already at 0 takes nothing more. */
export const strike = (s: FoeState, damage: number): FoeState => ({ ...s, hp: Math.max(0, s.hp - damage) });
/** After a sentence: a fallen foe makes way for the next one; a standing foe stays for another sentence. */
export const advanceFoe = (s: FoeState): FoeState => {
  if (s.hp > 0) return s;
  const at = s.at + 1;
  return { at, hp: BATTLE_FOES[at]?.max ?? 0 };
};
/** Every foe in the wave has fallen. */
export const waveCleared = (s: FoeState) => s.at >= BATTLE_FOES.length;

/** Right on the second try: the hint did part of the work. */
export const HIT_RETRY = 10;
/** The same sentence again with two noun cards swapped: Japanese lets them move. */
export const ORDER_COMBO = 10;

/** Damage for a hit: first try, second try, or none. */
export const damageFor = (pass: boolean, tries: number) => (!pass ? 0 : tries <= 1 ? HIT : HIT_RETRY);

/** The sentence strip: noun cards with the particle each wears (or none yet), then the verb card. */
export interface Strip {
  parts: Part[];
  verb: VerbForm | null;
}

export function assemble(strip: Strip, verb: string): Assembly | null {
  return strip.verb && strip.parts.length ? { parts: strip.parts, verb, form: strip.verb } : null;
}

/** A different order of the same cards (at least two, not the order already played). */
export function isNewOrder(before: Part[], now: Part[]): boolean {
  if (before.length < 2 || before.length !== now.length) return false;
  const key = (p: Part) => `${p.noun}${p.particle}`;
  const same = [...before].map(key).sort().join() === [...now].map(key).sort().join();
  return same && before.map(key).join() !== now.map(key).join();
}

export interface Hand {
  nouns: string[];
  /** Particle cards are reusable: one card can be played on several nouns. "" is not a card. */
  particles: Particle[];
  verbs: VerbForm[];
}

const sameForm = (a: VerbForm, b: VerbForm) => a.polarity === b.polarity && a.tense === b.tense && a.politeness === b.politeness;

/**
 * The hand for a guardian: the nouns it needs plus one that doesn't belong (and 私), the particles the model
 * answer uses plus one that doesn't, and the right verb form plus two wrong ones (Kai's mock-up dealt exactly
 * the answer; a card to reject makes it a decision, not a copy).
 */
export function dealHand(m: MissionDef): Hand {
  const model = canonical(m);
  const nouns = seededShuffle([...new Set([...Object.values(m.roles), ...m.distractors.slice(0, 1), "watashi"])], m.id).filter((id) => nounById(id));
  const used = [...new Set(model.parts.map((p) => p.particle).filter((p): p is Particle => p !== ""))];
  const offered = CHAPTER_PARTICLES[m.chapter].filter((p): p is Particle => p !== "" && !used.includes(p as Particle)) as Particle[];
  const extra = seededShuffle(offered, `${m.id}-p`)[0];
  const particles = [...used, ...(extra ? [extra] : [])].sort((a, b) => CHAPTER_PARTICLES[m.chapter].indexOf(a) - CHAPTER_PARTICLES[m.chapter].indexOf(b));
  const right = model.form;
  const flips: VerbForm[] = [
    { ...right, politeness: right.politeness === "polite" ? "plain" : "polite" },
    { ...right, tense: right.tense === "past" ? "nonpast" : "past" },
    { ...right, polarity: right.polarity === "positive" ? "negative" : "positive" },
  ];
  // Wrong forms the chapter has taught: tense and polarity only once the "talk" chapter has started.
  const taught = m.chapter === "talk" ? flips : flips.slice(0, 2);
  const seen = new Set([verbSurface({ verb: m.verb, form: right }).surface]);
  const wrong: VerbForm[] = [];
  for (const f of seededShuffle(taught, `${m.id}-v`)) {
    const s = verbSurface({ verb: m.verb, form: f }).surface;
    if (seen.has(s) || wrong.length >= 2 || sameForm(f, right)) continue;
    seen.add(s);
    wrong.push(f);
  }
  return { nouns, particles, verbs: seededShuffle([right, ...wrong], `${m.id}-f`) };
}

/**
 * The sentences for a battle, in order: missions from the open chapters, at least half from the newest one,
 * mixed. A small pool (only the first chapter open) repeats, never the same mission twice in a row.
 */
export function battleMissions(open: ChapterDef["id"][], random: () => number = Math.random, count = BATTLE_LIMIT): MissionDef[] {
  const shuffle = <T,>(xs: T[]) => {
    const out = [...xs];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  const shuffled = shuffle(MISSIONS.filter((m) => open.includes(m.chapter)));
  if (!shuffled.length) return [];
  const newest = open.filter((c) => c !== "forge").at(-1);
  const fresh = shuffled.filter((m) => m.chapter === newest);
  const rest = shuffled.filter((m) => m.chapter !== newest);
  const take = Math.min(fresh.length, Math.ceil(count / 2));
  const unique = shuffle([...fresh.slice(0, take), ...rest, ...fresh.slice(take)].slice(0, count));
  const out = [...unique];
  while (out.length < count) {
    for (const m of shuffle(unique)) {
      if (out.length >= count) break;
      if (unique.length === 1 || out.at(-1)?.id !== m.id) out.push(m);
    }
  }
  return out;
}

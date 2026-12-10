import { CHAPTER_PARTICLES, MISSIONS, nounById, type ChapterDef, type MissionDef } from "@/data/japanese";
import { canonical, seededShuffle, verbSurface, type Assembly, type Part, type Particle, type VerbForm } from "./sentence";

/**
 * The particle card battle (Kai, 2026-12-10): the sentence missions as a fight. The guardian states a
 * situation in English; the learner plays cards from a hand into one sentence strip: noun cards, particle
 * cards that attach to the noun before them, and one verb card (each verb card is one form). The sentence
 * checker (sentence.ts) decides; this file deals the hand and keeps score.
 */

export const BATTLE_ROUND = 5;
export const HIT = 20;
/** One clean hit fewer than there are sentences: one miss can be made up with order combos. */
export const guardianHp = (sentences: number) => HIT * Math.max(1, sentences - 1);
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

/** The guardians for a battle: missions from the open chapters, at least half from the newest one. */
export function battleMissions(open: ChapterDef["id"][], random: () => number = Math.random): MissionDef[] {
  const pool = MISSIONS.filter((m) => open.includes(m.chapter));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const newest = open.filter((c) => c !== "forge").at(-1);
  const fresh = shuffled.filter((m) => m.chapter === newest);
  const rest = shuffled.filter((m) => m.chapter !== newest);
  const take = Math.min(fresh.length, Math.ceil(BATTLE_ROUND / 2));
  const picked = [...fresh.slice(0, take), ...rest].slice(0, BATTLE_ROUND);
  return picked.length < BATTLE_ROUND ? [...picked, ...fresh.slice(take)].slice(0, BATTLE_ROUND) : picked;
}

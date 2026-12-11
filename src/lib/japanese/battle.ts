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

/* ---------------------------------------------------------------------------------------------------------
 * The deck (docs/CARD_BATTLE_MECHANICS.md 三-2): noun and particle cards live in one deck for the whole battle.
 * The hand holds HAND_SIZE of them and carries over from foe to foe; the cards a sentence used go to the
 * discard pile and the hand refills from the deck (the discard pile is shuffled back when the deck runs out).
 * Verb cards come with each foe (its verb in the right form and wrong ones) and leave with it.
 * Every sentence stays solvable: the cards the model answer needs are drawn first, from the deck or, if they
 * are all in the discard pile, from there, so the learner always sees one sentence that works.
 * --------------------------------------------------------------------------------------------------------- */

/** A card in the deck: "n:<noun id>" or "p:<particle>". */
export type CardKey = `n:${string}` | `p:${Particle}`;
export const HAND_SIZE = 7;

export interface Piles {
  draw: CardKey[];
  hand: CardKey[];
  discard: CardKey[];
}

const nKey = (id: string): CardKey => `n:${id}`;
const pKey = (p: Particle): CardKey => `p:${p}`;
export const nounOf = (k: CardKey) => (k.startsWith("n:") ? k.slice(2) : null);
export const particleOf = (k: CardKey) => (k.startsWith("p:") ? (k.slice(2) as Particle) : null);

/** The cards a mission's model answer uses (one per noun, one per particle it wears). */
export function cardsFor(m: MissionDef): CardKey[] {
  return canonical(m).parts.flatMap((p) => [nKey(p.noun), ...(p.particle ? [pKey(p.particle as Particle)] : [])]);
}

/** Takes one of each key out of a list (a multiset difference). */
export function without(list: CardKey[], take: CardKey[]): CardKey[] {
  const out = [...list];
  for (const k of take) {
    const i = out.indexOf(k);
    if (i >= 0) out.splice(i, 1);
  }
  return out;
}

const shuffleWith = <T,>(xs: T[], random: () => number) => {
  const out = [...xs];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/**
 * The battle's deck: every noun the missions use or offer as a distractor, plus 私; and the particles of the
 * open chapters, は and を three times, the rest twice (several sentences in a row use them).
 */
export function buildDeck(missions: MissionDef[], open: ChapterDef["id"][], random: () => number = Math.random): Piles {
  const nouns = new Set<string>(["watashi"]);
  for (const m of missions) {
    for (const id of [...Object.values(m.roles), ...m.distractors]) if (nounById(id)) nouns.add(id);
  }
  const particles = new Set<Particle>();
  for (const c of open) for (const p of CHAPTER_PARTICLES[c] ?? []) if (p) particles.add(p as Particle);
  for (const m of missions) for (const p of canonical(m).parts) if (p.particle) particles.add(p.particle as Particle);
  const deck: CardKey[] = [...nouns].map(nKey);
  for (const p of particles) for (let i = 0; i < (p === "は" || p === "を" ? 3 : 2); i++) deck.push(pKey(p));
  return { draw: shuffleWith(deck, random), hand: [], discard: [] };
}

/** Draws one card from the top of the deck, shuffling the discard pile back in when the deck is empty. */
function drawOne(p: Piles, random: () => number): Piles {
  let { draw, discard } = p;
  if (!draw.length) {
    draw = shuffleWith(discard, random);
    discard = [];
  }
  if (!draw.length) return p;
  return { draw: draw.slice(1), hand: [...p.hand, draw[0]], discard };
}

/**
 * The hand for the next foe: first the cards its sentence needs that aren't in hand (found in the deck, or
 * the discard pile), then refill to HAND_SIZE from the top of the deck. If the needed cards push the hand
 * past HAND_SIZE, the oldest cards the sentence doesn't need fade back into the discard pile.
 */
export function dealFor(p: Piles, m: MissionDef, random: () => number = Math.random): Piles {
  const need = cardsFor(m);
  let piles: Piles = { draw: [...p.draw], hand: [...p.hand], discard: [...p.discard] };
  for (const k of without(need, piles.hand)) {
    const inDraw = piles.draw.indexOf(k);
    if (inDraw >= 0) {
      piles = { ...piles, draw: piles.draw.filter((_, i) => i !== inDraw), hand: [...piles.hand, k] };
      continue;
    }
    const inDiscard = piles.discard.indexOf(k);
    if (inDiscard >= 0) piles = { ...piles, discard: piles.discard.filter((_, i) => i !== inDiscard), hand: [...piles.hand, k] };
    else piles = { ...piles, hand: [...piles.hand, k] }; // a card the deck never had (a swapped-in word): it joins the hand
  }
  while (piles.hand.length < HAND_SIZE) {
    const next = drawOne(piles, random);
    if (next.hand.length === piles.hand.length) break;
    piles = next;
  }
  if (piles.hand.length > HAND_SIZE) {
    const spare = without(piles.hand, need);
    const drop = spare.slice(0, piles.hand.length - HAND_SIZE);
    piles = { ...piles, hand: without(piles.hand, drop), discard: [...piles.discard, ...drop] };
  }
  return piles;
}

/** After a sentence (hit or not): the cards in it go to the discard pile; the rest of the hand stays. */
export function discardPlayed(p: Piles, played: Part[]): Piles {
  const used = played.flatMap((x) => [nKey(x.noun), ...(x.particle ? [pKey(x.particle as Particle)] : [])]);
  const hand = without(p.hand, used);
  const left = without(p.hand, hand);
  return { ...p, hand, discard: [...p.discard, ...left] };
}

/* ---------------------------------------------------------------------------------------------------------
 * Intent (docs/CARD_BATTLE_MECHANICS.md 三-3): each foe shows what its sentence turns on before you build it,
 * a category, never the answer. Lanterns (三-4): Shiori has three; a sentence missed twice puts one out.
 * The Silent Book's move: it blots out the pictures on the noun cards, so its sentences are read from the words.
 * --------------------------------------------------------------------------------------------------------- */

export type Intent = "with" | "toward" | "place" | "link" | "past" | "not" | "object" | "subject" | "topic";

/** The one thing a sentence turns on, rarest first: と, に／へ, で, の, then the verb form, then を, が, は. */
export function intentOf(m: MissionDef): Intent {
  const model = canonical(m);
  const has = (p: string) => model.parts.some((x) => x.particle === p);
  if (has("と")) return "with";
  if (has("に") || has("へ")) return "toward";
  if (has("で")) return "place";
  if (has("の")) return "link";
  if (model.form.tense === "past") return "past";
  if (model.form.polarity === "negative") return "not";
  if (has("を")) return "object";
  if (has("が")) return "subject";
  return "topic";
}

export const LANTERNS = 3;

/* ---------------------------------------------------------------------------------------------------------
 * After the battle (docs/CARD_BATTLE_MECHANICS.md 三-6): pick one boon for the next battle, or skip. Only a
 * battle where at least half the sentences hit on the first try earns the pick, so it rewards knowing.
 * --------------------------------------------------------------------------------------------------------- */

export type Boon = "lantern" | "insight" | "brush";
export const BOONS: readonly Boon[] = ["lantern", "insight", "brush"];
export const boonEarned = (firsts: number, sentences: number) => sentences > 0 && firsts * 2 >= sentences;
export const isBoon = (x: unknown): x is Boon => typeof x === "string" && (BOONS as readonly string[]).includes(x);

import { MISSIONS, type ChapterDef, type MissionDef } from "@/data/japanese";
import type { Assembly, Part, VerbForm } from "./sentence";

/**
 * The particle card battle (Kai, 2026-12-10): the sentence missions as a fight. The guardian states a
 * situation, the learner lays noun cards with particle badges between the topic slot and the verb, and a
 * sentence that says it is a hit. The sentence checker (sentence.ts) decides; this file only keeps score.
 */

export const BATTLE_ROUND = 5;
export const HIT = 20;
/** One clean hit fewer than there are sentences: one miss can be made up with order combos. */
export const guardianHp = (sentences: number) => HIT * Math.max(1, sentences - 1);
/** Right on the second try: the hint did part of the work. */
export const HIT_RETRY = 10;
/** The same sentence again with the middle cards in another order: Japanese lets them move. */
export const ORDER_COMBO = 10;

/** The battlefield: one topic card (it always wears は), the free middle zone, the verb at the end. */
export interface Field {
  topic: string | null;
  middle: Part[];
}

export function assemble(field: Field, verb: string, form: VerbForm): Assembly {
  return { parts: [...(field.topic ? [{ noun: field.topic, particle: "は" as const }] : []), ...field.middle], verb, form };
}

/** Damage for a hit: first try, second try, or none. */
export const damageFor = (pass: boolean, tries: number) => (!pass ? 0 : tries <= 1 ? HIT : HIT_RETRY);

/** A different order of the same middle cards (at least two cards, not the order already played). */
export function isNewOrder(before: Part[], now: Part[]): boolean {
  if (before.length < 2 || before.length !== now.length) return false;
  const key = (p: Part) => `${p.noun}${p.particle}`;
  const same = [...before].map(key).sort().join() === [...now].map(key).sort().join();
  return same && before.map(key).join() !== now.map(key).join();
}

/** The guardians for a battle: build-able missions from the open chapters, newest chapter first, then shuffled. */
export function battleMissions(open: ChapterDef["id"][], random: () => number = Math.random): MissionDef[] {
  const pool = MISSIONS.filter((m) => open.includes(m.chapter));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  // At least half from the newest open chapter, so the battle practises what is being learned.
  const newest = open.filter((c) => c !== "forge").at(-1);
  const fresh = shuffled.filter((m) => m.chapter === newest);
  const rest = shuffled.filter((m) => m.chapter !== newest);
  const take = Math.min(fresh.length, Math.ceil(BATTLE_ROUND / 2));
  const picked = [...fresh.slice(0, take), ...rest].slice(0, BATTLE_ROUND);
  return picked.length < BATTLE_ROUND ? [...picked, ...fresh.slice(take)].slice(0, BATTLE_ROUND) : picked;
}

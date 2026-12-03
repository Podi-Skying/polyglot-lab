import type { AppSettings, CardAttempt, ProficiencyRecord, ProficiencySource, Vocabulary } from "@/types";
import { CEFR_LEVELS, type CefrLevel, type CefrMatch } from "@/lib/cefr";
import { isClean } from "@/lib/cards/mastery";
import { getDB } from "@/lib/db";

/*
 * Language level, kept apart by source (home page spec v1.0 §2C):
 * - self: what the learner says, with the date they said it
 * - official: an exam result, shown as a past result, never as proof of a whole CEFR level
 * - placement: an estimate computed from re-test answers; nothing is stored, so it can't drift
 * - the Leitner box spread and the RPG level are shown elsewhere and never called a language level
 */

export const recordsFor = (settings: AppSettings, languageId: string, source?: ProficiencySource): ProficiencyRecord[] =>
  (settings.proficiency ?? []).filter((r) => r.languageId === languageId && (!source || r.source === source));

/** Add or replace one record by id. Records from other sources and languages are left as they are. */
export async function saveProficiency(record: Omit<ProficiencyRecord, "updatedAt">): Promise<void> {
  const db = getDB();
  await db.transaction("rw", db.settings, async () => {
    const s = await db.settings.get("app");
    if (!s) return;
    const now = new Date().toISOString();
    const list = (s.proficiency ?? []).filter((r) => r.id !== record.id);
    await db.settings.update("app", { proficiency: [...list, { ...record, updatedAt: now }], updatedAt: now });
  });
}

export async function removeProficiency(id: string): Promise<void> {
  const db = getDB();
  await db.transaction("rw", db.settings, async () => {
    const s = await db.settings.get("app");
    if (!s) return;
    await db.settings.update("app", { proficiency: (s.proficiency ?? []).filter((r) => r.id !== id), updatedAt: new Date().toISOString() });
  });
}

export interface PlacementEstimate {
  /** The highest CEFR band answered well, or null when there isn't enough evidence yet. */
  level: CefrLevel | null;
  /** Re-tested words with a CEFR level. */
  words: number;
  /** Per band: re-tested words and how many were right first time. */
  bands: { level: CefrLevel; tested: number; right: number }[];
  /** Date of the latest re-test answer. */
  lastDate?: string;
}

/** A band counts once this many of its words have been re-tested … */
export const PLACEMENT_MIN_WORDS = 5;
/** … and this share were right first time, with no hint. */
export const PLACEMENT_PASS = 0.7;

/**
 * English placement estimate from re-test answers: each imported card's first answer after the import
 * (as mastery.ts places it), grouped by the word's CEFR level. The estimate is the highest band with
 * enough re-tested words answered right. It describes these words only, so it is labelled an estimate.
 */
export function placementEstimate(vocabulary: Vocabulary[], attempts: CardAttempt[], lookup: ((word: string, pos?: string) => CefrMatch | null) | null): PlacementEstimate {
  const legacy = new Map(vocabulary.filter((v) => v.legacy).map((v) => [v.id, v]));
  const first = new Map<string, CardAttempt>();
  for (const a of [...attempts].sort((x, y) => x.attemptedAt.localeCompare(y.attemptedAt))) {
    const v = legacy.get(a.cardId);
    if (!v || a.attemptedAt < v.legacy!.importedAt || first.has(a.cardId)) continue;
    // An assisted answer doesn't place a card (mastery.ts skips it), so it doesn't count here either.
    if (a.isCorrect && (a.hintUsed || a.answerRevealed)) continue;
    first.set(a.cardId, a);
  }
  const bands = CEFR_LEVELS.map((level) => ({ level, tested: 0, right: 0 }));
  let words = 0;
  let lastDate: string | undefined;
  if (lookup)
    for (const [id, a] of first) {
      const v = legacy.get(id)!;
      const m = lookup(v.word, v.partOfSpeech);
      if (!m) continue;
      const b = bands[CEFR_LEVELS.indexOf(m.level)];
      b.tested++;
      if (isClean(a)) b.right++;
      words++;
      if (!lastDate || a.date > lastDate) lastDate = a.date;
    }
  const passed = bands.filter((b) => b.tested >= PLACEMENT_MIN_WORDS && b.right / b.tested >= PLACEMENT_PASS);
  return { level: passed.at(-1)?.level ?? null, words, bands, lastDate };
}

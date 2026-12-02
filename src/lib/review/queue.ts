import { getDB, type PolyglotDB } from "@/lib/db";
import type { Chunk, LearningUnit, Mistake, ReviewCard, Vocabulary } from "@/types";
import { isUnitReady } from "@/lib/scheduling/units";

export type ReviewItem =
  | { kind: "chunk"; card: ReviewCard; item: Chunk }
  | { kind: "vocabulary"; card: ReviewCard; item: Vocabulary }
  | { kind: "unit"; card: ReviewCard; item: LearningUnit; materialTitle: string }
  | { kind: "mistake"; card: ReviewCard; item: Mistake };

/** Cards due on or before `today`, optionally for one language, oldest due first. */
export async function loadDueCards(today: string, languageId?: string, db: PolyglotDB = getDB()): Promise<ReviewCard[]> {
  const due = await db.reviewCards.where("dueDate").belowOrEqual(today).toArray();
  return due
    .filter((c) => !languageId || c.languageId === languageId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.createdAt.localeCompare(b.createdAt));
}

/** Attach each card's item. Cards whose item is gone or not ready are dropped. */
export async function resolveCards(cards: ReviewCard[], db: PolyglotDB = getDB()): Promise<ReviewItem[]> {
  const ids = (t: ReviewCard["itemType"]) => cards.filter((c) => c.itemType === t).map((c) => c.itemId);
  const [chunks, words, units, mistakes] = await Promise.all([
    db.chunks.bulkGet(ids("chunk")),
    db.vocabulary.bulkGet(ids("vocabulary")),
    db.learningUnits.bulkGet(ids("unit")),
    db.mistakes.bulkGet(ids("mistake")),
  ]);
  const materials = await db.materials.bulkGet([...new Set(units.filter(Boolean).map((u) => u!.materialId))]);
  const titles = new Map(materials.filter(Boolean).map((m) => [m!.id, m!.title]));
  const maps = {
    chunk: new Map(chunks.filter(Boolean).map((x) => [x!.id, x!])),
    vocabulary: new Map(words.filter(Boolean).map((x) => [x!.id, x!])),
    unit: new Map(units.filter(Boolean).map((x) => [x!.id, x!])),
    mistake: new Map(mistakes.filter(Boolean).map((x) => [x!.id, x!])),
  };

  const out: ReviewItem[] = [];
  for (const card of cards) {
    if (card.itemType === "chunk") {
      const item = maps.chunk.get(card.itemId);
      if (item) out.push({ kind: "chunk", card, item });
    } else if (card.itemType === "vocabulary") {
      const item = maps.vocabulary.get(card.itemId);
      if (item) out.push({ kind: "vocabulary", card, item });
    } else if (card.itemType === "unit") {
      const item = maps.unit.get(card.itemId);
      if (item && isUnitReady(item)) out.push({ kind: "unit", card, item, materialTitle: titles.get(item.materialId) ?? "" });
    } else {
      const item = maps.mistake.get(card.itemId);
      if (item && !item.resolved) out.push({ kind: "mistake", card, item });
    }
  }
  return out;
}

/** Interleave item types so a session doesn't feel like one long list (PRD: interleaving). */
export function interleave(items: ReviewItem[]): ReviewItem[] {
  const buckets = new Map<string, ReviewItem[]>();
  for (const it of items) buckets.set(it.kind, [...(buckets.get(it.kind) ?? []), it]);
  const lists = [...buckets.values()];
  const out: ReviewItem[] = [];
  for (let i = 0; out.length < items.length; i++) {
    for (const l of lists) if (l[i]) out.push(l[i]);
  }
  return out;
}

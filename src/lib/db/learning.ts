import { getDB, type PolyglotDB } from "./index";
import type {
  ActivityType,
  Chunk,
  LearningActivity,
  LearningUnit,
  Material,
  Mistake,
  ReviewCard,
  ReviewGrade,
  ReviewItemType,
  Vocabulary,
} from "@/types";
import { newId } from "@/lib/id";
import { applyReview } from "@/lib/scheduling/srs";
import { LEITNER_DAYS, masteryFor } from "@/lib/cards/mastery";
import { deriveUnitStatus, isUnitReady } from "@/lib/scheduling/units";
import type { CourseFrame } from "@/data/courses";
import { scoreRecall } from "@/lib/evidence/recall";

const nowIso = () => new Date().toISOString();

/* ------------------------------ review cards ------------------------------ */

export async function getCard(itemType: ReviewItemType, itemId: string, db: PolyglotDB = getDB()) {
  return db.reviewCards.where("[itemType+itemId]").equals([itemType, itemId]).first();
}

/** Create the item's review card if it has none. New cards are due today (first review: same day). */
export async function ensureCard(
  itemType: ReviewItemType,
  itemId: string,
  languageId: string,
  today: string,
  db: PolyglotDB = getDB(),
): Promise<ReviewCard> {
  const existing = await getCard(itemType, itemId, db);
  if (existing) {
    if (existing.languageId !== languageId) await db.reviewCards.update(existing.id, { languageId });
    return { ...existing, languageId };
  }
  const card: ReviewCard = {
    id: newId(),
    itemType,
    itemId,
    languageId,
    step: 0,
    intervalDays: 0,
    dueDate: today,
    reviewCount: 0,
    lapses: 0,
    createdAt: nowIso(),
  };
  await db.reviewCards.add(card);
  return card;
}

export async function removeCard(itemType: ReviewItemType, itemId: string, db: PolyglotDB = getDB()) {
  const card = await getCard(itemType, itemId, db);
  if (!card) return;
  await db.reviewLogs.where("cardId").equals(card.id).delete();
  await db.reviewCards.delete(card.id);
}

/**
 * Keep a word card's review date on its Leitner level (lib/cards/mastery.ts),
 * whichever screen the answer came from. An imported card waiting for its
 * re-test has no review card yet, so 800 old words never flood the review queue.
 * Callers run this inside a transaction that covers vocabulary, cardAttempts,
 * reviewCards and reviewLogs.
 */
export async function syncLeitnerDue(vocabId: string, today: string, db: PolyglotDB = getDB()) {
  const v = await db.vocabulary.get(vocabId);
  if (!v) return;
  const rc = await getCard("vocabulary", vocabId, db);
  const [attempts, logs] = await Promise.all([db.cardAttempts.where("cardId").equals(vocabId).toArray(), rc ? db.reviewLogs.where("cardId").equals(rc.id).toArray() : []]);
  const m = masteryFor(attempts, logs, { start: v.createdAt.slice(0, 10), legacy: v.legacy });
  if (m.needsPlacement) return;
  const card = rc ?? (await ensureCard("vocabulary", vocabId, v.languageId, today, db));
  // Missed last time: practise again today.
  const dueDate = m.shaky ? today : m.nextDue;
  await db.reviewCards.update(card.id, { dueDate, intervalDays: LEITNER_DAYS[m.level], step: m.level - 1 });
}

/** Grade a card, log it, and keep a unit's derived status in sync. */
export async function reviewCard(
  cardId: string,
  grade: ReviewGrade,
  today: string,
  ladder: number[],
  db: PolyglotDB = getDB(),
): Promise<ReviewCard | undefined> {
  return db.transaction("rw", [db.reviewCards, db.reviewLogs, db.learningUnits, db.learningActivities, db.materials, db.vocabulary, db.cardAttempts], async () => {
    const card = await db.reviewCards.get(cardId);
    if (!card) return undefined;
    const next = applyReview(card, grade, today, ladder);
    await db.reviewCards.put(next);
    await db.reviewLogs.add({
      id: newId(),
      cardId: card.id,
      itemType: card.itemType,
      itemId: card.itemId,
      languageId: card.languageId,
      grade,
      date: today,
      prevIntervalDays: card.intervalDays,
      nextIntervalDays: next.intervalDays,
      reviewedAt: nowIso(),
    });
    if (card.itemType === "unit") await recomputeUnitStatus(card.itemId, db);
    if (card.itemType === "vocabulary") {
      await syncLeitnerDue(card.itemId, today, db);
      return (await db.reviewCards.get(card.id)) ?? next;
    }
    return next;
  });
}

/* --------------------------------- chunks --------------------------------- */

export async function saveChunk(
  input: Omit<Chunk, "id" | "createdAt" | "updatedAt"> & { id?: string },
  today: string,
  db: PolyglotDB = getDB(),
): Promise<string> {
  const now = nowIso();
  const id = input.id ?? newId();
  await db.transaction("rw", db.chunks, db.reviewCards, async () => {
    const prev = input.id ? await db.chunks.get(input.id) : undefined;
    await db.chunks.put({ ...input, id, createdAt: prev?.createdAt ?? now, updatedAt: now });
    await ensureCard("chunk", id, input.languageId, today, db);
  });
  return id;
}

export async function deleteChunk(id: string, db: PolyglotDB = getDB()) {
  await db.transaction("rw", db.chunks, db.reviewCards, db.reviewLogs, async () => {
    await db.chunks.delete(id);
    await removeCard("chunk", id, db);
  });
}

/* ------------------------------- vocabulary ------------------------------- */

export async function saveVocabulary(
  input: Omit<Vocabulary, "id" | "createdAt" | "updatedAt"> & { id?: string },
  today: string,
  db: PolyglotDB = getDB(),
): Promise<string> {
  const now = nowIso();
  const id = input.id ?? newId();
  await db.transaction("rw", db.vocabulary, db.reviewCards, async () => {
    const prev = input.id ? await db.vocabulary.get(input.id) : undefined;
    await db.vocabulary.put({ ...input, id, createdAt: prev?.createdAt ?? now, updatedAt: now });
    await ensureCard("vocabulary", id, input.languageId, today, db);
  });
  return id;
}

export async function deleteVocabulary(id: string, db: PolyglotDB = getDB()) {
  await db.transaction("rw", db.vocabulary, db.reviewCards, db.reviewLogs, async () => {
    await db.vocabulary.delete(id);
    await removeCard("vocabulary", id, db);
  });
}

/* ------------------------------ mistake bank ------------------------------ */

export async function saveMistake(
  input: Omit<Mistake, "id" | "createdAt" | "resolved"> & { id?: string; resolved?: boolean },
  today: string,
  db: PolyglotDB = getDB(),
): Promise<string> {
  const id = input.id ?? newId();
  await db.transaction("rw", db.mistakes, db.reviewCards, db.reviewLogs, async () => {
    const prev = input.id ? await db.mistakes.get(input.id) : undefined;
    const resolved = input.resolved ?? prev?.resolved ?? false;
    await db.mistakes.put({ ...input, id, resolved, createdAt: prev?.createdAt ?? nowIso() });
    if (resolved) await removeCard("mistake", id, db);
    else await ensureCard("mistake", id, input.languageId, today, db);
  });
  return id;
}

/** Resolved mistakes leave the review queue; reopening puts them back, due today. */
export async function setMistakeResolved(mistake: Mistake, resolved: boolean, today: string) {
  await saveMistake({ ...mistake, resolved }, today);
}

export async function deleteMistake(id: string, db: PolyglotDB = getDB()) {
  await db.transaction("rw", db.mistakes, db.reviewCards, db.reviewLogs, async () => {
    await db.mistakes.delete(id);
    await removeCard("mistake", id, db);
  });
}

/* -------------------------------- materials ------------------------------- */

export async function saveMaterial(
  input: Omit<Material, "id" | "createdAt" | "updatedAt"> & { id?: string },
  db: PolyglotDB = getDB(),
): Promise<string> {
  const now = nowIso();
  const id = input.id ?? newId();
  await db.transaction("rw", db.materials, db.learningUnits, db.reviewCards, async () => {
    const prev = input.id ? await db.materials.get(input.id) : undefined;
    await db.materials.put({ ...input, id, createdAt: prev?.createdAt ?? now, updatedAt: now });
    // Keep units and their review cards in the material's language.
    if (prev && prev.languageId !== input.languageId) {
      const units = await db.learningUnits.where("materialId").equals(id).toArray();
      await db.learningUnits.bulkPut(units.map((u) => ({ ...u, languageId: input.languageId })));
      for (const u of units) {
        const card = await db.reviewCards.where("[itemType+itemId]").equals(["unit", u.id]).first();
        if (card) await db.reviewCards.update(card.id, { languageId: input.languageId });
      }
    }
  });
  return id;
}

export async function updateMaterial(id: string, changes: Partial<Material>, db: PolyglotDB = getDB()) {
  await db.materials.update(id, { ...changes, updatedAt: nowIso() });
}

/** Delete a material with its units, activities and unit review cards. Linked chunks/words/mistakes are kept and unlinked. */
export async function deleteMaterial(id: string, db: PolyglotDB = getDB()) {
  await db.transaction(
    "rw",
    [db.materials, db.learningUnits, db.learningActivities, db.reviewCards, db.reviewLogs, db.chunks, db.vocabulary, db.mistakes],
    async () => {
      const units = await db.learningUnits.where("materialId").equals(id).toArray();
      for (const u of units) await removeCard("unit", u.id, db);
      await db.learningUnits.where("materialId").equals(id).delete();
      await db.learningActivities.where("materialId").equals(id).delete();
      await db.chunks.where("materialId").equals(id).modify({ materialId: undefined, learningUnitId: undefined });
      await db.vocabulary.where("materialId").equals(id).modify({ materialId: undefined, learningUnitId: undefined });
      await db.mistakes.where("materialId").equals(id).modify({ materialId: undefined, learningUnitId: undefined });
      await db.materials.delete(id);
    },
  );
}

/** Create a material from a built-in frame with empty, numbered units. */
export async function createCourseFromFrame(frame: CourseFrame, languageId: string, db: PolyglotDB = getDB()): Promise<string> {
  const now = nowIso();
  const materialId = newId();
  await db.transaction("rw", db.materials, db.learningUnits, async () => {
    await db.materials.add({
      id: materialId,
      title: frame.title,
      languageId,
      type: frame.type,
      sourceType: "manual",
      estimatedLevel: frame.estimatedLevel,
      learningMethods: [...frame.learningMethods],
      status: "not_started",
      isFavourite: true,
      courseKey: frame.key,
      createdAt: now,
      updatedAt: now,
    });
    await db.learningUnits.bulkAdd(
      Array.from({ length: frame.unitCount }, (_, i) => ({
        id: newId(),
        materialId,
        languageId,
        unitNumber: i + 1,
        title: `#${String(i + 1).padStart(3, "0")}`,
        status: "new" as const,
        createdAt: now,
        updatedAt: now,
      })),
    );
  });
  return materialId;
}

export interface ImportResult {
  updated: number;
  created: number;
  skipped: number;
}

/**
 * Fill units by number from parsed prompt / content maps.
 * By default only empty fields are filled, so nothing the learner edited is overwritten.
 */
export async function importUnits(
  material: Material,
  prompts: Map<number, string>,
  contents: Map<number, string>,
  options: { overwrite?: boolean; fileName?: string } = {},
  db: PolyglotDB = getDB(),
): Promise<ImportResult> {
  const result: ImportResult = { updated: 0, created: 0, skipped: 0 };
  const now = nowIso();
  await db.transaction("rw", db.learningUnits, db.materials, async () => {
    const units = await db.learningUnits.where("materialId").equals(material.id).toArray();
    const byNumber = new Map(units.map((u) => [u.unitNumber, u]));
    const numbers = new Set([...prompts.keys(), ...contents.keys()]);
    for (const n of [...numbers].sort((a, b) => a - b)) {
      const prompt = prompts.get(n)?.slice(0, 5000);
      const content = contents.get(n)?.slice(0, 5000);
      const unit = byNumber.get(n);
      if (!unit) {
        await db.learningUnits.add({
          id: newId(),
          materialId: material.id,
          languageId: material.languageId,
          unitNumber: n,
          title: `#${String(n).padStart(3, "0")}`,
          prompt,
          content,
          status: "new",
          createdAt: now,
          updatedAt: now,
        });
        result.created += 1;
        continue;
      }
      const changes: Partial<LearningUnit> = {};
      if (prompt && (options.overwrite || !unit.prompt)) changes.prompt = prompt;
      if (content && (options.overwrite || !unit.content)) changes.content = content;
      if (Object.keys(changes).length) {
        await db.learningUnits.update(unit.id, { ...changes, updatedAt: now });
        result.updated += 1;
      } else {
        result.skipped += 1;
      }
    }
    await db.materials.update(material.id, {
      sourceType: material.sourceType === "manual" ? "text" : material.sourceType,
      ...(options.fileName ? { fileName: options.fileName } : {}),
      updatedAt: now,
    });
  });
  return result;
}

/* ----------------------------- learning units ----------------------------- */

export async function updateUnit(id: string, changes: Partial<LearningUnit>, db: PolyglotDB = getDB()) {
  await db.learningUnits.update(id, { ...changes, updatedAt: nowIso() });
}

export async function addUnit(material: Material, db: PolyglotDB = getDB()): Promise<string> {
  const last = await db.learningUnits.where("materialId").equals(material.id).toArray();
  const n = Math.max(0, ...last.map((u) => u.unitNumber)) + 1;
  const now = nowIso();
  const id = newId();
  await db.learningUnits.add({
    id,
    materialId: material.id,
    languageId: material.languageId,
    unitNumber: n,
    title: `#${String(n).padStart(3, "0")}`,
    status: "new",
    createdAt: now,
    updatedAt: now,
  });
  return id;
}

export async function deleteUnit(id: string, db: PolyglotDB = getDB()) {
  await db.transaction("rw", [db.learningUnits, db.learningActivities, db.reviewCards, db.reviewLogs], async () => {
    await removeCard("unit", id, db);
    await db.learningActivities.where("learningUnitId").equals(id).delete();
    await db.learningUnits.delete(id);
  });
}

/** Re-derive a unit's status, and the material's, from cards and activities. */
export async function recomputeUnitStatus(unitId: string, db: PolyglotDB = getDB()) {
  const unit = await db.learningUnits.get(unitId);
  if (!unit) return;
  const [card, activities] = await Promise.all([
    getCard("unit", unitId, db),
    db.learningActivities.where("learningUnitId").equals(unitId).toArray(),
  ]);
  const status = deriveUnitStatus(card, activities);
  if (status !== unit.status) await db.learningUnits.update(unitId, { status, updatedAt: nowIso() });

  const material = await db.materials.get(unit.materialId);
  if (!material || material.status === "archived") return;
  const units = await db.learningUnits.where("materialId").equals(unit.materialId).toArray();
  const ready = units.filter(isUnitReady);
  const allMastered = ready.length > 0 && ready.every((u) => u.status === "mastered");
  const anyStarted = units.some((u) => u.status !== "new");
  const next = allMastered ? "completed" : anyStarted ? "in_progress" : material.status;
  if (next !== material.status) await db.materials.update(material.id, { status: next, updatedAt: nowIso() });
}

/** Record something done with a unit. The first activity puts the unit into the review queue. */
export async function recordActivity(
  unit: LearningUnit,
  activityType: ActivityType,
  today: string,
  payload: Partial<Pick<LearningActivity, "answer" | "grade" | "autoScore" | "autoVerdict" | "text" | "notes" | "scores">> = {},
  db: PolyglotDB = getDB(),
): Promise<LearningActivity> {
  const activity: LearningActivity = {
    id: newId(),
    learningUnitId: unit.id,
    materialId: unit.materialId,
    languageId: unit.languageId,
    date: today,
    activityType,
    completedAt: nowIso(),
    ...payload,
  };
  await db.transaction("rw", [db.learningActivities, db.reviewCards, db.learningUnits, db.materials], async () => {
    await db.learningActivities.add(activity);
    if (isUnitReady(unit)) await ensureCard("unit", unit.id, unit.languageId, today, db);
  });
  await recomputeUnitStatus(unit.id, db);
  return activity;
}

/** Active recall attempt: log the answer and grade, and schedule the next review. */
export async function recordRecall(
  unit: LearningUnit,
  answer: string,
  grade: ReviewGrade,
  today: string,
  ladder: number[],
  db: PolyglotDB = getDB(),
) {
  const auto = unit.content && answer.trim() ? scoreRecall(answer, unit.content) : undefined;
  await recordActivity(
    unit,
    "retrieve",
    today,
    auto ? { answer: answer.slice(0, 5000), grade, autoScore: auto.score, autoVerdict: auto.verdict } : { answer: answer.slice(0, 5000), grade },
    db,
  );
  const card = await ensureCard("unit", unit.id, unit.languageId, today, db);
  return reviewCard(card.id, grade, today, ladder, db);
}

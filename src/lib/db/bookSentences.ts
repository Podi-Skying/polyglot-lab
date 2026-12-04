import { getDB, type PolyglotDB } from "./index";
import type { LearningActivity, LearningUnit, Material, ReviewGrade } from "@/types";
import type { SentenceQuizKind } from "@/lib/english/sentenceQuiz";
import { newId } from "@/lib/id";
import { ensureCard, recomputeUnitStatus, recordActivity, reviewCard } from "./learning";
import { EN_BOOK_COURSE, JA_BOOK_COURSE, JA_BOOK_TITLE, hasKana } from "@/lib/japanese/bookSentences";

const nowIso = () => new Date().toISOString();

/**
 * Keep the Japanese course in step with the English one. The English course's prompts are Japanese and its
 * answers English; the Japanese course holds the same sentences the other way round (prompt: English,
 * content: Japanese), as its own material in the Japanese world. Only units with both texts are copied,
 * and a copied unit is never overwritten, so the Japanese progress stays its own. Safe to run any time.
 */
export async function syncJapaneseBookSentences(db: PolyglotDB = getDB()): Promise<Material | undefined> {
  const [materials, languages] = await Promise.all([db.materials.toArray(), db.languages.toArray()]);
  const source = materials.find((m) => m.courseKey === EN_BOOK_COURSE);
  const ja = languages.find((l) => l.code === "ja");
  if (!source || !ja) return materials.find((m) => m.courseKey === JA_BOOK_COURSE);
  const sourceUnits = (await db.learningUnits.where("materialId").equals(source.id).toArray()).filter((u) => hasKana(u.prompt) && u.content?.trim());
  if (sourceUnits.length === 0) return materials.find((m) => m.courseKey === JA_BOOK_COURSE);

  let target: Material | undefined;
  await db.transaction("rw", db.materials, db.learningUnits, async () => {
    // Read again inside the transaction: two syncs at once (two pages, React's double effect) must not
    // both create the course.
    target = (await db.materials.toArray()).find((m) => m.courseKey === JA_BOOK_COURSE);
    const now = nowIso();
    if (!target) {
      target = {
        id: newId(),
        title: JA_BOOK_TITLE,
        languageId: ja.id,
        type: source.type,
        sourceType: "manual",
        estimatedLevel: "N3–N2",
        learningMethods: ["reading", "listening", "vocabulary"],
        status: "not_started",
        isFavourite: true,
        courseKey: JA_BOOK_COURSE,
        createdAt: now,
        updatedAt: now,
      };
      await db.materials.add(target);
    }
    const have = new Set((await db.learningUnits.where("materialId").equals(target.id).toArray()).map((u) => u.unitNumber));
    const add: LearningUnit[] = sourceUnits
      .filter((u) => !have.has(u.unitNumber))
      .map((u) => ({
        id: newId(),
        materialId: target!.id,
        languageId: ja.id,
        unitNumber: u.unitNumber,
        title: u.title,
        prompt: u.content!.trim(),
        content: u.prompt!.trim(),
        status: "new" as const,
        createdAt: now,
        updatedAt: now,
      }));
    if (add.length) await db.learningUnits.bulkAdd(add);
  });
  return target;
}

/**
 * Save a step of a book sentence (understood, picked out, put in order). These are not recall: no review
 * card is made, so nothing joins the review queue until the producing stage exists.
 */
export async function recordSentenceStep(unit: LearningUnit, step: "understand" | "choose" | "order", ok: boolean, today: string, answer?: string, db: PolyglotDB = getDB()) {
  const activity: LearningActivity = {
    id: newId(),
    learningUnitId: unit.id,
    materialId: unit.materialId,
    languageId: unit.languageId,
    date: today,
    activityType: step === "understand" ? "understand" : "assess",
    completedAt: nowIso(),
    ...(step === "understand" ? {} : { notes: step, autoScore: ok ? 1 : 0, answer: answer?.slice(0, 500) }),
  };
  await db.learningActivities.add(activity);
  await recomputeUnitStatus(unit.id, db);
}

/**
 * Save an English book sentence's understanding question. The result, not a self-rating, schedules the
 * sentence: right counts as "good", wrong as "again". The answer is kept with the kind of question.
 */
export async function recordSentenceQuiz(unit: LearningUnit, kind: SentenceQuizKind, ok: boolean, answer: string, today: string, ladder: number[], db: PolyglotDB = getDB()) {
  const grade: ReviewGrade = ok ? "good" : "again";
  await recordActivity(unit, "retrieve", today, { answer: answer.slice(0, 500), grade, autoScore: ok ? 1 : 0, notes: `quiz:${kind}` }, db);
  const card = await ensureCard("unit", unit.id, unit.languageId, today, db);
  return reviewCard(card.id, grade, today, ladder, db);
}

/** How many understanding questions a sentence has had: picks the next kind. */
export async function sentenceQuizCount(unitId: string, db: PolyglotDB = getDB()): Promise<number> {
  const acts = await db.learningActivities.where("learningUnitId").equals(unitId).toArray();
  return acts.filter((a) => a.notes?.startsWith("quiz:")).length;
}

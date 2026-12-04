import "fake-indexeddb/auto";
import Dexie from "dexie";
import { beforeEach, describe, expect, it } from "vitest";
import { PolyglotDB, SCHEMA_VERSION, ensureSeeded } from "@/lib/db";
import {
  createCourseFromFrame,
  deleteMaterial,
  importUnits,
  recordActivity,
  recordRecall,
  saveChunk,
  saveMistake,
} from "@/lib/db/learning";
import { deleteLanguage } from "@/lib/db/actions";
import { exportBackup } from "@/lib/storage/backup";
import { parseBackup } from "@/lib/validation/backup";
import { COURSE_FRAMES } from "@/data/courses";
import { loadDueCards, resolveCards } from "@/lib/review/queue";
import { defaultLanguages, defaultSettings } from "@/data/seed/defaults";
import { DEFAULT_REVIEW_INTERVALS } from "@/lib/scheduling/srs";

const TODAY = "2026-12-02";
const LADDER = DEFAULT_REVIEW_INTERVALS;
let db: PolyglotDB;
let n = 0;

beforeEach(async () => {
  db = new PolyglotDB(`test-${n++}`);
  await ensureSeeded(db);
});

async function dragonCourse() {
  const frame = COURSE_FRAMES.find((f) => f.key === "dragon-english-100")!;
  const id = await createCourseFromFrame(frame, "lang-en", db);
  return (await db.materials.get(id))!;
}

describe("migration", () => {
  it("upgrades a v1 database and fills the new settings", async () => {
    const name = "legacy-v1";
    const v1 = new Dexie(name);
    v1.version(1).stores({
      languages: "id, code, order, isActive",
      settings: "id",
      dailyTasks: "id, date, languageId, [date+languageId], status",
      studySessions: "id, date, languageId, method, taskId",
      mistakes: "id, languageId, nextReviewAt, resolved",
      realLifeUses: "id, date, languageId",
    });
    const { reviewIntervals: _r, newUnitsPerDay: _n, ...oldSettings } = defaultSettings("2026-11-01T00:00:00.000Z");
    void _r;
    void _n;
    await v1.table("settings").put(oldSettings);
    await v1.table("languages").bulkPut(defaultLanguages("2026-11-01T00:00:00.000Z", "2026-11-01"));
    v1.close();

    const v2 = new PolyglotDB(name);
    const settings = await v2.settings.get("app");
    expect(await v2.languages.count()).toBe(2);
    expect(settings?.reviewIntervals).toEqual([0, 1, 3, 7, 14, 30]);
    expect(settings?.newUnitsPerDay).toBe(2);
    expect(await v2.materials.count()).toBe(0);
    v2.close();
  });
});

describe("course frame + import", () => {
  it("creates 100 empty units with no book content", async () => {
    const m = await dragonCourse();
    const units = await db.learningUnits.where("materialId").equals(m.id).toArray();
    expect(units).toHaveLength(100);
    expect(units.every((u) => !u.prompt && !u.content && u.status === "new")).toBe(true);
    expect(m).toMatchObject({ courseKey: "dragon-english-100", status: "not_started", languageId: "lang-en" });
  });

  it("fills units by number and never overwrites without asking", async () => {
    const m = await dragonCourse();
    const r1 = await importUnits(m, new Map([[1, "prompt one"], [2, "prompt two"]]), new Map([[1, "Answer one."]]), {}, db);
    expect(r1).toEqual({ updated: 2, created: 0, skipped: 0 });
    const r2 = await importUnits(m, new Map([[1, "CHANGED"]]), new Map([[2, "Answer two."]]), {}, db);
    expect(r2).toEqual({ updated: 1, created: 0, skipped: 1 });
    const u1 = await db.learningUnits.where("[materialId+unitNumber]").equals([m.id, 1]).first();
    expect(u1?.prompt).toBe("prompt one");
    await importUnits(m, new Map([[1, "CHANGED"], [101, "extra"]]), new Map(), { overwrite: true }, db);
    expect((await db.learningUnits.get(u1!.id))?.prompt).toBe("CHANGED");
    expect(await db.learningUnits.where("materialId").equals(m.id).count()).toBe(101);
  });
});

describe("learning a unit", () => {
  it("activity → review card → recall moves status and material progress", async () => {
    const m = await dragonCourse();
    await importUnits(m, new Map([[1, "prompt"]]), new Map([[1, "Answer."]]), {}, db);
    const unit = (await db.learningUnits.where("[materialId+unitNumber]").equals([m.id, 1]).first())!;

    await recordActivity(unit, "understand", TODAY, {}, db);
    expect((await db.learningUnits.get(unit.id))?.status).toBe("learning");
    expect((await db.materials.get(m.id))?.status).toBe("in_progress");
    const due = await resolveCards(await loadDueCards(TODAY, "lang-en", db), db);
    expect(due.map((d) => d.kind)).toEqual(["unit"]);

    const card = await recordRecall(unit, "Answer", "good", TODAY, LADDER, db);
    expect(card).toMatchObject({ step: 1, dueDate: "2026-12-03" });
    expect((await db.learningUnits.get(unit.id))?.status).toBe("practising");
    expect(await db.reviewLogs.count()).toBe(1);
    expect(await db.learningActivities.where("activityType").equals("retrieve").count()).toBe(1);
    // The automatic check is stored next to, not instead of, the learner's own grade.
    const attempt = await db.learningActivities.where("activityType").equals("retrieve").first();
    expect(attempt).toMatchObject({ grade: "good", autoVerdict: "correct", autoScore: 1 });
  });

  it("empty units never enter the review queue", async () => {
    const m = await dragonCourse();
    const unit = (await db.learningUnits.where("[materialId+unitNumber]").equals([m.id, 5]).first())!;
    await recordActivity(unit, "read", TODAY, {}, db);
    expect(await db.reviewCards.count()).toBe(0);
  });

  it("deleting a material removes units and their cards but keeps linked chunks", async () => {
    const m = await dragonCourse();
    await importUnits(m, new Map([[1, "p"]]), new Map([[1, "a"]]), {}, db);
    const unit = (await db.learningUnits.where("[materialId+unitNumber]").equals([m.id, 1]).first())!;
    await recordActivity(unit, "understand", TODAY, {}, db);
    const chunkId = await saveChunk(
      { languageId: "lang-en", expression: "x", translation: "y", category: "other", examples: [], materialId: m.id, learningUnitId: unit.id },
      TODAY,
      db,
    );
    await deleteMaterial(m.id, db);
    expect(await db.learningUnits.count()).toBe(0);
    expect(await db.reviewCards.where("itemType").equals("unit").count()).toBe(0);
    const chunk = await db.chunks.get(chunkId);
    expect(chunk?.materialId).toBeUndefined();
    expect(await db.reviewCards.where("itemType").equals("chunk").count()).toBe(1);
  });
});

describe("mistake bank", () => {
  it("resolved mistakes leave the queue and come back when reopened", async () => {
    const id = await saveMistake({ languageId: "lang-ja", context: "conversation", original: "私は学生がです", correction: "私は学生です", category: "grammar" }, TODAY, db);
    expect(await db.reviewCards.where("itemType").equals("mistake").count()).toBe(1);
    const mistake = (await db.mistakes.get(id))!;
    await saveMistake({ ...mistake, resolved: true }, TODAY, db);
    expect(await db.reviewCards.count()).toBe(0);
    await saveMistake({ ...mistake, resolved: false }, TODAY, db);
    expect(await db.reviewCards.count()).toBe(1);
  });
});

describe("backup", () => {
  it("round-trips v2 data through export and validation", async () => {
    const m = await dragonCourse();
    await importUnits(m, new Map([[1, "p"]]), new Map([[1, "a"]]), {}, db);
    await saveChunk({ languageId: "lang-en", expression: "From my perspective, …", translation: "在我看來", category: "opinions", examples: [] }, TODAY, db);
    await db.studySessions.put({
      id: "timer-1",
      date: TODAY,
      languageId: "lang-en",
      method: "chunks",
      durationMinutes: 2.5,
      source: "timer",
      startedAt: "2026-12-02T01:00:00.000Z",
      activeSeconds: 150,
      idleSeconds: 40,
      completedAt: "2026-12-02T01:03:10.000Z",
    });
    const backup = await exportBackup(db);
    expect(backup.schemaVersion).toBe(SCHEMA_VERSION);
    const parsed = parseBackup(JSON.stringify(backup), SCHEMA_VERSION);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.backup.data.learningUnits).toHaveLength(100);
      expect(parsed.backup.data.chunks).toHaveLength(1);
      expect(parsed.backup.data.studySessions[0]).toMatchObject({ source: "timer", durationMinutes: 2.5, activeSeconds: 150 });
    }
  });

  it("accepts a v1 backup and fills defaults", () => {
    const { reviewIntervals: _r, newUnitsPerDay: _n, ...s } = defaultSettings("2026-11-01T00:00:00.000Z");
    void _r;
    void _n;
    const v1 = {
      app: "polyglot-lab",
      schemaVersion: 1,
      exportedAt: "2026-11-30T00:00:00.000Z",
      data: { settings: [s], languages: defaultLanguages("2026-11-01T00:00:00.000Z", "2026-11-01"), dailyTasks: [], studySessions: [] },
    };
    const parsed = parseBackup(JSON.stringify(v1), 3);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.backup.data.settings[0].reviewIntervals).toEqual([0, 1, 3, 7, 14, 30]);
      expect(parsed.backup.data.materials).toEqual([]);
    }
  });

  it("rejects units that point at a missing material and duplicate cards", async () => {
    const m = await dragonCourse();
    const backup = await exportBackup(db);
    const broken = { ...backup, data: { ...backup.data, materials: [] } };
    expect(parseBackup(JSON.stringify(broken), 3).ok).toBe(false);
    void m;
    await saveChunk({ languageId: "lang-en", expression: "a", translation: "b", category: "other", examples: [] }, TODAY, db);
    const b2 = await exportBackup(db);
    const dup = { ...b2, data: { ...b2.data, reviewCards: [...b2.data.reviewCards, { ...b2.data.reviewCards[0], id: "other" }] } };
    expect(parseBackup(JSON.stringify(dup), 3).ok).toBe(false);
  });

  it("rejects non-http material URLs", async () => {
    const m = await dragonCourse();
    const backup = await exportBackup(db);
    const evil = { ...backup, data: { ...backup.data, materials: [{ ...backup.data.materials[0], id: m.id, sourceUrl: "javascript:alert(1)" }] } };
    expect(parseBackup(JSON.stringify(evil), 3).ok).toBe(false);
  });
});

describe("deleting a language", () => {
  it("removes its learning data too", async () => {
    await dragonCourse();
    await saveChunk({ languageId: "lang-en", expression: "a", translation: "b", category: "other", examples: [] }, TODAY, db);
    await deleteLanguage("lang-en", db);
    expect(await db.materials.count()).toBe(0);
    expect(await db.learningUnits.count()).toBe(0);
    expect(await db.chunks.count()).toBe(0);
    expect(await db.reviewCards.count()).toBe(0);
  });
});

describe("Japanese book sentences", () => {
  it("copies sentences with a Japanese prompt into one Japanese course, once, even when synced twice at once", async () => {
    const { syncJapaneseBookSentences, recordSentenceStep } = await import("@/lib/db/bookSentences");
    const { JA_BOOK_COURSE, stagesOf } = await import("@/lib/japanese/bookSentences");
    const course = await dragonCourse();
    const units = await db.learningUnits.where("materialId").equals(course.id).sortBy("unitNumber");
    await db.learningUnits.update(units[0].id, { prompt: "窓を開けてもいいですか。", content: "May I open the window?" });
    await db.learningUnits.update(units[1].id, { prompt: "No Japanese here", content: "Hello." });

    await Promise.all([syncJapaneseBookSentences(db), syncJapaneseBookSentences(db)]);
    await syncJapaneseBookSentences(db);

    const ja = (await db.materials.toArray()).filter((m) => m.courseKey === JA_BOOK_COURSE);
    expect(ja).toHaveLength(1);
    expect(ja[0].languageId).toBe("lang-ja");
    const jaUnits = await db.learningUnits.where("materialId").equals(ja[0].id).toArray();
    expect(jaUnits).toHaveLength(1);
    expect(jaUnits[0]).toMatchObject({ prompt: "May I open the window?", content: "窓を開けてもいいですか。" });

    await recordSentenceStep(jaUnits[0], "understand", true, TODAY, undefined, db);
    await recordSentenceStep(jaUnits[0], "choose", true, TODAY, "窓を開けてもいいですか。", db);
    const acts = await db.learningActivities.where("learningUnitId").equals(jaUnits[0].id).toArray();
    expect(stagesOf(acts)).toEqual({ understood: true, chose: true, ordered: false });
    expect((await db.reviewCards.toArray()).filter((c) => JSON.stringify(c).includes(jaUnits[0].id))).toHaveLength(0);
  });
});

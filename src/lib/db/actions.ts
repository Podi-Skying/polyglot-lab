import { allTables, getDB, type PolyglotDB } from "./index";
import type { AppSettings, DailyTask, Language, LearningMethod, StudySession } from "@/types";
import { generateDailyPlan } from "@/lib/scheduling/plan";
import { normalizePriorities } from "@/lib/scheduling/priorities";
import { newId } from "@/lib/id";

async function loadPlanInputs(db: PolyglotDB) {
  const settings = await db.settings.get("app");
  const languages = await db.languages.toArray();
  return { settings, languages };
}

/** Create today's plan the first time the day is opened. Idempotent. */
export async function ensureDailyPlan(date: string, db: PolyglotDB = getDB()): Promise<void> {
  await db.transaction("rw", db.dailyTasks, db.settings, db.languages, async () => {
    if ((await db.dailyTasks.where("date").equals(date).count()) > 0) return;
    const { settings, languages } = await loadPlanInputs(db);
    if (!settings) return;
    await db.dailyTasks.bulkAdd(generateDailyPlan(date, settings, languages));
  });
}

/**
 * Rebuild a day's plan after settings change. Completed tasks are kept and
 * the remaining time is spread over the methods not yet done.
 */
export async function regenerateDailyPlan(date: string, db: PolyglotDB = getDB()): Promise<void> {
  await db.transaction("rw", db.dailyTasks, db.settings, db.languages, async () => {
    const { settings, languages } = await loadPlanInputs(db);
    if (!settings) return;
    const existing = await db.dailyTasks.where("date").equals(date).toArray();
    const done = existing.filter((t) => t.status === "done");
    await db.dailyTasks.bulkDelete(existing.filter((t) => t.status !== "done").map((t) => t.id));
    const fresh = generateDailyPlan(date, settings, languages, new Date().toISOString(), done);
    // Keep done tasks in their slots, then append the rest in plan order.
    const all = [...done.sort((a, b) => a.order - b.order), ...fresh];
    await db.dailyTasks.bulkPut(all.map((t, i) => ({ ...t, order: i })));
  });
}

/** Self-report a task as done (records its planned minutes as a self-reported session) or undo it. */
export async function setTaskStatus(
  task: DailyTask,
  status: DailyTask["status"],
  db: PolyglotDB = getDB(),
): Promise<void> {
  await db.transaction("rw", db.dailyTasks, db.studySessions, async () => {
    const now = new Date().toISOString();
    await db.studySessions.where("taskId").equals(task.id).delete();
    if (status === "done") {
      await db.studySessions.add({
        id: newId(),
        date: task.date,
        languageId: task.languageId,
        method: task.method,
        durationMinutes: task.plannedMinutes,
        source: "task",
        taskId: task.id,
        completedAt: now,
      });
    }
    await db.dailyTasks.update(task.id, {
      status,
      completedAt: status === "done" ? now : undefined,
    });
  });
}

/** Log study time that was not part of the plan. */
export async function logStudySession(
  input: { date: string; languageId: string; method: LearningMethod; durationMinutes: number; notes?: string },
  db: PolyglotDB = getDB(),
): Promise<StudySession> {
  const session: StudySession = { id: newId(), completedAt: new Date().toISOString(), source: "manual", ...input };
  await db.studySessions.add(session);
  return session;
}

export async function deleteStudySession(id: string, db: PolyglotDB = getDB()): Promise<void> {
  await db.transaction("rw", db.studySessions, db.dailyTasks, async () => {
    const s = await db.studySessions.get(id);
    if (!s) return;
    await db.studySessions.delete(id);
    if (s.taskId) await db.dailyTasks.update(s.taskId, { status: "pending", completedAt: undefined });
  });
}

export async function updateSettings(
  patch: Partial<Omit<AppSettings, "id">>,
  db: PolyglotDB = getDB(),
): Promise<void> {
  await db.settings.update("app", { ...patch, updatedAt: new Date().toISOString() });
}

/** Save several language profiles at once (e.g. a rebalanced priority split). */
export async function saveLanguages(
  updates: { id: string; changes: Partial<Language> }[],
  db: PolyglotDB = getDB(),
): Promise<void> {
  const now = new Date().toISOString();
  await db.transaction("rw", db.languages, async () => {
    for (const u of updates) await db.languages.update(u.id, { ...u.changes, updatedAt: now });
  });
}

/** Pause/resume or add a language, then renormalise active priorities to 100. */
export async function renormaliseActive(db: PolyglotDB = getDB()): Promise<void> {
  await db.transaction("rw", db.languages, async () => {
    const active = (await db.languages.toArray()).filter((l) => l.isActive);
    const next = normalizePriorities(active);
    const now = new Date().toISOString();
    // Paused languages keep their last priority so resuming restores a sensible share.
    for (const l of active) {
      if (next[l.id] !== l.priority) await db.languages.update(l.id, { priority: next[l.id], updatedAt: now });
    }
  });
}

export async function addLanguage(lang: Language, db: PolyglotDB = getDB()): Promise<void> {
  await db.languages.add(lang);
  await renormaliseActive(db);
}

/** Remove a language and everything recorded for it. */
export async function deleteLanguage(id: string, db: PolyglotDB = getDB()): Promise<void> {
  await db.transaction("rw", allTables(db).filter((t) => t.name !== "settings"), async () => {
    await db.languages.delete(id);
    for (const table of [
      db.dailyTasks,
      db.studySessions,
      db.mistakes,
      db.realLifeUses,
      db.materials,
      db.learningUnits,
      db.learningActivities,
      db.chunks,
      db.vocabulary,
      db.reviewCards,
      db.reviewLogs,
      db.cardAttempts,
      db.decks,
      db.battleRuns,
      db.battleEvents,
    ]) {
      await table.where("languageId").equals(id).delete();
    }
  });
  await renormaliseActive(db);
}

let replanTimer: ReturnType<typeof setTimeout> | undefined;

/** Debounced re-plan for today, used while sliders are being dragged. */
export function requestReplan(date: string, delayMs = 400): void {
  clearTimeout(replanTimer);
  replanTimer = setTimeout(() => {
    regenerateDailyPlan(date).catch((e) => console.error("[polyglot-lab] replan failed", e));
  }, delayMs);
}

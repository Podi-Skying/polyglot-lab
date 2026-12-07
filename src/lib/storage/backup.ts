import { allTables, getDB, SCHEMA_VERSION, type PolyglotDB } from "@/lib/db";
import type { Backup } from "@/lib/validation/backup";
import { readLocalProgress, writeLocalProgress } from "@/lib/storage/localProgress";

export async function exportBackup(db: PolyglotDB = getDB()): Promise<Backup> {
  const [
    settings, languages, dailyTasks, studySessions, mistakes, realLifeUses,
    materials, learningUnits, learningActivities, chunks, vocabulary, reviewCards, reviewLogs,
    cardAttempts, decks, battleRuns, battleEvents,
  ] = await Promise.all([
    db.settings.toArray(),
    db.languages.toArray(),
    db.dailyTasks.toArray(),
    db.studySessions.toArray(),
    db.mistakes.toArray(),
    db.realLifeUses.toArray(),
    db.materials.toArray(),
    db.learningUnits.toArray(),
    db.learningActivities.toArray(),
    db.chunks.toArray(),
    db.vocabulary.toArray(),
    db.reviewCards.toArray(),
    db.reviewLogs.toArray(),
    db.cardAttempts.toArray(),
    db.decks.toArray(),
    db.battleRuns.toArray(),
    db.battleEvents.toArray(),
  ]);
  return {
    app: "polyglot-lab",
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      settings, languages, dailyTasks, studySessions, mistakes, realLifeUses,
      materials, learningUnits, learningActivities, chunks, vocabulary, reviewCards, reviewLogs,
      cardAttempts, decks, battleRuns, battleEvents,
    },
    local: readLocalProgress(),
  } as Backup;
}

/** Replace all local data with a validated backup, atomically. */
export async function restoreBackup(backup: Backup, db: PolyglotDB = getDB()): Promise<void> {
  const tables = allTables(db);
  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
    const d = backup.data;
    await db.settings.bulkPut(d.settings);
    await db.languages.bulkPut(d.languages);
    await db.dailyTasks.bulkPut(d.dailyTasks);
    await db.studySessions.bulkPut(d.studySessions);
    await db.mistakes.bulkPut(d.mistakes);
    await db.realLifeUses.bulkPut(d.realLifeUses);
    await db.materials.bulkPut(d.materials);
    await db.learningUnits.bulkPut(d.learningUnits);
    await db.learningActivities.bulkPut(d.learningActivities);
    await db.chunks.bulkPut(d.chunks);
    await db.vocabulary.bulkPut(d.vocabulary);
    await db.reviewCards.bulkPut(d.reviewCards);
    await db.reviewLogs.bulkPut(d.reviewLogs);
    await db.cardAttempts.bulkPut(d.cardAttempts);
    await db.decks.bulkPut(d.decks);
    await db.battleRuns.bulkPut(d.battleRuns);
    await db.battleEvents.bulkPut(d.battleEvents);
  });
  if (backup.local) writeLocalProgress(backup.local);
}

export async function clearAllData(db: PolyglotDB = getDB()): Promise<void> {
  const tables = allTables(db);
  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
  });
}
export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

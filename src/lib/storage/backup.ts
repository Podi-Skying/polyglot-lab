import { getDB, SCHEMA_VERSION, type PolyglotDB } from "@/lib/db";
import type { Backup } from "@/lib/validation/backup";

export async function exportBackup(db: PolyglotDB = getDB()): Promise<Backup> {
  const [settings, languages, dailyTasks, studySessions, mistakes, realLifeUses] =
    await Promise.all([
      db.settings.toArray(),
      db.languages.toArray(),
      db.dailyTasks.toArray(),
      db.studySessions.toArray(),
      db.mistakes.toArray(),
      db.realLifeUses.toArray(),
    ]);
  return {
    app: "polyglot-lab",
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: { settings, languages, dailyTasks, studySessions, mistakes, realLifeUses },
  };
}

/** Replace all local data with a validated backup, atomically. */
export async function restoreBackup(backup: Backup, db: PolyglotDB = getDB()): Promise<void> {
  const tables = [db.settings, db.languages, db.dailyTasks, db.studySessions, db.mistakes, db.realLifeUses];
  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
    const d = backup.data;
    await db.settings.bulkPut(d.settings);
    await db.languages.bulkPut(d.languages);
    await db.dailyTasks.bulkPut(d.dailyTasks);
    await db.studySessions.bulkPut(d.studySessions);
    await db.mistakes.bulkPut(d.mistakes);
    await db.realLifeUses.bulkPut(d.realLifeUses);
  });
}

export async function clearAllData(db: PolyglotDB = getDB()): Promise<void> {
  const tables = [db.settings, db.languages, db.dailyTasks, db.studySessions, db.mistakes, db.realLifeUses];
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

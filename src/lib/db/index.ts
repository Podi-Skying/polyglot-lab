import Dexie, { type EntityTable } from "dexie";
import type {
  AppSettings,
  DailyTask,
  Language,
  Mistake,
  RealLifeUse,
  StudySession,
} from "@/types";
import { defaultLanguages, defaultSettings } from "@/data/seed/defaults";
import { todayKey } from "@/lib/dates";

/** Bump when the shape of stored data changes; add a Dexie .version() step too. */
export const SCHEMA_VERSION = 1;

export class PolyglotDB extends Dexie {
  languages!: EntityTable<Language, "id">;
  settings!: EntityTable<AppSettings, "id">;
  dailyTasks!: EntityTable<DailyTask, "id">;
  studySessions!: EntityTable<StudySession, "id">;
  mistakes!: EntityTable<Mistake, "id">;
  realLifeUses!: EntityTable<RealLifeUse, "id">;

  constructor() {
    super("polyglot-lab");
    // Only indexed fields are listed. Future migrations: this.version(2).stores({...}).upgrade(...)
    this.version(1).stores({
      languages: "id, code, order, isActive",
      settings: "id",
      dailyTasks: "id, date, languageId, [date+languageId], status",
      studySessions: "id, date, languageId, method, taskId",
      mistakes: "id, languageId, nextReviewAt, resolved",
      realLifeUses: "id, date, languageId",
    });
  }
}

let instance: PolyglotDB | null = null;

export function getDB(): PolyglotDB {
  if (!instance) instance = new PolyglotDB();
  return instance;
}

/** First run: seed settings and the English/Japanese profiles. */
export async function ensureSeeded(db: PolyglotDB = getDB()): Promise<void> {
  await db.transaction("rw", db.settings, db.languages, async () => {
    const now = new Date().toISOString();
    if (!(await db.settings.get("app"))) await db.settings.put(defaultSettings(now));
    if ((await db.languages.count()) === 0) {
      await db.languages.bulkPut(defaultLanguages(now, todayKey()));
    }
  });
}

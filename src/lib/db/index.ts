import Dexie, { type EntityTable, type Table } from "dexie";
import type {
  AppSettings,
  BattleEvent,
  BattleRun,
  CardAttempt,
  Chunk,
  Deck,
  DailyTask,
  Language,
  LearningActivity,
  LearningUnit,
  Material,
  Mistake,
  RealLifeUse,
  ReviewCard,
  ReviewLog,
  StudySession,
  Vocabulary,
} from "@/types";
import { defaultLanguages, defaultProficiency, defaultSettings } from "@/data/seed/defaults";
import { todayKey } from "@/lib/dates";
import { DEFAULT_REVIEW_INTERVALS } from "@/lib/scheduling/srs";

/** Bump when the shape of stored data changes; add a Dexie .version() step too. */
export const SCHEMA_VERSION = 4;

export class PolyglotDB extends Dexie {
  languages!: EntityTable<Language, "id">;
  settings!: EntityTable<AppSettings, "id">;
  dailyTasks!: EntityTable<DailyTask, "id">;
  studySessions!: EntityTable<StudySession, "id">;
  mistakes!: EntityTable<Mistake, "id">;
  realLifeUses!: EntityTable<RealLifeUse, "id">;
  materials!: EntityTable<Material, "id">;
  learningUnits!: EntityTable<LearningUnit, "id">;
  learningActivities!: EntityTable<LearningActivity, "id">;
  chunks!: EntityTable<Chunk, "id">;
  vocabulary!: EntityTable<Vocabulary, "id">;
  reviewCards!: EntityTable<ReviewCard, "id">;
  reviewLogs!: EntityTable<ReviewLog, "id">;
  cardAttempts!: EntityTable<CardAttempt, "id">;
  decks!: EntityTable<Deck, "id">;
  battleRuns!: EntityTable<BattleRun, "id">;
  battleEvents!: EntityTable<BattleEvent, "id">;

  constructor(name = "polyglot-lab") {
    super(name);
    // Only indexed fields are listed.
    this.version(1).stores({
      languages: "id, code, order, isActive",
      settings: "id",
      dailyTasks: "id, date, languageId, [date+languageId], status",
      studySessions: "id, date, languageId, method, taskId",
      mistakes: "id, languageId, nextReviewAt, resolved",
      realLifeUses: "id, date, languageId",
    });

    this.version(2)
      .stores({
        mistakes: "id, languageId, resolved, category, materialId, learningUnitId",
        materials: "id, languageId, type, status, courseKey",
        learningUnits: "id, materialId, languageId, status, [materialId+unitNumber]",
        learningActivities: "id, learningUnitId, materialId, languageId, date, activityType",
        chunks: "id, languageId, category, materialId, learningUnitId",
        vocabulary: "id, languageId, category, materialId, learningUnitId",
        reviewCards: "id, &[itemType+itemId], itemType, languageId, dueDate",
        reviewLogs: "id, cardId, languageId, date",
      })
      .upgrade(async (tx) => {
        await tx
          .table("settings")
          .toCollection()
          .modify((s: Partial<AppSettings>) => {
            s.reviewIntervals ??= [...DEFAULT_REVIEW_INTERVALS];
            s.newUnitsPerDay ??= 2;
          });
      });

    // v3: card game. Vocabulary rows are the cards; these hold evidence and battles.
    this.version(3).stores({
      cardAttempts: "id, cardId, languageId, date, skill, battleRunId",
      decks: "id, languageId, themeId",
      battleRuns: "id, bossId, languageId, status, date",
      battleEvents: "id, battleRunId, languageId, cardId",
    });

    // v4: language level records (settings.proficiency), seeded once with the starting levels.
    this.version(4)
      .stores({})
      .upgrade(async (tx) => {
        const now = new Date().toISOString();
        await tx
          .table("settings")
          .toCollection()
          .modify((s: Partial<AppSettings>) => {
            s.proficiency ??= defaultProficiency(now);
          });
      });
  }
}

let instance: PolyglotDB | null = null;

export function getDB(): PolyglotDB {
  if (!instance) {
    instance = new PolyglotDB();
    installSyncHooks(instance);
  }
  return instance;
}

/* ------------------------------- sync stamps ------------------------------- */

/*
 * For syncing between devices (lib/sync): every write stamps the row with `_syncAt`, so the newer copy of a
 * row can be told apart, and every delete is remembered as a tombstone. Writes made while a synced copy is
 * being applied keep the copy's own stamps and don't count as local changes.
 */
const TOMBSTONES = "pl-sync-deleted";
let applying = false;
const changeListeners = new Set<() => void>();

export function setApplyingSync(on: boolean) {
  applying = on;
}
/** Runs after any local change to the data (not changes from a sync). */
export function onLocalChange(cb: () => void) {
  changeListeners.add(cb);
  return () => void changeListeners.delete(cb);
}
export function readTombstones(): Record<string, Record<string, string>> {
  try {
    return JSON.parse(localStorage.getItem(TOMBSTONES) ?? "{}");
  } catch {
    return {};
  }
}
export function writeTombstones(t: Record<string, Record<string, string>>) {
  try {
    localStorage.setItem(TOMBSTONES, JSON.stringify(t));
  } catch {
    // storage full or blocked: deletions just won't carry to other devices
  }
}

function installSyncHooks(db: PolyglotDB) {
  const changed = () => changeListeners.forEach((l) => l());
  for (const table of allTables(db) as unknown as Table<Record<string, unknown>, string>[]) {
    table.hook("creating", (_key, obj) => {
      if (applying) return;
      obj._syncAt = new Date().toISOString();
      queueMicrotask(changed);
    });
    table.hook("updating", () => {
      if (applying) return;
      queueMicrotask(changed);
      return { _syncAt: new Date().toISOString() };
    });
    table.hook("deleting", (key) => {
      if (applying || typeof window === "undefined") return;
      const t = readTombstones();
      (t[table.name] ??= {})[String(key)] = new Date().toISOString();
      writeTombstones(t);
      queueMicrotask(changed);
    });
  }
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

/** Every table, for backup / restore / erase. */
export function allTables(db: PolyglotDB = getDB()) {
  return [
    db.settings,
    db.languages,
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
  ];
}

import { z } from "zod";
import { LEARNING_METHODS } from "@/types";
import { isValidDateKey } from "@/lib/dates";

const id = z.string().min(1).max(100);
const isoDate = z.string().refine(isValidDateKey, "Invalid date (YYYY-MM-DD)");
const timestamp = z.string().min(1).max(40);
const text = (max = 500) => z.string().max(max);
const method = z.enum(LEARNING_METHODS);
const minutes = z.number().int().min(0).max(24 * 60);

const methodWeights = z.object({
  chunks: z.number().min(0).max(100),
  listening: z.number().min(0).max(100),
  reading: z.number().min(0).max(100),
  vocabulary: z.number().min(0).max(100),
  speaking: z.number().min(0).max(100),
});

export const languageSchema = z.object({
  id,
  code: text(20),
  name: text(50),
  nativeName: text(50),
  priority: z.number().min(0).max(100),
  currentLevel: text(100),
  targetLevel: text(100),
  goal: text(300),
  isActive: z.boolean(),
  startDate: isoDate,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  methodWeights,
  order: z.number().int(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const settingsSchema = z.object({
  id: z.literal("app"),
  dailyTargetMinutes: z.number().int().min(0).max(24 * 60),
  restDays: z.array(z.number().int().min(0).max(6)).max(7),
  showStreak: z.boolean(),
  interfaceLanguage: z.enum(["zh-Hant", "en"]),
  translationLanguage: text(20),
  updatedAt: timestamp,
});

export const dailyTaskSchema = z.object({
  id,
  date: isoDate,
  languageId: id,
  method,
  plannedMinutes: minutes,
  status: z.enum(["pending", "done", "skipped"]),
  completedAt: timestamp.optional(),
  order: z.number().int(),
  createdAt: timestamp,
});

export const studySessionSchema = z.object({
  id,
  date: isoDate,
  languageId: id,
  method,
  durationMinutes: minutes,
  taskId: id.optional(),
  materialId: id.optional(),
  notes: text(2000).optional(),
  completedAt: timestamp,
});

export const mistakeSchema = z.object({
  id,
  languageId: id,
  context: text(100),
  original: text(2000),
  correction: text(2000),
  explanation: text(2000).optional(),
  category: text(100).optional(),
  nextReviewAt: timestamp.optional(),
  reviewCount: z.number().int().min(0),
  resolved: z.boolean(),
  createdAt: timestamp,
});

export const realLifeUseSchema = z.object({
  id,
  date: isoDate,
  languageId: id,
  situation: text(100),
  description: text(2000),
  durationMinutes: minutes.optional(),
  confidence: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
  createdAt: timestamp,
});

export const backupSchema = z.object({
  app: z.literal("polyglot-lab"),
  schemaVersion: z.number().int().min(1),
  exportedAt: timestamp,
  data: z.object({
    settings: z.array(settingsSchema).max(1),
    languages: z.array(languageSchema).max(100),
    dailyTasks: z.array(dailyTaskSchema),
    studySessions: z.array(studySessionSchema),
    mistakes: z.array(mistakeSchema).default([]),
    realLifeUses: z.array(realLifeUseSchema).default([]),
  }),
});

export type Backup = z.infer<typeof backupSchema>;

export type ParseResult = { ok: true; backup: Backup } | { ok: false; error: string };

/** Parse and validate a backup file's text. Never throws. */
export function parseBackup(raw: string, currentSchemaVersion: number): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, error: "invalidJson" };
  }
  const result = backupSchema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    return { ok: false, error: `${issue.path.join(".") || "root"}: ${issue.message}` };
  }
  if (result.data.schemaVersion > currentSchemaVersion) return { ok: false, error: "newerVersion" };
  const langIds = new Set(result.data.data.languages.map((l) => l.id));
  const orphan = [...result.data.data.dailyTasks, ...result.data.data.studySessions].find(
    (r) => !langIds.has(r.languageId),
  );
  if (orphan) return { ok: false, error: `unknown languageId "${orphan.languageId}"` };
  return { ok: true, backup: result.data };
}

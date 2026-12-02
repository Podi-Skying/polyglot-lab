import { z } from "zod";
import {
  ACTIVITY_TYPES,
  CHUNK_CATEGORIES,
  LEARNING_METHODS,
  MATERIAL_STATUSES,
  MATERIAL_TYPES,
  MISTAKE_CATEGORIES,
  RECALL_VERDICTS,
  REVIEW_GRADES,
  REVIEW_ITEM_TYPES,
  UNIT_STATUSES,
  VOCAB_CATEGORIES,
} from "@/types";
import { DEFAULT_REVIEW_INTERVALS } from "@/lib/scheduling/srs";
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
  // Added in schema v2; v1 backups get the defaults.
  reviewIntervals: z.array(z.number().int().min(0).max(3650)).min(1).max(20).default([...DEFAULT_REVIEW_INTERVALS]),
  newUnitsPerDay: z.number().int().min(0).max(20).default(2),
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
  // Timer sessions store active minutes to one decimal.
  durationMinutes: z.number().min(0).max(24 * 60),
  source: z.enum(["timer", "task", "manual"]).optional(),
  taskId: id.optional(),
  materialId: id.optional(),
  learningUnitId: id.optional(),
  startedAt: timestamp.optional(),
  lastActiveAt: timestamp.optional(),
  activeSeconds: z.number().int().min(0).max(24 * 3600).optional(),
  idleSeconds: z.number().int().min(0).max(24 * 3600).optional(),
  short: z.boolean().optional(),
  notes: text(2000).optional(),
  completedAt: timestamp,
});

export const mistakeSchema = z.object({
  id,
  languageId: id,
  context: text(100),
  original: text(5000),
  correction: text(5000),
  explanation: text(5000).optional(),
  category: z.enum(MISTAKE_CATEGORIES).optional().catch(undefined),
  materialId: id.optional(),
  learningUnitId: id.optional(),
  resolved: z.boolean(),
  createdAt: timestamp,
  nextReviewAt: timestamp.optional(),
  reviewCount: z.number().int().min(0).optional(),
});

const scoreValue = z.number().int().min(0).max(5);

export const materialSchema = z.object({
  id,
  title: text(300),
  languageId: id,
  type: z.enum(MATERIAL_TYPES),
  sourceType: z.enum(["manual", "url", "text", "markdown", "json", "pdf"]),
  sourceUrl: z.url({ protocol: /^https?$/ }).max(2000).optional(),
  fileName: text(300).optional(),
  author: text(200).optional(),
  estimatedLevel: text(50).optional(),
  description: text(5000).optional(),
  learningMethods: z.array(method).max(LEARNING_METHODS.length),
  status: z.enum(MATERIAL_STATUSES),
  isFavourite: z.boolean(),
  courseKey: text(100).optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const learningUnitSchema = z.object({
  id,
  materialId: id,
  languageId: id,
  unitNumber: z.number().int().min(0).max(100000),
  title: text(300),
  prompt: text(5000).optional(),
  content: text(5000).optional(),
  translation: text(5000).optional(),
  grammarNotes: text(10000).optional(),
  pattern: text(1000).optional(),
  notes: text(10000).optional(),
  status: z.enum(UNIT_STATUSES),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const learningActivitySchema = z.object({
  id,
  learningUnitId: id,
  materialId: id,
  languageId: id,
  date: isoDate,
  activityType: z.enum(ACTIVITY_TYPES),
  answer: text(5000).optional(),
  grade: z.enum(REVIEW_GRADES).optional(),
  autoScore: z.number().min(0).max(1).optional(),
  autoVerdict: z.enum(RECALL_VERDICTS).optional(),
  scores: z
    .object({
      understanding: scoreValue.optional(),
      recall: scoreValue.optional(),
      listening: scoreValue.optional(),
      speaking: scoreValue.optional(),
      application: scoreValue.optional(),
    })
    .optional(),
  text: text(5000).optional(),
  notes: text(5000).optional(),
  completedAt: timestamp,
});

export const chunkSchema = z.object({
  id,
  languageId: id,
  expression: text(1000),
  translation: text(1000),
  category: z.enum(CHUNK_CATEGORIES),
  examples: z.array(text(2000)).max(50),
  usageNotes: text(5000).optional(),
  formality: z.enum(["formal", "neutral", "casual"]).optional(),
  notes: text(5000).optional(),
  materialId: id.optional(),
  learningUnitId: id.optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const vocabularySchema = z.object({
  id,
  languageId: id,
  word: text(300),
  pronunciation: text(300).optional(),
  translation: text(1000),
  partOfSpeech: text(50).optional(),
  exampleSentence: text(2000).optional(),
  exampleTranslation: text(2000).optional(),
  category: z.enum(VOCAB_CATEGORIES),
  mnemonic: text(2000).optional(),
  source: text(300).optional(),
  materialId: id.optional(),
  learningUnitId: id.optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const reviewCardSchema = z.object({
  id,
  itemType: z.enum(REVIEW_ITEM_TYPES),
  itemId: id,
  languageId: id,
  step: z.number().int().min(0).max(100),
  intervalDays: z.number().int().min(0).max(3650),
  dueDate: isoDate,
  reviewCount: z.number().int().min(0),
  lapses: z.number().int().min(0),
  lastGrade: z.enum(REVIEW_GRADES).optional(),
  lastReviewedAt: timestamp.optional(),
  createdAt: timestamp,
});

export const reviewLogSchema = z.object({
  id,
  cardId: id,
  itemType: z.enum(REVIEW_ITEM_TYPES),
  itemId: id,
  languageId: id,
  grade: z.enum(REVIEW_GRADES),
  date: isoDate,
  prevIntervalDays: z.number().int().min(0),
  nextIntervalDays: z.number().int().min(0),
  reviewedAt: timestamp,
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
    // Schema v2 tables; absent from v1 backups.
    materials: z.array(materialSchema).default([]),
    learningUnits: z.array(learningUnitSchema).default([]),
    learningActivities: z.array(learningActivitySchema).default([]),
    chunks: z.array(chunkSchema).default([]),
    vocabulary: z.array(vocabularySchema).default([]),
    reviewCards: z.array(reviewCardSchema).default([]),
    reviewLogs: z.array(reviewLogSchema).default([]),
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
  const d = result.data.data;
  const langIds = new Set(d.languages.map((l) => l.id));
  const withLanguage = [
    ...d.dailyTasks,
    ...d.studySessions,
    ...d.mistakes,
    ...d.realLifeUses,
    ...d.materials,
    ...d.learningUnits,
    ...d.learningActivities,
    ...d.chunks,
    ...d.vocabulary,
    ...d.reviewCards,
  ];
  const orphan = withLanguage.find((r) => !langIds.has(r.languageId));
  if (orphan) return { ok: false, error: `unknown languageId "${orphan.languageId}"` };
  const materialIds = new Set(d.materials.map((m) => m.id));
  const orphanUnit = d.learningUnits.find((u) => !materialIds.has(u.materialId));
  if (orphanUnit) return { ok: false, error: `unknown materialId "${orphanUnit.materialId}"` };
  const cardKeys = new Set<string>();
  for (const c of d.reviewCards) {
    const key = `${c.itemType}:${c.itemId}`;
    if (cardKeys.has(key)) return { ok: false, error: `duplicate review card for ${key}` };
    cardKeys.add(key);
  }
  return { ok: true, backup: result.data };
}

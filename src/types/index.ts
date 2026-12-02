/**
 * Core data model for Polyglot Lab.
 * See docs/DATA_MODEL.md for the rationale behind each entity.
 * All persisted records carry stable string ids and ISO timestamps.
 */

/** Learning methods that can appear in a daily plan. */
export const LEARNING_METHODS = [
  "chunks",
  "listening", // 100LS
  "reading", // SSS
  "vocabulary",
  "speaking",
] as const;
export type LearningMethod = (typeof LEARNING_METHODS)[number];

/** Percent weights per method. Values should sum to 100. */
export type MethodWeights = Record<LearningMethod, number>;

export interface Language {
  id: string;
  /** BCP 47 code, e.g. "en", "ja". */
  code: string;
  /** Name in the interface language, e.g. 英文. */
  name: string;
  /** Endonym, e.g. 日本語. */
  nativeName: string;
  /** Share of the daily study time, 0–100. Active languages sum to 100. */
  priority: number;
  currentLevel: string;
  targetLevel: string;
  /** Learning goal, e.g. "IELTS 8.0". */
  goal: string;
  isActive: boolean;
  startDate: string; // YYYY-MM-DD
  /** Accent colour used as a subtle identifier in the UI. */
  color: string;
  methodWeights: MethodWeights;
  /** Display order. */
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: "app";
  dailyTargetMinutes: number;
  /** Weekdays with no generated plan. 0 = Sunday … 6 = Saturday. */
  restDays: number[];
  /** Streaks are optional and never punish missed days. */
  showStreak: boolean;
  interfaceLanguage: "zh-Hant" | "en";
  translationLanguage: string;
  updatedAt: string;
}

export type TaskStatus = "pending" | "done" | "skipped";

/** One entry in a day's auto-generated plan. */
export interface DailyTask {
  id: string;
  date: string; // YYYY-MM-DD (local)
  languageId: string;
  method: LearningMethod;
  plannedMinutes: number;
  status: TaskStatus;
  completedAt?: string;
  order: number;
  createdAt: string;
}

/** A record of actual study time. Completing a task creates one. */
export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD (local)
  languageId: string;
  method: LearningMethod;
  durationMinutes: number;
  taskId?: string;
  materialId?: string;
  notes?: string;
  completedAt: string;
}

/* ------------------------------------------------------------------ */
/* Reserved for upcoming milestones. Tables exist in the DB schema so  */
/* exports stay forward compatible; there is no UI for them yet.       */
/* ------------------------------------------------------------------ */

/** Mistake Bank: errors from writing/speaking, re-tested periodically. */
export interface Mistake {
  id: string;
  languageId: string;
  /** Where it happened, e.g. "writing", "conversation". */
  context: string;
  original: string;
  correction: string;
  explanation?: string;
  category?: string; // grammar, word choice, particle, pronunciation…
  nextReviewAt?: string;
  reviewCount: number;
  resolved: boolean;
  createdAt: string;
}

/** Real-Life Application Tracker: actual use of a language outside study. */
export interface RealLifeUse {
  id: string;
  date: string; // YYYY-MM-DD
  languageId: string;
  /** e.g. "work", "friends", "travel". */
  situation: string;
  description: string;
  durationMinutes?: number;
  confidence?: 1 | 2 | 3 | 4 | 5;
  createdAt: string;
}

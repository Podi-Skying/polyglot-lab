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
  /**
   * Stop at the daily target (Kai's revamp, item B): once today's study time reaches it, Today offers no
   * more quests and the side quests fold away until tomorrow. Unset counts as on.
   */
  stopAtTarget?: boolean;
  /** Weekdays with no generated plan. 0 = Sunday … 6 = Saturday. */
  restDays: number[];
  /** Streaks are optional and never punish missed days. */
  showStreak: boolean;
  interfaceLanguage: "zh-Hant" | "en";
  translationLanguage: string;
  /** Spaced-repetition ladder in days. Index = card step. Default [0, 1, 3, 7, 14, 30]. */
  reviewIntervals: number[];
  /** Target number of new course units per language per day (2–3 recommended). */
  newUnitsPerDay: number;
  /** The RPG character's name. Game progress only: never a language level. */
  characterName?: string;
  /**
   * Language level, one record per language and source. Sources are kept apart: a self-assessment never
   * overwrites an exam result, and neither is the placement estimate (computed from re-test answers).
   */
  proficiency?: ProficiencyRecord[];
  updatedAt: string;
}

export const PROFICIENCY_SOURCES = ["self", "official"] as const;
export type ProficiencySource = (typeof PROFICIENCY_SOURCES)[number];

export interface ProficiencyRecord {
  id: string;
  languageId: string;
  source: ProficiencySource;
  /** The scale the value is on: CEFR, IELTS, JLPT … */
  framework: string;
  /** "B1–B2", "5.5", "below N5". */
  value: string;
  /** The exam date or the date of the self-assessment, when known (YYYY-MM-DD). */
  assessedOn?: string;
  note?: string;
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

/**
 * Where a session's minutes come from. Only "timer" is measured practice;
 * the others are self-reported and shown as such (see EVIDENCE_BASED_LEARNING.md).
 * Older rows have no source: a taskId means "task", otherwise "manual".
 */
export type SessionSource = "timer" | "task" | "manual";

/** A record of study time: measured by the study timer, or self-reported. */
export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD (local)
  languageId: string;
  method: LearningMethod;
  /** Active minutes for timer sessions (one decimal); reported minutes otherwise. */
  durationMinutes: number;
  source?: SessionSource;
  taskId?: string;
  materialId?: string;
  learningUnitId?: string;
  /** Timer sessions: when timing started and the last moment it counted. */
  startedAt?: string;
  lastActiveAt?: string;
  activeSeconds?: number;
  /** Visible but no interaction. Not counted as study time. */
  idleSeconds?: number;
  /** Started from "5-minute session". */
  short?: boolean;
  notes?: string;
  completedAt: string;
}

/* ------------------------------------------------------------------ */
/* Milestone 2: learning engine + materials foundation (schema v2)     */
/* ------------------------------------------------------------------ */

export const MATERIAL_TYPES = ["textbook", "listening", "reading", "real_life", "personal"] as const;
export type MaterialType = (typeof MATERIAL_TYPES)[number];

export const MATERIAL_STATUSES = ["not_started", "in_progress", "completed", "archived"] as const;
export type MaterialStatus = (typeof MATERIAL_STATUSES)[number];

export type MaterialSourceType = "manual" | "url" | "text" | "markdown" | "json" | "pdf";

/** A book, course, channel, article collection or personal set of sentences. */
export interface Material {
  id: string;
  title: string;
  languageId: string;
  type: MaterialType;
  sourceType: MaterialSourceType;
  sourceUrl?: string;
  fileName?: string;
  author?: string;
  estimatedLevel?: string;
  description?: string;
  learningMethods: LearningMethod[];
  status: MaterialStatus;
  isFavourite: boolean;
  /** Set when created from a built-in course frame, e.g. "dragon-english-100". */
  courseKey?: string;
  createdAt: string;
  updatedAt: string;
}

export const UNIT_STATUSES = ["new", "learning", "practising", "reviewing", "mastered"] as const;
export type UnitStatus = (typeof UNIT_STATUSES)[number];

/**
 * One independently practisable piece of a material, e.g. one of 100 sentences.
 * `prompt` is the cue shown for active recall (e.g. the Japanese/Chinese sentence);
 * `content` is the target-language text / reference answer.
 * Content imported by the learner stays in their browser only.
 */
export interface LearningUnit {
  id: string;
  materialId: string;
  languageId: string;
  unitNumber: number;
  title: string;
  prompt?: string;
  content?: string;
  translation?: string;
  grammarNotes?: string;
  pattern?: string;
  notes?: string;
  status: UnitStatus;
  createdAt: string;
  updatedAt: string;
}

export const ACTIVITY_TYPES = ["read", "understand", "extract", "listen", "imitate", "retrieve", "apply", "review", "assess"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ASSESSMENT_DIMENSIONS = ["understanding", "recall", "listening", "speaking", "application"] as const;
export type AssessmentDimension = (typeof ASSESSMENT_DIMENSIONS)[number];

/**
 * What was done with a unit. Progress and scores are derived from these rows
 * (nothing is stored twice). Self-assessment scores are 0–5 and are always
 * presented as self-assessment, never as an objective test.
 */
export interface LearningActivity {
  id: string;
  learningUnitId: string;
  materialId: string;
  languageId: string;
  date: string; // YYYY-MM-DD
  activityType: ActivityType;
  /** Recall attempt typed by the learner. */
  answer?: string;
  /** Review grade for "retrieve"/"review". This is the learner's own rating. */
  grade?: ReviewGrade;
  /** Automatic word-overlap score of `answer` vs the reference, 0–1. Separate from the self-rating. */
  autoScore?: number;
  autoVerdict?: RecallVerdict;
  /** Self-assessment for "assess". */
  scores?: Partial<Record<AssessmentDimension, number>>;
  /** Free-form application sentence for "apply". */
  text?: string;
  notes?: string;
  completedAt: string;
}

export const CHUNK_CATEGORIES = [
  "functional_words",
  "opinions",
  "reasons",
  "agreeing",
  "disagreeing",
  "clarification",
  "uncertainty",
  "suggestions",
  "comparisons",
  "conclusions",
  "daily_conversation",
  "self_introduction",
  "work",
  "education",
  "travel",
  "ielts_speaking",
  "ielts_writing",
  "academic",
  "other",
] as const;
export type ChunkCategory = (typeof CHUNK_CATEGORIES)[number];

export interface Chunk {
  id: string;
  languageId: string;
  expression: string;
  translation: string;
  category: ChunkCategory;
  examples: string[];
  usageNotes?: string;
  formality?: "formal" | "neutral" | "casual";
  notes?: string;
  materialId?: string;
  learningUnitId?: string;
  createdAt: string;
  updatedAt: string;
}

export const VOCAB_CATEGORIES = [
  "everyday",
  "academic",
  "professional",
  "travel",
  "technology",
  "idiom",
  "phrasal_verb",
  "collocation",
  "verb",
  "adjective",
  "particle",
  "kanji",
  "other",
] as const;
export type VocabCategory = (typeof VOCAB_CATEGORIES)[number];

export interface Vocabulary {
  id: string;
  languageId: string;
  word: string;
  pronunciation?: string;
  translation: string;
  partOfSpeech?: string;
  exampleSentence?: string;
  exampleTranslation?: string;
  category: VocabCategory;
  /** Multiple Track Attack: vivid / absurd personal association. */
  mnemonic?: string;
  source?: string;
  materialId?: string;
  learningUnitId?: string;
  /** Vocabulary themes this card belongs to (card game: docs/CARD_BOSS_SYSTEM.md). Seven-sin cards carry the sin id. */
  themeIds?: string[];
  collocations?: string[];
  /** Where `translation` came from when it wasn't written by the learner. */
  definitionSource?: "auto";
  /** A recorded pronunciation (public dictionary audio), looked up once and kept. No longer played. */
  audioUrl?: string;
  /** English facts from the public dictionary (Wiktionary), looked up once and kept: they feed the definition,
   *  synonym and English-definition questions. `checkedAt` marks the lookup even when nothing was found. */
  dictionary?: DictionaryFacts;
  /** A Leitner record carried over from an imported sheet. History only: the card is re-tested before it counts. */
  legacy?: LegacyLeitner;
  createdAt: string;
  updatedAt: string;
}

export interface DictionaryFacts {
  checkedAt: string;
  definition?: string;
  synonyms?: string[];
  antonyms?: string[];
  example?: string;
  /** First definition per part of speech (adjective, verb…). Absent on cards looked up before senses were kept. */
  senses?: { pos: string; definition: string; example?: string }[];
}

export interface LegacyLeitner {
  level: number;
  firstLearned?: string;
  lastReviewed?: string;
  nextReview?: string;
  /** The sheet's own id, e.g. D001-L7. */
  code?: string;
  /** The sin character named in the sheet, e.g. Lucifer. */
  character?: string;
  importedAt: string;
}

export const MISTAKE_CATEGORIES = [
  "grammar",
  "vocabulary",
  "word_order",
  "pronunciation",
  "listening",
  "natural_expression",
] as const;
export type MistakeCategory = (typeof MISTAKE_CATEGORIES)[number];

/** Mistake Bank: errors from writing/speaking/recall, re-tested on the review scheduler. */
export interface Mistake {
  id: string;
  languageId: string;
  /** Where it happened, e.g. "recall", "writing", "conversation". */
  context: string;
  original: string;
  correction: string;
  explanation?: string;
  category?: MistakeCategory;
  materialId?: string;
  learningUnitId?: string;
  resolved: boolean;
  createdAt: string;
  /** @deprecated v1 field; scheduling now lives in reviewCards. */
  nextReviewAt?: string;
  /** @deprecated v1 field; see reviewCards. */
  reviewCount?: number;
}

export const REVIEW_ITEM_TYPES = ["chunk", "vocabulary", "unit", "mistake"] as const;
export type ReviewItemType = (typeof REVIEW_ITEM_TYPES)[number];

export const RECALL_VERDICTS = ["correct", "almost", "incorrect"] as const;
export type RecallVerdict = (typeof RECALL_VERDICTS)[number];

export const REVIEW_GRADES = ["again", "hard", "good", "easy"] as const;
export type ReviewGrade = (typeof REVIEW_GRADES)[number];

/** Shared spaced-repetition state: exactly one card per reviewable item. */
export interface ReviewCard {
  id: string;
  itemType: ReviewItemType;
  itemId: string;
  languageId: string;
  /** Index into settings.reviewIntervals; may exceed it (intervals then double). */
  step: number;
  intervalDays: number;
  dueDate: string; // YYYY-MM-DD
  reviewCount: number;
  lapses: number;
  lastGrade?: ReviewGrade;
  lastReviewedAt?: string;
  createdAt: string;
}

export interface ReviewLog {
  id: string;
  cardId: string;
  itemType: ReviewItemType;
  itemId: string;
  languageId: string;
  grade: ReviewGrade;
  date: string;
  prevIntervalDays: number;
  nextIntervalDays: number;
  reviewedAt: string;
}

/** Real-Life Application Tracker: actual use of a language outside study. (UI: Milestone 6) */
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

/* ---------------------- Card collection & boss battles ---------------------- */
/* A vocabulary row is the card. Mastery is derived from CardAttempt evidence,  */
/* never stored, so it can't drift from what actually happened.                 */

export const CARD_SKILLS = ["recognition", "recall", "listening", "application"] as const;
export type CardSkill = (typeof CARD_SKILLS)[number];

export const CARD_ACTIVITIES = ["recognition", "recall", "listening", "spelling", "sentence_application", "delayed_review", "boss_battle", "grammar_workshop"] as const;
export type CardActivity = (typeof CARD_ACTIVITIES)[number];

/** Leitner levels 1–7 (Kai's box): each level doubles the review interval. */
export const MASTERY_LEVELS = [1, 2, 3, 4, 5, 6, 7] as const;
export type MasteryLevel = (typeof MASTERY_LEVELS)[number];

/** One answer about one card: the only thing mastery and card EXP are computed from. */
export interface CardAttempt {
  id: string;
  /** Vocabulary id. */
  cardId: string;
  languageId: string;
  date: string; // YYYY-MM-DD
  activityType: CardActivity;
  /** Which ability this answer is evidence for. */
  skill: CardSkill;
  isCorrect: boolean;
  hintUsed: boolean;
  answerRevealed: boolean;
  /** Identifies the exact question, so one sentence can't be the only proof twice. */
  questionId?: string;
  answer?: string;
  responseDurationMs?: number;
  battleRunId?: string;
  /**
   * Answered in a round's fix-up pass (a missed item asked again another way, docs/PRACTICE_FLOW.md §4).
   * It never moves the level: right is shown as "fixed", wrong costs no second level.
   */
  fixUp?: boolean;
  attemptedAt: string;
}

export interface Deck {
  id: string;
  languageId: string;
  name: string;
  themeId: string;
  cardIds: string[];
  createdAt: string;
  updatedAt: string;
}

export const BATTLE_STATUSES = ["in_progress", "victory", "defeat", "abandoned"] as const;
export type BattleStatus = (typeof BATTLE_STATUSES)[number];

export interface BattleRun {
  id: string;
  bossId: string;
  deckId?: string;
  languageId: string;
  date: string; // YYYY-MM-DD
  status: BattleStatus;
  /** Question ids in play order, fixed at the start. */
  questionIds: string[];
  /** Index of the next question. */
  cursor: number;
  currentPhase: number;
  currentBossHp: number;
  maxHp: number;
  startedAt: string;
  completedAt?: string;
  earnedExp: number;
  /** The explorer's hearts (combat.ts); missing on runs saved before hearts existed. */
  playerHp?: number;
  playerMaxHp?: number;
  /** Right answers in a row now, and the longest streak in this run. */
  combo?: number;
  bestCombo?: number;
  /** The skill chosen before the fight (combat.ts SkillId), and the lantern's full-strength hints left. */
  skill?: "heart" | "lantern" | "blade";
  freeHints?: number;
}

export interface BattleEvent {
  id: string;
  battleRunId: string;
  languageId: string;
  questionId: string;
  cardId: string;
  phase: number;
  answer: string;
  answerCorrect: boolean;
  hintUsed: boolean;
  damageDealt: number;
  /** Hearts the explorer lost on this turn, and the combo after it. */
  playerDamage?: number;
  comboAfter?: number;
  createdAt: string;
}

import type { AppSettings, Language, MethodWeights, ProficiencyRecord } from "@/types";
import { DEFAULT_REVIEW_INTERVALS } from "@/lib/scheduling/srs";

/**
 * Default method weights. Chosen so that the default 120-minute day
 * reproduces the schedule in docs/PRD.md §4.1:
 *   English 84 min  → Chunks 20 · 100LS 25 · SSS 20 · Vocabulary 9 · Speaking 10
 *   Japanese 36 min → Chunks 10 · 100LS 15 · SSS 7 · Vocabulary 2 · Speaking 2
 */
export const DEFAULT_WEIGHTS_EN: MethodWeights = {
  chunks: 24,
  listening: 30,
  reading: 24,
  vocabulary: 10,
  speaking: 12,
};

export const DEFAULT_WEIGHTS_JA: MethodWeights = {
  chunks: 28,
  listening: 42,
  reading: 19,
  vocabulary: 6,
  speaking: 5,
};

/** Balanced weights for languages added later. */
export const DEFAULT_WEIGHTS_GENERIC: MethodWeights = {
  chunks: 25,
  listening: 30,
  reading: 20,
  vocabulary: 15,
  speaking: 10,
};

export function defaultSettings(now: string): AppSettings {
  return {
    id: "app",
    dailyTargetMinutes: 120,
    restDays: [],
    showStreak: true,
    interfaceLanguage: "zh-Hant",
    translationLanguage: "zh-Hant",
    reviewIntervals: [...DEFAULT_REVIEW_INTERVALS],
    newUnitsPerDay: 2,
    proficiency: defaultProficiency(now),
    updatedAt: now,
  };
}

/**
 * The owner's starting levels (home page spec v1.0, §3). Each is its own record with its source, so a later
 * self-assessment or exam is added beside it and never overwrites it. Editable in Settings.
 */
export function defaultProficiency(now: string): ProficiencyRecord[] {
  return [
    { id: "prof-en-self", languageId: "lang-en", source: "self", framework: "CEFR", value: "B1–B2", updatedAt: now },
    { id: "prof-en-ielts", languageId: "lang-en", source: "official", framework: "IELTS", value: "5.5", note: "Overall band, an earlier result", updatedAt: now },
    { id: "prof-ja-self", languageId: "lang-ja", source: "self", framework: "JLPT", value: "below N5", updatedAt: now },
  ];
}

export function defaultLanguages(now: string, startDate: string): Language[] {
  return [
    {
      id: "lang-en",
      code: "en",
      name: "英文",
      nativeName: "English",
      priority: 70,
      currentLevel: "Upper-intermediate",
      targetLevel: "Advanced",
      goal: "IELTS 8.0、學術與職場溝通",
      isActive: true,
      startDate,
      color: "#2563EB",
      methodWeights: { ...DEFAULT_WEIGHTS_EN },
      order: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: "lang-ja",
      code: "ja",
      name: "日文",
      nativeName: "日本語",
      priority: 30,
      currentLevel: "Beginner",
      targetLevel: "Intermediate",
      goal: "流利的日常會話",
      isActive: true,
      startDate,
      color: "#D68A9E",
      methodWeights: { ...DEFAULT_WEIGHTS_JA },
      order: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/** Languages offered in "add language". Learning content stays separate from UI text. */
export const LANGUAGE_PRESETS: { code: string; name: string; nativeName: string; color: string }[] = [
  { code: "ko", name: "韓文", nativeName: "한국어", color: "#0D9488" },
  { code: "es", name: "西班牙文", nativeName: "Español", color: "#D97706" },
  { code: "fr", name: "法文", nativeName: "Français", color: "#7C3AED" },
  { code: "de", name: "德文", nativeName: "Deutsch", color: "#475569" },
  { code: "pt", name: "葡萄牙文", nativeName: "Português", color: "#059669" },
  { code: "id", name: "印尼文", nativeName: "Bahasa Indonesia", color: "#B45309" },
  { code: "th", name: "泰文", nativeName: "ภาษาไทย", color: "#BE185D" },
  { code: "vi", name: "越南文", nativeName: "Tiếng Việt", color: "#0369A1" },
  { code: "zh-Hans", name: "簡體中文", nativeName: "简体中文", color: "#DC2626" },
];

import type { LearningMethod, MaterialType } from "@/types";

/**
 * Built-in course frames. A frame is structure only (title, unit count,
 * methods). It never contains the book's text: the learner imports their own
 * copy's sentences, which stay in their browser (PRD §12.2).
 */
export interface CourseFrame {
  key: string;
  title: string;
  /** Target language code the course teaches. */
  languageCode: string;
  type: MaterialType;
  unitCount: number;
  estimatedLevel: string;
  learningMethods: LearningMethod[];
  /** Interface-language descriptions. */
  description: { "zh-Hant": string; en: string };
  promptHint: { "zh-Hant": string; en: string };
  contentHint: { "zh-Hant": string; en: string };
}

export const COURSE_FRAMES: CourseFrame[] = [
  {
    key: "dragon-english-100",
    title: "Dragon English 100 — Sentence Mastery Course",
    languageCode: "en",
    type: "textbook",
    unitCount: 100,
    estimatedLevel: "B1–B2",
    learningMethods: ["chunks", "speaking", "vocabulary"],
    description: {
      "zh-Hant":
        "以《ドラゴンイングリッシュ基本英文100》為基礎的 100 句精熟課程：理解、提取句塊、中翻英回想、句型應用、間隔複習。句子由你從自己的書匯入，只存在這個瀏覽器。",
      en: "A 100-sentence mastery course based on Dragon English Basic 100: understand, extract chunks, recall from the prompt, apply the pattern, review. You import the sentences from your own copy; they stay in this browser.",
    },
    promptHint: {
      "zh-Hant": "題目（日文或中文提示），每行一句並加上編號，例如「1. ……」",
      en: "Prompts (Japanese or Chinese cue), one per line, numbered like \"1. …\"",
    },
    contentHint: {
      "zh-Hant": "英文參考答案，每行一句並加上相同編號。可以先留空，之後再補。",
      en: "English reference answers with matching numbers. You can leave this empty and add them later.",
    },
  },
];

export function getCourseFrame(key: string | undefined): CourseFrame | undefined {
  return COURSE_FRAMES.find((c) => c.key === key);
}

"use client";

import { useI18n } from "@/i18n";

/**
 * The Japanese Word Shelf's own strings. `shelf` is page chrome and follows the interface language;
 * `quiz` is inside a question and is always English (Japanese is learned through Japanese and English).
 */
const SHELF = {
  "zh-Hant": {
    title: "言葉の棚 · 單字櫃",
    lore: "工房句子裡用到的字，一張一張收進來。學會了，組句子也更順。",
    collected: "已收集 {n} / {total} 個字",
    due: "{n} 張到期",
    collect: "收集下一批（{n} 個）",
    allCollected: "工房的字都收齊了",
    practise: "開始練習",
    nothing: "還沒有單字。先收集第一批。",
    back: "回到工房",
    backShelf: "回到單字櫃",
    roundDone: "練習完成",
    roundSummary: "第一次就答對 {c} / {n} 題",
    again: "再練一輪",
    levelUp: "{word} 升到 Lv.{level}",
    noun: "名詞",
    verb: "動詞",
    shelfLink: "單字櫃",
    shelfBody: "{n} / {total} 個字 · 讀音、意思、句子",
  },
  en: {
    title: "Word Shelf",
    lore: "The words the workshop's sentences use, one card at a time. Knowing them makes building sentences easier.",
    collected: "{n} / {total} words collected",
    due: "{n} due",
    collect: "Collect the next {n}",
    allCollected: "Every workshop word is collected",
    practise: "Practise",
    nothing: "No words yet. Collect the first few.",
    back: "Back to the workshop",
    backShelf: "Back to the shelf",
    roundDone: "Round complete",
    roundSummary: "{c} of {n} right first time",
    again: "Another round",
    levelUp: "{word} reached Lv.{level}",
    noun: "noun",
    verb: "verb",
    shelfLink: "Word Shelf",
    shelfBody: "{n} / {total} words · reading, meaning, sentences",
  },
} as const;

/** Inside a question: English only. */
export const JA_QUIZ = {
  "meaning-choice": "What does this word mean?",
  "reading-choice": "How is this word read?",
  "listen-choice": "Listen, then pick the word you heard.",
  "reading-type": "Type its reading in kana or romaji.",
  "produce-type": "Type the Japanese word for:",
  "context-type": "Fill the gap with the right word.",
  passage: "Complete the passage. Type one word in each gap.",
  passageAlso: "also right: {w}",
  passageWrong: "Not quite. The missed gaps: {a}",
  passageRevealed: "The answers: {a}",
  play: "Play",
  answerLabel: "Your answer",
  check: "Check",
  hint: "Hint: first kana",
  hintIs: "It starts with {k}",
  reveal: "Show answer",
  correct: "Correct",
  wrong: "Not quite. The answer is {a}",
  revealed: "The answer is {a}",
  next: "Next",
  finish: "Finish",
  example: "Example",
  typeNoun: "noun",
  typeVerb: "verb (polite form in the sentence)",
} as const;

export function useShelfText() {
  const { locale } = useI18n();
  return SHELF[locale === "en" ? "en" : "zh-Hant"];
}

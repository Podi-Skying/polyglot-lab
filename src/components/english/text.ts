"use client";

import { useI18n } from "@/i18n";

/** The Grammar Hall's page chrome, in the interface language. Text inside a question is EG_QUIZ (English). */
const HALL = {
  "zh-Hant": {
    title: "文法殿堂",
    titleEn: "The Grammar Hall",
    lore: "英文世界的文法：5 個大廳、16 個文法點，挑 B1–B2 和 IELTS 寫作最常用到的。每個文法點都是一張 Leitner 卡。",
    progress: "{done} / {total} 個文法點已練過",
    due: "{n} 個到期",
    continue: "繼續：{chapter}",
    review: "複習到期的文法",
    reviewNone: "今天沒有到期的文法",
    practise: "開始練習",
    again: "再練一次",
    hall: "第 {n} 廳",
    count: "{done} / {total}",
    new: "未開始",
    cleared: "已通關",
    clearHow: "每個文法點自己答對一次（不看規則、不看答案），這一廳就通關。",
    leftToClear: "還差 {n} 個文法點通關",
    canLevel: "{when}可升級",
    reportTitle: "這一輪的成果",
    reportMissed: "要再看一次",
    reportUp: "升級",
    reportDown: "答錯降一級，明天會再出現",
    reportWait: "{when}答對可升 Lv.{next}",
    reportMax: "已到最高級",
    levelRule: "等級只在文法點「到期」那天答對才會升，間隔是 1、2、4、8… 天。今天多練不會升級，但能加深記憶。",
    hallCleared: "{hall}通關！",
    hallLeft: "{hall}：還差 {n} 個文法點通關",
    nextHall: "前往下一廳：{hall}",
    finishHall: "再練一輪，把這廳通關",
    allCleared: "五個大廳都通關了。接下來每天複習到期的文法點，讓等級往上爬。",
    reviewMore: "繼續複習（{n} 個到期）",
    today: "今天",
    tomorrow: "明天",
    inDays: "{n} 天後",
    rule: "規則",
    back: "回到文法殿堂",
    world: "回到英文世界",
    entryTitle: "文法殿堂",
    entryBody: "{done} / {total} 個文法點 · 時態、冠詞、子句、動詞、連接詞",
    roundDone: "練習完成",
    roundSummary: "第一次就答對 {c} / {n} 題",
    levelUp: "{point} 升到 Lv.{level}",
    needEnglish: "先在語言設定裡加入英文，才能進入文法殿堂。",
    questReview: "複習 {n} 個到期的英文文法點",
    questReviewBody: "文法點和單字卡一樣按 Leitner 排程回來；趁還記得，再寫一次。",
  },
  en: {
    title: "The Grammar Hall",
    titleEn: "",
    lore: "Grammar for the English realm: five halls and 16 points, chosen for B1–B2 and IELTS Writing. Each point is a Leitner card.",
    progress: "{done} / {total} points practised",
    due: "{n} due",
    continue: "Continue: {chapter}",
    review: "Review due grammar",
    reviewNone: "No grammar due today",
    practise: "Practise",
    again: "Practise again",
    hall: "Hall {n}",
    count: "{done} / {total}",
    new: "Not started",
    cleared: "Cleared",
    clearHow: "Answer each point correctly once on your own (no rule, no answer shown) to clear the hall.",
    leftToClear: "{n} more to clear",
    canLevel: "can level up {when}",
    reportTitle: "This round",
    reportMissed: "Look again",
    reportUp: "Level up",
    reportDown: "Dropped a level after a miss; it comes back tomorrow",
    reportWait: "Right again {when} to reach Lv.{next}",
    reportMax: "Top level",
    levelRule: "A point levels up only when it's due and you get it right. The gaps are 1, 2, 4, 8… days. Extra practice today won't level it up, but it makes the rule stick.",
    hallCleared: "{hall} cleared!",
    hallLeft: "{hall}: {n} more to clear",
    nextHall: "Next hall: {hall}",
    finishHall: "Practise again to clear this hall",
    allCleared: "All five halls are cleared. Now review due points each day to raise their levels.",
    reviewMore: "Keep reviewing ({n} due)",
    today: "today",
    tomorrow: "tomorrow",
    inDays: "in {n} days",
    rule: "Rule",
    back: "Back to the Grammar Hall",
    world: "Back to the English realm",
    entryTitle: "The Grammar Hall",
    entryBody: "{done} / {total} points · tenses, articles, clauses, verbs, linking",
    roundDone: "Round complete",
    roundSummary: "{c} of {n} right first time",
    levelUp: "{point} reached Lv.{level}",
    needEnglish: "Add English in Languages to enter the Grammar Hall.",
    questReview: "Review {n} due English grammar points",
    questReviewBody: "Grammar points come back on the same Leitner schedule as word cards. Write them once more while they're fresh.",
  },
} as const;

export type HallText = (typeof HALL)[keyof typeof HALL];

/** "today", "tomorrow" or "in 3 days" for a due date. */
export function whenLabel(date: string, today: string, H: HallText): string {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
  if (days <= 0) return H.today;
  if (days === 1) return H.tomorrow;
  return H.inDays.replace("{n}", String(days));
}

export function useHallText(): HallText {
  const { locale } = useI18n();
  return HALL[locale === "en" ? "en" : "zh-Hant"];
}

/** Inside a question: English only. */
export const EG_QUIZ = {
  choose: "Choose the words that fit the gap.",
  type: "Type the words that fit the gap.",
  fix: "The highlighted part is wrong. Type the correct words.",
  lesson: "Before you start",
  start: "Start",
  answerLabel: "Your answer",
  check: "Check",
  hint: "Show the rule",
  reveal: "Show answer",
  correct: "Correct",
  wrong: "Not quite. The answer is: {a}",
  revealed: "The answer is: {a}",
  why: "Why",
  rule: "Rule",
  next: "Next",
  finish: "Finish",
  noArticle: "(no article)",
} as const;

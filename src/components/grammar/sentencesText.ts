"use client";

import { useI18n } from "@/i18n";

/** Page chrome, in the interface language. Text inside a question is QUIZ (English). */
const TEXT = {
  "zh-Hant": {
    title: "例句書房",
    lore: "Dragon English 100 的日文句子：先看懂英文意思，再認出日文。從短句開始。",
    empty: "還沒有句子。先在英文的 Dragon English 100 教材匯入你書上的句子（日文題目和英文答案），這裡會自動出現日文版。",
    progress: "{u} / {n} 句看懂 · {r} 句認得",
    back: "回到例句書房",
    workshop: "回到日語工房",
    stage1: "① 看懂",
    stage2: "② 認得",
    loadingReadings: "正在載入假名讀音（第一次約 18 MB）…",
    noReadings: "讀音工具載入失敗，先顯示原句。連上網路後重新整理就會出現假名。",
    tapChunk: "點一段：聽發音、看英文意思",
    understood: "我看懂這句了",
    understoodDone: "已看懂",
    readAll: "朗讀整句",
    lookup: "查詢中…",
    noGloss: "字典裡沒有這個詞的英文解釋",
    hubTitle: "例句書房",
    hubBody: "{n} 句 Dragon English 100 的日文句子 · {u} 句看懂",
    hubEmpty: "匯入英文版 Dragon English 100 的句子後，日文版會出現在這裡",
  },
  en: {
    title: "Sentence Study",
    lore: "The Japanese sentences of Dragon English 100: understand them from the English, then recognise them. Short ones first.",
    empty: "No sentences yet. Import your book's sentences (Japanese prompts and English answers) into the English Dragon English 100 course; the Japanese version appears here by itself.",
    progress: "{u} / {n} understood · {r} recognised",
    back: "Back to Sentence Study",
    workshop: "Back to the Word Workshop",
    stage1: "① Understand",
    stage2: "② Recognise",
    loadingReadings: "Loading kana readings (about 18 MB the first time)…",
    noReadings: "The reading tool didn't load, so the sentence is shown without kana. Reload when you're online.",
    tapChunk: "Tap a chunk to hear it and see its meaning",
    understood: "I understand this sentence",
    understoodDone: "Understood",
    readAll: "Read the sentence",
    lookup: "Looking up…",
    noGloss: "No English meaning in the dictionary for this word",
    hubTitle: "Sentence Study",
    hubBody: "{n} Japanese sentences from Dragon English 100 · {u} understood",
    hubEmpty: "Import the English Dragon English 100 sentences and the Japanese version appears here",
  },
} as const;

export function useSentenceText() {
  const { locale } = useI18n();
  return TEXT[locale === "en" ? "en" : "zh-Hant"];
}

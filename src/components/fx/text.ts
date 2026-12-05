"use client";

import { useI18n } from "@/i18n";

/** The effects' own few strings, kept apart from the shared dictionaries. */
const TEXT = {
  "zh-Hant": {
    evolved: "回憶紀錄確認升級",
    skip: "略過",
    rewardTitle: "任務完成",
    rewardExp: "獲得 EXP",
    rewardQuest: "任務狀態",
    rewardDone: "已完成",
    rewardUnlocked: "解鎖",
    rewardClose: "繼續",
    levelUpTitle: "探險者升級",
    levelUpBody: "探險者等級 {n} · {rank}",
    levelUpNote: "這是遊戲角色等級，不是語言程度。",
    newTitle: "新稱號",
    bossEncounter: "遭遇",
    bossPhase: "共 {n} 個階段 · HP {hp}",
    fxLabel: "畫面特效",
    fxFull: "完整",
    fxReduced: "精簡",
    fxHint: "精簡會關掉粒子與移動，只留顏色提示。系統的「減少動態效果」也會自動精簡。",
    sfxLabel: "音效",
    sfxOn: "開",
    sfxOff: "關",
    sfxHint: "答對、答錯、連擊、獲得 EXP 與升級時的短音效。不影響單字發音。",
    heroLevel: "探險者 Lv.{n}",
    streak: "連對 ×{n}",
    roundExp: "本輪 +{n} EXP",
  },
  en: {
    evolved: "Confirmed by your recall record",
    skip: "Skip",
    rewardTitle: "Quest complete",
    rewardExp: "EXP earned",
    rewardQuest: "Quest",
    rewardDone: "Completed",
    rewardUnlocked: "Unlocked",
    rewardClose: "Continue",
    levelUpTitle: "Explorer Level Up",
    levelUpBody: "Explorer level {n} · {rank}",
    levelUpNote: "This is your game character's level, not a language level.",
    newTitle: "New title",
    bossEncounter: "Encounter",
    bossPhase: "{n} phases · HP {hp}",
    fxLabel: "Visual effects",
    fxFull: "Full",
    fxReduced: "Reduced",
    fxHint: "Reduced turns off particles and movement and keeps colour cues. Your system's reduced-motion setting does this too.",
    sfxLabel: "Sound effects",
    sfxOn: "On",
    sfxOff: "Off",
    sfxHint: "Short cues for right and wrong answers, streaks, EXP and level-ups. Word pronunciation is not affected.",
    heroLevel: "Explorer Lv.{n}",
    streak: "Streak ×{n}",
    roundExp: "This round +{n} EXP",
  },
} as const;

export function useFxText() {
  const { locale } = useI18n();
  return locale === "en" ? TEXT.en : TEXT["zh-Hant"];
}

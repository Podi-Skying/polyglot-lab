"use client";

import { useI18n } from "@/i18n";
import type { SpeakFailure } from "@/lib/speech/speak";

/** Read-aloud messages: why a button stayed silent, and the read-aloud check panel. */
const TEXT = {
  "zh-Hant": {
    reasons: {
      empty: "沒有可以朗讀的文字",
      unsupported: "這個瀏覽器不支援朗讀",
      "no-voice": "這台裝置沒有日文語音。請到系統設定的「語音／朗讀」加入日文語音（例如 Kyoko），或改用 Safari／Chrome",
      silent: "裝置語音沒有出聲：請確認音量、靜音開關，或重新整理頁面",
      error: "裝置語音發生錯誤，請再按一次",
      natural: "自然語音還沒準備好或無法播放",
      clip: "預錄音檔無法播放",
    } satisfies Record<SpeakFailure, string>,
    title: "朗讀檢查",
    close: "關閉朗讀檢查",
    engines: "這台裝置的朗讀引擎",
    natural: "英文自然語音",
    naturalStates: { idle: "尚未下載", loading: "下載中 {p}%", ready: "可以使用", failed: "載入失敗（改用裝置語音）", unsupported: "這個瀏覽器不支援", device: "已關閉（設定裡選了裝置語音）" },
    deviceEn: "裝置英文語音",
    deviceJa: "裝置日文語音",
    none: "沒有",
    notListed: "瀏覽器還沒列出語音",
    clips: "預錄日文句子",
    clipsN: "{n} 句",
    onPage: "本頁朗讀按鈕：{n} 個",
    testAll: "逐一測試本頁",
    testing: "測試中 {i}/{n}…",
    stop: "停止",
    summary: "{ok} 個有聲音、{fail} 個沒聲音",
    failures: "沒聲音的按鈕",
    log: "最近的朗讀紀錄",
    logEmpty: "還沒有朗讀紀錄。按任何朗讀按鈕，這裡就會記下用了哪個引擎、有沒有出聲。",
    engineNames: { clip: "預錄音檔", natural: "自然語音", device: "裝置語音" },
    auto: "自動",
    hint: "綠框＝有出聲，紅框＝沒聲音（滑鼠移上去看原因）。測試會照順序播放本頁每個按鈕。",
    settingsLabel: "朗讀檢查模式",
    settingsHint: "在每一頁顯示朗讀檢查面板：列出這台裝置有哪些語音、標出沒聲音的按鈕，也能一次測試整頁。",
    tryEn: "測試英文",
    tryJa: "測試日文",
  },
  en: {
    reasons: {
      empty: "Nothing to read",
      unsupported: "This browser can't read aloud",
      "no-voice": "This device has no Japanese voice. Add one in the system's speech / spoken content settings (e.g. Kyoko), or use Safari or Chrome",
      silent: "The device voice made no sound: check the volume, the mute switch, or reload the page",
      error: "The device voice failed; tap again",
      natural: "The natural voice isn't ready or couldn't play",
      clip: "The recording couldn't play",
    } satisfies Record<SpeakFailure, string>,
    title: "Read-aloud check",
    close: "Close the read-aloud check",
    engines: "Voices on this device",
    natural: "Natural English voice",
    naturalStates: { idle: "Not downloaded", loading: "Downloading {p}%", ready: "Ready", failed: "Failed to load (device voice used)", unsupported: "Not supported by this browser", device: "Off (device voice chosen in Settings)" },
    deviceEn: "Device English voice",
    deviceJa: "Device Japanese voice",
    none: "None",
    notListed: "Voices not listed yet",
    clips: "Recorded Japanese lines",
    clipsN: "{n} lines",
    onPage: "Read-aloud buttons on this page: {n}",
    testAll: "Test every button",
    testing: "Testing {i}/{n}…",
    stop: "Stop",
    summary: "{ok} with sound, {fail} silent",
    failures: "Silent buttons",
    log: "Recent read-alouds",
    logEmpty: "Nothing read yet. Tap any read-aloud button and it shows here: which voice, and whether it made a sound.",
    engineNames: { clip: "Recording", natural: "Natural voice", device: "Device voice" },
    auto: "auto",
    hint: "Green = made a sound, red = silent (hover for why). The test plays every button on this page in turn.",
    settingsLabel: "Read-aloud check",
    settingsHint: "Shows a panel on every page: the voices this device has, silent buttons marked, and a test of every button on the page.",
    tryEn: "Try English",
    tryJa: "Try Japanese",
  },
} as const;

export function useSpeechReasonText() {
  const { locale } = useI18n();
  return TEXT[locale === "en" ? "en" : "zh-Hant"];
}

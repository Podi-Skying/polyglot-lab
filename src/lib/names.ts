"use client";

import { useI18n } from "@/i18n";
import type { Language } from "@/types";
import type { BossDef, RegionDef, SinDef, ThemeDef } from "@/data/realms";

/** English names for the preset languages, shown when the interface is in English. */
export const LANGUAGE_EN: Record<string, string> = {
  en: "English",
  ja: "Japanese",
  ko: "Korean",
  es: "Spanish",
  fr: "French",
  de: "German",
  pt: "Portuguese",
  id: "Indonesian",
  th: "Thai",
  vi: "Vietnamese",
  "zh-Hans": "Simplified Chinese",
};

/**
 * Game and language names in the interface language. The Chinese interface keeps
 * both names where it showed both ("遺忘洞窟 · The Forgotten Cavern"); the English
 * interface shows English only.
 */
export function useNames() {
  const { locale } = useI18n();
  const en = locale === "en";
  return {
    en,
    region: (r: RegionDef) => (en ? r.nameEn : r.name),
    regionFull: (r: RegionDef) => (en ? r.nameEn : `${r.name} · ${r.nameEn}`),
    subject: (r: RegionDef) => (en ? r.subjectEn : r.subject),
    lore: (r: RegionDef) => (en ? r.loreEn : r.lore),
    theme: (x: ThemeDef) => (en ? x.nameEn : x.name),
    boss: (b: BossDef) => (en ? b.name : b.nameZh),
    bossDescription: (b: BossDef) => (en ? b.descriptionEn : b.description),
    sin: (s: SinDef) => (en ? s.nameEn : s.nameZh),
    element: (s: SinDef) => (en ? s.elementEn : s.element),
    topics: (s: SinDef) => (en ? s.topicsEn : s.topics),
    language: (l: Pick<Language, "code" | "name"> | undefined) => (l ? (en && LANGUAGE_EN[l.code]) || l.name : ""),
  };
}

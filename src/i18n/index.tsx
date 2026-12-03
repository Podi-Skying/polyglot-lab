"use client";

import { createContext, useContext } from "react";
import { zhHant, type Dictionary } from "./zh-Hant";
import { en } from "./en";

export const dictionaries = { "zh-Hant": zhHant, en } as const;
export type Locale = keyof typeof dictionaries;

const I18nContext = createContext<{ t: Dictionary; locale: Locale }>({ t: zhHant, locale: "zh-Hant" });

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <I18nContext.Provider value={{ t: dictionaries[locale] ?? zhHant, locale }}>{children}</I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}

/** English nouns that follow a count in the dictionaries; "1 cards" becomes "1 card". */
const SINGULAR = /\b1 ((?:[a-z]+ )?)(card|word|day|minute|item|mistake|sentence|chunk|unit|task|exercise|review)s\b/gi;

/** Replace {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)).replace(SINGULAR, "1 $1$2");
}

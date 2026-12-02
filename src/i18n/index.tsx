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

/** Replace {name} placeholders. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}

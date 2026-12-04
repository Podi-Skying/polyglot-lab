"use client";

import { Loading } from "@/components/ui/Loading";
import { createContext, useContext, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ensureSeeded, getDB } from "@/lib/db";
import { ensureDailyPlan } from "@/lib/db/actions";
import type { AppSettings, Language } from "@/types";
import { I18nProvider, dictionaries, fmt } from "@/i18n";
import { LANGUAGE_EN } from "@/lib/names";
import { useToday } from "@/hooks/useToday";

interface AppData {
  settings: AppSettings;
  languages: Language[];
  today: string;
}

const AppContext = createContext<AppData | null>(null);

export function useAppData(): AppData {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppData must be used inside <AppProvider>");
  return ctx;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const today = useToday();

  useEffect(() => {
    ensureSeeded()
      .then(() => {
        setReady(true);
        // Signed in with Google on this device: bring in changes from other devices and keep them in step.
        void import("@/lib/sync/sync").then((m) => m.startAutoSync());
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, []);

  const settings = useLiveQuery<AppSettings | undefined>(() => (ready ? getDB().settings.get("app") : undefined), [ready]);
  const languages = useLiveQuery<Language[] | undefined>(
    () => (ready ? getDB().languages.orderBy("order").toArray() : undefined),
    [ready],
  );

  // Personal Learning Mode: today's plan is generated automatically on first open.
  useEffect(() => {
    if (ready && settings) ensureDailyPlan(today).catch((e) => setError(String(e)));
  }, [ready, today, settings]);

  const t = dictionaries[settings?.interfaceLanguage ?? "zh-Hant"];

  useEffect(() => {
    document.documentElement.lang = settings?.interfaceLanguage ?? "zh-Hant";
  }, [settings?.interfaceLanguage]);

  if (error) {
    return (
      <div role="alert" className="mx-auto max-w-lg p-6 text-sm">
        <p className="font-semibold text-error">{t.errors.storageUnavailable}</p>
        <p className="mt-2 text-muted">{fmt(t.errors.generic, { error })}</p>
      </div>
    );
  }

  // Preset languages are stored with Chinese names; the English interface shows English ones.
  // Display only: nothing below writes a language's name back.
  const en = settings?.interfaceLanguage === "en";
  const shown = en && languages ? languages.map((l) => (LANGUAGE_EN[l.code] ? { ...l, name: LANGUAGE_EN[l.code] } : l)) : languages;

  if (!ready || !settings || !shown) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Loading label={t.loading} />
      </div>
    );
  }

  return (
    <I18nProvider locale={settings.interfaceLanguage}>
      <AppContext.Provider value={{ settings, languages: shown, today }}>{children}</AppContext.Provider>
    </I18nProvider>
  );
}

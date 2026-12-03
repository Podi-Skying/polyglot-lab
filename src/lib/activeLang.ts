"use client";

import { useSyncExternalStore } from "react";

/**
 * The language world the player is in. Picked with the portals in the sidebar (English by default);
 * every page that isn't tied to one language (today, card book, review, learn, growth log) shows only
 * this language, so English and Japanese never mix on one screen. Kept in this browser only.
 */
export type ActiveLang = "en" | "ja";
const KEY = "pl-lang";
const listeners = new Set<() => void>();
let chosen: ActiveLang | null = null;

function read(): ActiveLang {
  if (chosen) return chosen;
  try {
    chosen = localStorage.getItem(KEY) === "ja" ? "ja" : "en";
  } catch {
    chosen = "en";
  }
  return chosen;
}

export function activeLang(): ActiveLang {
  return typeof window === "undefined" ? "en" : read();
}

export function setActiveLang(lang: ActiveLang) {
  if (activeLang() === lang) return;
  chosen = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    // storage blocked: the choice lasts for this visit
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  // Another tab switching portals moves this one too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    chosen = null;
    l();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

export function useActiveLang(): ActiveLang {
  return useSyncExternalStore(subscribe, activeLang, () => "en");
}

/** The stored language row id for a portal ("lang-en" / "lang-ja" in the seed). */
export function langIdOf(languages: { id: string; code: string }[], lang: ActiveLang): string | undefined {
  return languages.find((l) => l.code === lang)?.id;
}

/** Which language a page belongs to: the seven sins are English, the Word Workshop is Japanese. */
export function langOfPath(pathname: string): ActiveLang | null {
  if (pathname.startsWith("/grammar")) return "ja";
  if (["/world", "/train", "/boss", "/battle", "/english-grammar"].some((p) => pathname.startsWith(p))) return "en";
  return null;
}

/** Each portal's own world map: the English realm, or the Word Workshop. */
export const WORLD_HOME: Record<ActiveLang, string> = { en: "/world/", ja: "/grammar/" };

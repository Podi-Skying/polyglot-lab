"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import type { SpeechLang } from "./device";

/**
 * The read-aloud check: a switch in Settings that shows a panel on every page, marks each read-aloud button
 * green or red after it plays, and can test every button on the page in turn. The buttons register here
 * while they are on screen.
 */

const KEY = "pl-speech-check";
let on = false;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    on = localStorage.getItem(KEY) === "1";
  } catch {
    on = false;
  }
}

export function useSpeechCheck() {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return on;
    },
    () => false,
  );
}

export function setSpeechCheck(next: boolean) {
  load();
  on = next;
  try {
    if (next) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: lasts for this visit
  }
  emit();
}

/* -------------------------------- registry -------------------------------- */

export interface SpeechButtonInfo {
  text: string;
  lang: SpeechLang;
}

const buttons = new Map<HTMLElement, SpeechButtonInfo>();
let version = 0;
const bump = () => {
  version++;
  emit();
};

export function registerSpeechButton(el: HTMLElement, info: SpeechButtonInfo) {
  buttons.set(el, info);
  bump();
  return () => {
    buttons.delete(el);
    bump();
  };
}

/** The read-aloud buttons on screen, in page order. */
export function speechButtons(): [HTMLElement, SpeechButtonInfo][] {
  return [...buttons].filter(([el]) => el.isConnected).sort(([a], [b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

/** Re-renders when buttons come and go. */
export function useSpeechButtonsVersion() {
  return useSyncExternalStore(
    subscribe,
    () => version,
    () => 0,
  );
}

/** For a read-aloud control that isn't a SpeakButton: registers it with the check while it is on screen. */
export function useSpeechTarget<T extends HTMLElement>(text: string | undefined, lang: SpeechLang) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !text?.trim()) return;
    el.setAttribute("data-speech-button", lang);
    return registerSpeechButton(el, { text, lang });
  }, [text, lang]);
  return ref;
}

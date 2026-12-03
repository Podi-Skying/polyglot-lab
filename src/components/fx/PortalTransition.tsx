"use client";

import { useEffect, useState } from "react";
import { fxLevel } from "@/lib/fx";

export type PortalLang = "en" | "ja";
const EVENT = "pl:portal";

/** Call from the click that picks a language; navigation goes ahead as usual, the portal plays over it. */
export function openPortal(lang: PortalLang) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: lang }));
}

const RUNES: Record<PortalLang, string[]> = {
  // Scholarly letters for English, kana and workshop marks for Japanese.
  en: ["Æ", "Þ", "Ω", "ð", "Σ", "ℵ", "A", "ſ", "Ψ", "Ð", "Λ", "Φ"],
  ja: ["あ", "言", "の", "葉", "ん", "工", "語", "を", "は", "学", "に", "房"],
};
const MOTES: Record<PortalLang, string[]> = {
  en: ["a", "e", "r", "s", "t", "w", "o", "d"],
  ja: ["", "", "", "", "", "", "", ""],
};
const MS = 850;

/**
 * The portal you pass through when choosing a language: the realm's book emblem wakes with a gold glow,
 * runes light one by one around it, motes spiral inward, then the portal opens in layered light and fades
 * into the new world. About 850 ms; any tap or key skips it. It never takes pointer input itself, so it
 * cannot block the page underneath. Reduced effects: a short tinted fade only.
 */
export function PortalTransition() {
  const [run, setRun] = useState<{ lang: PortalLang; id: number; reduced: boolean } | null>(null);

  useEffect(() => {
    const start = (e: Event) => setRun({ lang: (e as CustomEvent<PortalLang>).detail, id: Date.now(), reduced: fxLevel() === "reduced" });
    window.addEventListener(EVENT, start);
    return () => window.removeEventListener(EVENT, start);
  }, []);

  useEffect(() => {
    if (!run) return;
    const end = () => setRun(null);
    const timer = window.setTimeout(end, run.reduced ? 260 : MS);
    // Skippable: the next tap or key press ends it at once.
    const skip = () => end();
    const arm = window.setTimeout(() => {
      window.addEventListener("pointerdown", skip, { once: true });
      window.addEventListener("keydown", skip, { once: true });
    }, 60);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(arm);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [run]);

  if (!run) return null;
  const { lang } = run;
  if (run.reduced) return <div key={run.id} className={`portal portal--reduced portal--${lang}`} aria-hidden />;
  return (
    <div key={run.id} className={`portal portal--${lang}`} aria-hidden>
      <div className="portal__veil" />
      <svg className="portal__ring" viewBox="-160 -160 320 320">
        <circle r="128" className="portal__circle" />
        <circle r="112" className="portal__circle portal__circle--thin" />
        {RUNES[lang].map((g, i) => {
          const a = (i / RUNES[lang].length) * Math.PI * 2 - Math.PI / 2;
          return (
            <text key={i} x={Math.cos(a) * 120} y={Math.sin(a) * 120} className="portal__rune" style={{ animationDelay: `${80 + i * 28}ms` }}>
              {g}
            </text>
          );
        })}
      </svg>
      <div className="portal__motes">
        {MOTES[lang].map((m, i) => (
          <i key={i} style={{ ["--a" as string]: `${i * 45 + 20}deg`, animationDelay: `${i * 22}ms` }}>
            {m}
          </i>
        ))}
      </div>
      {/* The realm's emblem: an open book. */}
      <svg className="portal__book" viewBox="0 0 64 48">
        <path d="M32 10 C24 4 12 4 4 7 V42 C12 39 24 39 32 45 C40 39 52 39 60 42 V7 C52 4 40 4 32 10 Z" />
        <path d="M32 10 V45" />
      </svg>
      <div className="portal__light" />
    </div>
  );
}

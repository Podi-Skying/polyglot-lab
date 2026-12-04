"use client";

import { useEffect, useState } from "react";
import type { Reading } from "./Jp";

const KEY = "pl-ja-reading";

/** Which reading aids (kana above, romaji below) are on: one choice for the whole Japanese workshop. */
export function useJaReading() {
  const [reading, setReadingState] = useState<Reading>({ kana: true, romaji: false });
  // Remembered per browser; the pages work the same without it.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved && typeof saved.kana === "boolean" && typeof saved.romaji === "boolean") setReadingState(saved);
    } catch {
      // storage blocked: keep the default
    }
  }, []);
  const setReading = (next: Reading) => {
    setReadingState(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // storage blocked: the choice lasts for this visit
    }
  };
  return [reading, setReading] as const;
}

/** The two switches for the reading aids. */
export function ReadingToggles({ reading, onChange, kanaLabel, romajiLabel }: { reading: Reading; onChange: (r: Reading) => void; kanaLabel: string; romajiLabel: string }) {
  return (
    <>
      <label className="flex min-h-11 cursor-pointer items-center gap-1.5">
        <input type="checkbox" checked={reading.kana} onChange={(e) => onChange({ ...reading, kana: e.target.checked })} className="size-4 accent-[var(--primary)]" />
        {kanaLabel}
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-1.5">
        <input type="checkbox" checked={reading.romaji} onChange={(e) => onChange({ ...reading, romaji: e.target.checked })} className="size-4 accent-[var(--primary)]" />
        {romajiLabel}
      </label>
    </>
  );
}

"use client";

import { particleRomaji, toRomaji } from "@/lib/japanese/romaji";

/** Which reading aids are on: kana above, romaji below. Each can be switched on its own. */
export interface Reading {
  kana: boolean;
  romaji: boolean;
}

const isKanaOnly = (s: string) => /^[぀-ヿー]+$/.test(s);

/**
 * Japanese text with optional kana above and romaji below. The lines are kept
 * even when empty, so words side by side stay on one baseline.
 */
export function Jp({ text, kana, reading, particle, className = "" }: { text: string; kana?: string; reading: Reading; particle?: boolean; className?: string }) {
  if (!reading.kana && !reading.romaji) return <span lang="ja" className={className}>{text}</span>;
  const k = kana ?? text;
  const showKana = reading.kana && !isKanaOnly(text);
  const romaji = particle ? particleRomaji(text) : toRomaji(k);
  return (
    <span className={`inline-flex flex-col items-center align-bottom leading-tight ${className}`}>
      {reading.kana && (
        <span lang="ja" className="text-[0.55em] font-normal text-muted" aria-hidden={!showKana}>
          {showKana ? k : " "}
        </span>
      )}
      <span lang="ja">{text}</span>
      {reading.romaji && (
        <span className="text-[0.5em] font-normal tracking-wide text-[var(--mist)]" lang="ja-Latn">
          {romaji || " "}
        </span>
      )}
    </span>
  );
}

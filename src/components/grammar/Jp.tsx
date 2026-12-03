"use client";

import { morae, particleRomaji, romajiPerMora, rubySegments, toRomaji } from "@/lib/japanese/romaji";

/** Which reading aids are on: kana above, romaji below. Each can be switched on its own. */
export interface Reading {
  kana: boolean;
  romaji: boolean;
}

const BLANK = " ";

/** One column: reading above, the characters, romaji below. Empty lines keep neighbours on one baseline. */
function Column({ top, text, bottom, reading }: { top?: string; text: string; bottom?: string; reading: Reading }) {
  return (
    <span className="inline-flex flex-col items-center leading-tight">
      {reading.kana && (
        <span className="text-[0.5em] font-normal whitespace-nowrap text-muted" aria-hidden={!top}>
          {top || BLANK}
        </span>
      )}
      <span>{text}</span>
      {reading.romaji && (
        <span className="text-[0.45em] font-normal whitespace-nowrap text-[var(--mist)]" lang="ja-Latn">
          {bottom || BLANK}
        </span>
      )}
    </span>
  );
}

/**
 * Japanese text with optional kana and romaji placed on the characters they belong to:
 * furigana only over the kanji (飲 の / みます), romaji under each kanji run or kana.
 */
export function Jp({ text, kana, reading, particle, placeholder, className = "" }: { text: string; kana?: string; reading: Reading; particle?: boolean; placeholder?: boolean; className?: string }) {
  if ((!reading.kana && !reading.romaji) || placeholder) {
    if (!placeholder || (!reading.kana && !reading.romaji)) return <span lang="ja" className={className}>{text}</span>;
    return (
      <span lang="ja" className={`inline-flex items-end ${className}`}>
        <Column text={text} reading={reading} />
      </span>
    );
  }
  if (particle)
    return (
      <span lang="ja" className={`inline-flex items-end ${className}`}>
        <Column text={text} bottom={particleRomaji(text)} reading={reading} />
      </span>
    );
  const segs = rubySegments(text, kana ?? text);
  return (
    <span lang="ja" className={`inline-flex items-end ${className}`}>
      {segs.map((s, i) =>
        s.kana !== undefined ? (
          <Column key={i} top={s.kana} text={s.text} bottom={toRomaji(s.kana)} reading={reading} />
        ) : (
          morae(s.text).map((m, j) => <Column key={`${i}-${j}`} text={m} bottom={romajiPerMora(s.text)[j]} reading={reading} />)
        ),
      )}
    </span>
  );
}

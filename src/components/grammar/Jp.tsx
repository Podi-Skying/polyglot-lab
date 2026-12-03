"use client";

/** Japanese text with an optional kana reading above it. */
export function Jp({ text, kana, furigana, className = "" }: { text: string; kana?: string; furigana: boolean; className?: string }) {
  if (!furigana || !kana || kana === text) return <span lang="ja" className={className}>{text}</span>;
  return (
    <ruby lang="ja" className={className}>
      {text}
      <rt className="text-[0.6em] font-normal text-muted">{kana}</rt>
    </ruby>
  );
}

"use client";

import { Fragment } from "react";
import { useI18n } from "@/i18n";
import { LangSay } from "@/components/game/SayButton";
import { useWordStudy } from "@/lib/wordStudy";

/**
 * How a word is built and what it goes with: the parts as chips (prefix, root, suffix) with what each
 * part means, and the word's common collocations, each with an example sentence, to read aloud. Shown after an answer, in review and
 * in the card book. In practice it stays in English (no Chinese inside quizzes); `zh` adds the
 * Traditional Chinese meaning of each part where that's allowed (the card book).
 */

const TEXT = {
  en: {
    parts: "Word parts",
    col: "Goes with",
    origin: "Word origin",
    srcLookup:
      "Word parts: Wiktionary (CC BY-SA) · collocations: Datamuse (Google Books n-grams)",
    srcEx: "Example sentences: Tatoeba (CC BY 2.0 FR)",
  },
  "zh-Hant": {
    parts: "字根拆解",
    col: "常用搭配",
    origin: "字源",
    srcLookup:
      "字根：Wiktionary（CC BY-SA）· 搭配詞：Datamuse（Google Books 語料統計）",
    srcEx: "例句：Tatoeba（CC BY 2.0 FR）",
  },
} as const;

const TONE = {
  prefix: "border-sky-300/40 bg-sky-300/10 text-sky-200",
  root: "border-[var(--gold)]/50 bg-[var(--gold)]/10 text-[var(--gold)]",
  suffix: "border-emerald-300/40 bg-emerald-300/10 text-emerald-200",
  base: "border-white/20 bg-white/5 text-text",
} as const;

export function WordStudyPanel({
  word,
  pos,
  own,
  zh = false,
  className = "",
}: {
  word: string;
  pos?: string;
  own?: string[];
  zh?: boolean;
  className?: string;
}) {
  const { locale } = useI18n();
  const T = TEXT[zh && locale !== "en" ? "zh-Hant" : "en"];
  const study = useWordStudy(word, pos, own);
  if (!study) return null;
  const { parts, col, note } = study;
  if (!parts?.length && !col.length && !note) return null;
  return (
    <div className={`space-y-2 ${className}`}>
      {parts && parts.length > 0 && (
        <div>
          <p className="text-xs text-muted">{T.parts}</p>
          <div
            className="mt-1 flex flex-wrap items-start gap-x-1 gap-y-2"
            lang="en"
          >
            {parts.map((p, i) => (
              <Fragment key={`${p.text}-${i}`}>
                {i > 0 && (
                  <span className="pt-1 text-muted" aria-hidden>
                    +
                  </span>
                )}
                <span className="flex min-w-0 flex-col items-center">
                  <span
                    className={`rounded-lg border px-2 py-0.5 font-mono text-sm ${TONE[p.kind]}`}
                  >
                    {p.text}
                  </span>
                  {p.en && (
                    <span className="mt-0.5 max-w-[7rem] text-center text-[11px] leading-tight text-muted">
                      {zh && locale !== "en" && p.zh ? p.zh : p.en}
                    </span>
                  )}
                </span>
              </Fragment>
            ))}
          </div>
        </div>
      )}
      {!parts?.length && note && (
        <p className="text-sm">
          <span className="text-xs text-muted">{T.origin}: </span>
          <span lang={zh && locale !== "en" ? undefined : "en"}>
            {zh && locale !== "en" ? note[1] : note[0]}
          </span>
        </p>
      )}
      {col.length > 0 && (
        <div>
          <p className="text-xs text-muted">{T.col}</p>
          <ul className="mt-0.5 space-y-1.5" lang="en">
            {col.map((c) => (
              <li key={c.text}>
                <div className="flex items-center gap-1">
                  <span className="flex-1 font-medium">{c.text}</span>
                  <LangSay
                    text={c.text.replace(/…/g, "")}
                    lang="en"
                    className="-my-1.5 size-9"
                  />
                </div>
                {c.ex && (
                  <div className="flex items-start gap-1 border-l-2 border-white/10 pl-2 text-[0.92em] text-text/75">
                    <span className="flex-1 italic">{c.ex}</span>
                    <LangSay
                      text={c.ex}
                      lang="en"
                      className="-my-1.5 size-9"
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {(study.source === "lookup" || col.some((c) => c.exSrc)) && (
        <p className="text-[11px] text-muted/80">
          {study.source === "lookup" && T.srcLookup}
          {study.source === "lookup" && col.some((c) => c.exSrc) && " · "}
          {col.some((c) => c.exSrc) && T.srcEx}
        </p>
      )}
    </div>
  );
}

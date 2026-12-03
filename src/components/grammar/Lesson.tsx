"use client";

import { Volume2 } from "lucide-react";
import { GRAMMAR_POINTS, type ChapterDef } from "@/data/japanese";
import { realmPrimary } from "@/components/game/ui";
import { useQuizText } from "./useQuizText";

/** The teaching step of a chapter: each rule with an example to hear, before the first task. */
export function Lesson({ chapter, canSpeak, speak, onStart }: { chapter: ChapterDef; canSpeak: boolean; speak: (text: string) => void; onStart: () => void }) {
  const t = useQuizText();
  const G = t.grammar;
  const points = GRAMMAR_POINTS.filter((p) => p.chapter === chapter.id);
  return (
    <div>
      <p className="text-xs tracking-wide text-muted">{G.lessonTitle}</p>
      <h1 className="mt-1 text-2xl font-semibold">{chapter.nameEn}</h1>
      <p className="mt-1 text-sm text-muted">{chapter.loreEn}</p>
      <ul className="mt-5 space-y-3">
        {points.map((p) => (
          <li key={p.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <p className="flex items-center gap-2 font-semibold">
              <span lang="ja" className="rounded-lg bg-white/5 px-2 py-0.5 text-[var(--gold)]">
                {p.label}
              </span>
              {p.titleEn}
            </p>
            <p className="mt-2 text-sm">{p.ruleEn}</p>
            <p className="mt-2 flex items-center gap-2">
              <span lang="ja" className="text-lg">
                {p.example}
              </span>
              {canSpeak && p.exampleKana && (
                <button type="button" onClick={() => speak(p.example)} aria-label={G.speak} title={G.speak} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--primary)] hover:bg-white/5">
                  <Volume2 className="size-5" aria-hidden />
                </button>
              )}
            </p>
            <p className="text-sm text-muted">{p.exampleMeaningEn}</p>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onStart} className={`${realmPrimary} mt-5 w-full`} autoFocus>
        {G.lessonStart}
      </button>
    </div>
  );
}

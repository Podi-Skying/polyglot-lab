"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { Sparkles } from "lucide-react";
import { fmt } from "@/i18n";
import { art } from "@/components/game/Art";
import { useHeroProgress } from "@/hooks/useHeroProgress";
import { fx, fxLevel } from "@/lib/fx";
import { sfx } from "@/lib/sfx";
import { useFxText } from "@/components/fx/text";

/** The cat's reaction to the last graded answer. `key` restarts the animation for each answer. */
export type Mood = { kind: "happy" | "oops"; key: number } | null;

export type AnswerKind = "correct" | "assisted" | "wrong" | "revealed";

/**
 * The streak and the cat's mood for a run of questions. `react` takes one graded answer and returns the
 * streak after it (at least 1), for the chime's pitch: a clean right answer adds one, a hinted one keeps
 * the streak, anything else ends it. Display only: it changes no score, schedule or reward.
 */
export function useQuestStreak() {
  const [streak, setStreak] = useState(0);
  const [mood, setMood] = useState<Mood>(null);
  const current = useRef(0);
  const key = useRef(0);
  const react = useCallback((kind: AnswerKind) => {
    const after = kind === "correct" ? current.current + 1 : kind === "assisted" ? current.current : 0;
    current.current = after;
    setStreak(after);
    setMood({ kind: kind === "correct" || kind === "assisted" ? "happy" : "oops", key: ++key.current });
    return Math.max(1, after);
  }, []);
  /** Back to a calm cat before the next question; the streak carries on. */
  const settle = useCallback(() => setMood(null), []);
  /** A new round. */
  const reset = useCallback(() => {
    current.current = 0;
    setStreak(0);
    setMood(null);
  }, []);
  return { streak, mood, react, settle, reset };
}

/**
 * The strip above a training or review question: the cat explorer reacting to each answer, the explorer's
 * level and EXP bar, the EXP this round has earned, and the streak of right answers.
 *
 * It decides nothing. The level and EXP are read live from the saved records (useHeroProgress, the same
 * rule as the home page), so the bar moves only after an answer was saved and really earned EXP; the
 * "+n EXP" that rises from the cat is that difference. The streak is the caller's count of right answers
 * in a row in this round, shown for fun: it changes no score, schedule or reward.
 */
export function QuestHud({ mood, streak, resetKey = 0 }: { mood: Mood; streak: number; resetKey?: number }) {
  const X = useFxText();
  const hero = useHeroProgress();
  const total = hero?.exp.total;
  const base = useRef<{ key: number; total: number } | null>(null);
  const last = useRef<number | null>(null);
  const catRef = useRef<HTMLSpanElement>(null);

  // The round's starting EXP: the first value seen after mounting or after a new round begins.
  if (total !== undefined && (!base.current || base.current.key !== resetKey)) base.current = { key: resetKey, total };

  useEffect(() => {
    if (total === undefined) return;
    const before = last.current;
    last.current = total;
    if (before === null || total <= before) return;
    const gained = total - before;
    // After the answer's own chime, so the two cues don't land on the same instant.
    const id = window.setTimeout(() => {
      fx.float(catRef.current, `+${gained} EXP`, "blue");
      sfx.exp();
    }, 260);
    return () => window.clearTimeout(id);
  }, [total]);

  // The reaction poses swap in on the first answer, so fetch them now.
  preload(art("cat-cheer"), { as: "image" });
  preload(art("cat-oops"), { as: "image" });
  preload(art("cat-teacher"), { as: "image" });

  if (!hero) return <div className="qh" aria-hidden />;
  const { level, into, need } = hero.level;
  const round = base.current ? Math.max(0, hero.exp.total - base.current.total) : 0;
  const pct = need > 0 ? Math.min(100, (into / need) * 100) : 0;
  const still = fxLevel() === "reduced";

  return (
    <div className="qh">
      <span
        ref={catRef}
        key={`m${mood?.key ?? 0}`}
        className={`qh__cat ${!still && mood ? (mood.kind === "happy" ? "qh__cat--happy" : "qh__cat--oops") : ""} ${mood ? (mood.kind === "happy" ? "qh__cat--glad" : "qh__cat--sad") : ""}`}
        aria-hidden
      >
        {/* The cat's face for the last answer: its cheer or its "oops" pose, framed to the face. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art(mood ? (mood.kind === "happy" ? "cat-cheer" : "cat-oops") : "avatar-cat")} alt="" draggable={false} className={mood ? "qh__pose" : undefined} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-display tracking-wide text-[var(--gold)]">{fmt(X.heroLevel, { n: level })}</span>
          <span className="tabular-nums text-muted">
            {into} / {need}
          </span>
        </div>
        <div className="qh__bar" role="meter" aria-label={fmt(X.heroLevel, { n: level })} aria-valuemin={0} aria-valuemax={need} aria-valuenow={into}>
          <i style={{ width: `${Math.max(pct, 2)}%` }} />
        </div>
        <p className="mt-0.5 text-[11px] tabular-nums text-[var(--fx-blue)]" aria-live="polite">
          {round > 0 ? fmt(X.roundExp, { n: round }) : " "}
        </p>
      </div>
      {streak >= 2 && (
        <p key={`s${streak}`} className="cb-combo shrink-0" aria-live="polite">
          <Sparkles className="size-3.5" aria-hidden />
          <span className="font-semibold tabular-nums">{fmt(X.streak, { n: streak })}</span>
        </p>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X as Close } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { useI18n, fmt } from "@/i18n";
import { getDB } from "@/lib/db";
import { playerProgress } from "@/lib/game/progress";
import { fxLevel } from "@/lib/fx";
import { BASE_PATH } from "@/lib/basePath";
import { useFxText } from "./text";

const SEEN = "pl-explorer-level";
/** Fired once per genuine level-up, for the home header's badge and EXP bar. */
export const LEVEL_UP_EVENT = "pl-explorer-levelup";

/**
 * Explorer (game character) level-up notice. The level is computed from the saved EXP rows by
 * playerProgress, the same as the home page; this only notices when it is higher than the level last seen
 * on this device. It is strictly the RPG character's level: it never shows or implies a CEFR, IELTS, JLPT or
 * Leitner level. The first visit only records the level, so nobody gets a notice for old progress.
 */
export function LevelUpWatcher() {
  const { t } = useI18n();
  const X = useFxText();
  const { languages, today } = useAppData();
  const [shown, setShown] = useState<{ level: number; rank: string; newRank: boolean; pct: number } | null>(null);

  const player = useLiveQuery(async () => {
    const db = getDB();
    const [sessions, reviewLogs, activities, cardAttempts, battleRuns] = await Promise.all([
      db.studySessions.toArray(),
      db.reviewLogs.toArray(),
      db.learningActivities.toArray(),
      db.cardAttempts.toArray(),
      db.battleRuns.toArray(),
    ]);
    return playerProgress({ sessions, reviewLogs, activities, cardAttempts, battleRuns }, languages.filter((l) => l.isActive).map((l) => l.id), today);
  }, [languages, today]);

  useEffect(() => {
    if (!player) return;
    let seen: { level: number; rank: string } | null = null;
    try {
      seen = JSON.parse(localStorage.getItem(SEEN) ?? "null");
    } catch {
      seen = null;
    }
    const now = { level: player.level.level, rank: player.rank };
    // Only the highest level ever reached is kept. If EXP drops (records deleted) and climbs back, the
    // levels already celebrated don't fire again: a notice means a level never reached before.
    const best = seen && seen.level >= now.level ? seen : now;
    try {
      localStorage.setItem(SEEN, JSON.stringify(best));
    } catch {
      // storage blocked: no notices, nothing else changes
      return;
    }
    if (seen && now.level > seen.level) {
      setShown({ level: now.level, rank: now.rank, newRank: now.rank !== seen.rank, pct: Math.round((player.level.into / player.level.need) * 100) });
      // The home header plays its own seal and EXP-bar sweep on the same event, if it's on screen.
      window.dispatchEvent(new CustomEvent(LEVEL_UP_EVENT));
    }
  }, [player]);

  useEffect(() => {
    if (!shown) return;
    const id = window.setTimeout(() => setShown(null), 4200);
    return () => window.clearTimeout(id);
  }, [shown]);

  if (!shown) return null;
  const Q = t.learn.quest;
  const rankName = Q.ranks[shown.rank as keyof typeof Q.ranks] ?? shown.rank;
  const still = fxLevel() === "reduced";
  return (
    <div className={`levelup ${still ? "levelup--still" : ""}`} role="status">
      <div className="levelup__badge" aria-hidden>
        <svg className="levelup__seal" viewBox="-50 -50 100 100">
          <circle r="44" />
          <circle r="36" className="thin" />
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} transform={`rotate(${i * 30}) translate(0 -44)`} d="M0 -3 L2 0 L0 3 L-2 0Z" />
          ))}
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${BASE_PATH}/art/avatar-cat.webp`} alt="" className="levelup__cat" />
        {!still && ["ᚱ", "ᛟ", "ᚨ"].map((r, i) => (
          <span key={i} className="levelup__rune" style={{ ["--i" as string]: i }}>
            {r}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm tracking-wide text-[var(--gold)]">{X.levelUpTitle}</p>
        <p className="text-sm font-semibold text-text">{fmt(X.levelUpBody, { n: shown.level, rank: rankName })}</p>
        {shown.newRank && (
          <p className="text-xs text-[var(--fx-violet)]">
            {X.newTitle}：{rankName}
          </p>
        )}
        <div className="levelup__bar" aria-hidden>
          <i style={{ width: `${Math.max(shown.pct, 3)}%` }} />
        </div>
        <p className="mt-1 text-[0.68rem] text-muted">{X.levelUpNote}</p>
      </div>
      <button type="button" onClick={() => setShown(null)} aria-label={t.learn.common.close} className="-mt-1 -mr-1 flex size-9 shrink-0 items-center justify-center self-start rounded-full text-muted hover:bg-white/5 hover:text-text">
        <Close className="size-4" aria-hidden />
      </button>
    </div>
  );
}

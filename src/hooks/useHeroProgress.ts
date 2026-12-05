"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useAppData } from "@/components/layout/AppProvider";
import { getDB } from "@/lib/db";
import { playerProgress, type PlayerProgress } from "@/lib/game/progress";

/**
 * The explorer's progress (EXP, level, streak), live from the saved records: the same rows and rule as
 * the home page, so every screen shows the same level. Undefined while loading.
 */
export function useHeroProgress(): PlayerProgress | undefined {
  const { languages, today } = useAppData();
  return useLiveQuery(async () => {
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
}

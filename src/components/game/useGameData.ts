"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useAppData } from "@/components/layout/AppProvider";
import { getDB } from "@/lib/db";
import { masteryMap } from "@/lib/cards/mastery";

/** Everything the card-game screens read, in one live query. */
export function useGameData() {
  const { languages, today } = useAppData();
  const data = useLiveQuery(async () => {
    const db = getDB();
    const [vocabulary, cardAttempts, logs, reviewCards, mistakes, battleRuns, decks] = await Promise.all([
      db.vocabulary.toArray(),
      db.cardAttempts.toArray(),
      db.reviewLogs.toArray(),
      db.reviewCards.where("itemType").equals("vocabulary").toArray(),
      db.mistakes.filter((m) => !m.resolved).toArray(),
      db.battleRuns.toArray(),
      db.decks.toArray(),
    ]);
    const vocabLogs = logs.filter((l) => l.itemType === "vocabulary");
    return {
      vocabulary,
      cardAttempts,
      vocabLogs,
      reviewCards,
      openMistakes: mistakes,
      battleRuns,
      decks,
      mastery: masteryMap(
        vocabulary.map((v) => v.id),
        cardAttempts,
        vocabLogs,
      ),
    };
  }, []);
  const english = languages.find((l) => l.code === "en") ?? languages[0];
  const dueIds = new Set((data?.reviewCards ?? []).filter((c) => c.dueDate <= today).map((c) => c.itemId));
  return { data, today, english, dueIds };
}

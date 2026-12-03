import { getDB, type PolyglotDB } from "./index";
import { saveMistake } from "./learning";
import type { CardAttempt, CardSkill, MistakeCategory } from "@/types";
import { newId } from "@/lib/id";

/**
 * Grammar workshop answers go into the shared attempts table, one row per
 * grammar card the answer was evidence for. Grammar card ids start with "jg:"
 * and are not vocabulary, so no review card is created for them: their Leitner
 * level and due date are replayed from these rows (lib/japanese/progress.ts).
 */
export interface GrammarEvidence {
  cardId: string;
  isCorrect: boolean;
}

export async function recordGrammarAnswer(
  input: {
    languageId: string;
    date: string;
    skill: CardSkill;
    questionId: string;
    /** "pass|<sentence>" or "fail|<sentence>" for sentence tasks; the answer for the forge. */
    answer: string;
    evidence: GrammarEvidence[];
    hintUsed: boolean;
    responseDurationMs?: number;
  },
  db: PolyglotDB = getDB(),
): Promise<CardAttempt[]> {
  const at = new Date().toISOString();
  const rows: CardAttempt[] = input.evidence.map((e) => ({
    id: newId(),
    cardId: e.cardId,
    languageId: input.languageId,
    date: input.date,
    activityType: "grammar_workshop",
    skill: input.skill,
    isCorrect: e.isCorrect,
    hintUsed: input.hintUsed,
    answerRevealed: false,
    questionId: input.questionId,
    answer: input.answer,
    responseDurationMs: input.responseDurationMs,
    attemptedAt: at,
  }));
  await db.cardAttempts.bulkAdd(rows);
  return rows;
}

/** One Mistake Bank entry per task, updated in place, so retrying never piles up duplicates. */
export async function saveGrammarMistake(
  input: { missionId: string; languageId: string; original: string; correction: string; explanation: string; category: MistakeCategory },
  today: string,
  db: PolyglotDB = getDB(),
): Promise<string> {
  return saveMistake(
    {
      id: `jg-mistake-${input.missionId}`,
      languageId: input.languageId,
      context: "grammar-workshop",
      original: input.original,
      correction: input.correction,
      explanation: input.explanation,
      category: input.category,
      resolved: false,
    },
    today,
    db,
  );
}

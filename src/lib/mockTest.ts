/**
 * Marking the app's own IELTS-format mock tests (data/mockTests). Answers are compared the way an IELTS
 * marker reads them: case doesn't matter, nor do a leading article, a currency sign, the spaces in a
 * phone number or "9:15" for "9.15". Spelling does.
 */
import type { MockQuestion, QuestionGroup } from "@/data/mockTests/types";

/** An answer in the form it's compared in. Pure. */
export function normAnswer(s: string): string {
  let t = s.toLowerCase().replace(/[’‘]/g, "'").replace(/[£$€]/g, "").trim();
  t = t.replace(/^(the|a|an)\s+/, "");
  t = t.replace(/(\d)[:](\d)/g, "$1.$2");
  // A run of digits with spaces or dashes in it (a phone number) is one number.
  if (/^[\d\s-]+$/.test(t)) t = t.replace(/[\s-]/g, "");
  return t.replace(/[.,!?]+$/, "").replace(/\s+/g, " ");
}

export const isRight = (q: MockQuestion, given: string | undefined) => !!given?.trim() && q.accept.some((a) => normAnswer(a) === normAnswer(given));

export interface MockScore {
  correct: number;
  total: number;
  /** Question numbers answered wrongly or left blank. */
  missed: number[];
}

export function scoreMock(questions: MockQuestion[], given: Record<number, string>): MockScore {
  const missed = questions.filter((q) => !isRight(q, given[q.n])).map((q) => q.n);
  return { correct: questions.length - missed.length, total: questions.length, missed };
}

/** The numbers a group asks, in order. Pure. */
export function groupNumbers(g: QuestionGroup): number[] {
  if (g.kind === "gap") return g.lines.flatMap((l) => [...l.matchAll(/\{(\d+)\}/g)].map((m) => Number(m[1])));
  return g.items.map((i) => i.n);
}

/** How an accepted answer is shown in the review: the first form, upper-case for a letter. */
export const shownAnswer = (q: MockQuestion) => (/^[a-z]$/.test(q.accept[0]) ? q.accept[0].toUpperCase() : q.accept[0]);

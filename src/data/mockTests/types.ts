/**
 * Polyglot Lab's own IELTS-format mock tests (Kai, 2026-12-07): the official sample tests can't be
 * embedded (ielts.org forbids framing) or copied (they are copyright), so these are written for this app,
 * in the IELTS format and at its level. Every script, passage and question is original.
 */

/** One numbered question. `accept` lists every answer marked right (compared after normalising). */
export interface MockQuestion {
  n: number;
  accept: string[];
}

/** Gaps in a form, notes or summary: each line is text with {n} where question n's gap goes. */
export interface GapGroup {
  kind: "gap";
  instructions: string;
  title?: string;
  lines: string[];
}

/** Multiple choice: one letter per question. */
export interface ChoiceGroup {
  kind: "choice";
  instructions: string;
  items: { n: number; stem: string; options: [string, string][] }[];
}

/** Matching: every question picks one letter from the same list (letters may be used more than once). */
export interface MatchGroup {
  kind: "match";
  instructions: string;
  /** The question asked of each item, e.g. "Who will do each task?" */
  title?: string;
  options: [string, string][];
  items: { n: number; stem: string }[];
}

/** True / False / Not Given (or Yes / No / Not Given) statements. */
export interface JudgeGroup {
  kind: "judge";
  instructions: string;
  labels: ["TRUE", "FALSE", "NOT GIVEN"] | ["YES", "NO", "NOT GIVEN"];
  items: { n: number; stem: string }[];
}

export type QuestionGroup = GapGroup | ChoiceGroup | MatchGroup | JudgeGroup;

export interface ScriptTurn {
  /** Kokoro voice id: bf_/bm_ British, af_/am_ American. */
  voice: string;
  text: string;
}

export interface ListeningPart {
  id: string;
  title: string;
  /** What the narrator says first: who is talking and where. */
  intro: string;
  script: ScriptTurn[];
  groups: QuestionGroup[];
  answers: MockQuestion[];
}

export interface ListeningTest {
  id: string;
  title: string;
  parts: ListeningPart[];
}

export interface ReadingPassage {
  id: string;
  title: string;
  /** Paragraphs; a lettered paragraph starts with "A ", "B " … when questions refer to letters. */
  paragraphs: string[];
  lettered?: boolean;
  groups: QuestionGroup[];
  answers: MockQuestion[];
}

export interface ReadingTest {
  id: string;
  title: string;
  module: "academic" | "general";
  passages: ReadingPassage[];
}

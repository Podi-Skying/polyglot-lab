/**
 * The baseline test (Kai, 2026-12-07): an outside measure of English ability, taken today and again in
 * four weeks, so progress is judged by something the app's own points can't inflate.
 *
 * - Listening and reading are answered on the official IELTS sample tests (ielts.org), outside the app;
 *   only the score is kept here. A full 40-question section also gets an approximate band.
 * - Speaking is an IELTS Part 2 long turn recorded here: one minute to prepare, two minutes to speak.
 *
 * Kept in this browser, in a database of its own (recordings are large and stay out of backups and sync).
 */
import Dexie, { type Table } from "dexie";

export type Module = "academic" | "general";
export type BaselineKind = "listening" | "reading" | "speaking";

export interface BaselineRecord {
  id: string;
  /** YYYY-MM-DD. */
  date: string;
  kind: BaselineKind;
  correct?: number;
  total?: number;
  module?: Module;
  /** Speaking: the cue card, the recording and what the transcript showed. */
  cueId?: string;
  audio?: Blob;
  mime?: string;
  seconds?: number;
  transcript?: string;
  /** Listening and reading: "official" (scored on ielts.org) or "polyglot" (the app's own mock test). */
  source?: "official" | "polyglot";
  testId?: string;
  /** A mock test's answers, by question number. */
  answers?: Record<number, string>;
  createdAt: string;
}

class BaselineDB extends Dexie {
  records!: Table<BaselineRecord, string>;
  constructor() {
    super("polyglot-baseline");
    this.version(1).stores({ records: "id, date, kind" });
  }
}

let db: BaselineDB | null = null;
export const baselineDB = () => (db ??= new BaselineDB());

export const RETEST_DAYS = 28;

/**
 * Kai's revamp, item E: four weeks with no new features (bug and content fixes only), then the retest.
 * The freeze runs from the day the revamp shipped to the retest day.
 */
export const FREEZE_START = "2026-12-07";

/** The retest day: four weeks after the first baseline result, or null before there is one. Pure. */
export function retestDate(records: { date: string }[], addDays: (d: string, n: number) => string): string | null {
  if (!records.length) return null;
  const first = records.reduce((a, r) => (r.date < a ? r.date : a), records[0].date);
  return addDays(first, RETEST_DAYS);
}

/* ---------------------------------- bands ---------------------------------- */

/** [lowest raw score out of 40, band]: the commonly published conversion, approximate. */
const BANDS: Record<"listening" | Module, [number, number][]> = {
  listening: [[39, 9], [37, 8.5], [35, 8], [32, 7.5], [30, 7], [26, 6.5], [23, 6], [18, 5.5], [16, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]],
  academic: [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [8, 3.5], [6, 3], [4, 2.5]],
  general: [[40, 9], [39, 8.5], [37, 8], [36, 7.5], [34, 7], [32, 6.5], [30, 6], [27, 5.5], [23, 5], [19, 4.5], [15, 4], [12, 3.5], [9, 3], [6, 2.5]],
};

/** An approximate band for a full 40-question section; null for a shorter sample. Pure. */
export function bandFor(kind: "listening" | "reading", correct: number, total: number, module: Module = "academic"): number | null {
  if (total !== 40 || correct < 0 || correct > 40) return null;
  const table = BANDS[kind === "listening" ? "listening" : module];
  return table.find(([min]) => correct >= min)?.[1] ?? 2;
}

/* --------------------------------- speaking -------------------------------- */

export interface CueCard {
  id: string;
  topic: string;
  points: string[];
  explain: string;
}

/** IELTS-style Part 2 cue cards, written for Polyglot Lab. One for the baseline, a matched one for the retest. */
export const CUE_CARDS: CueCard[] = [
  {
    id: "place",
    topic: "Describe a place you have visited that you would recommend to a friend.",
    points: ["where it is", "how you got there", "what you did there"],
    explain: "and explain why you would recommend it.",
  },
  {
    id: "skill",
    topic: "Describe a skill you learned that took you a long time to get good at.",
    points: ["what the skill is", "how you learned it", "what was difficult about it"],
    explain: "and explain how you feel about it now.",
  },
  {
    id: "person",
    topic: "Describe a person who helped you when you moved to a new place.",
    points: ["who the person is", "how you met", "what they did to help you"],
    explain: "and explain why their help mattered to you.",
  },
];

const FILLERS = ["um", "umm", "uh", "uhh", "er", "erm", "ah", "like", "you know", "i mean", "sort of", "kind of", "basically", "actually"];

export interface SpeechStats {
  words: number;
  wpm: number;
  unique: number;
  fillers: number;
}

/** Simple measures of a transcript: length, pace, range and fillers. Pure. */
export function speechStats(transcript: string, seconds: number): SpeechStats {
  const text = ` ${transcript.toLowerCase().replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim()} `;
  const words = text.trim() ? text.trim().split(" ") : [];
  let fillers = 0;
  for (const f of FILLERS) fillers += text.split(` ${f} `).length - 1;
  return {
    words: words.length,
    wpm: seconds > 0 ? Math.round((words.length / seconds) * 60) : 0,
    unique: new Set(words).size,
    fillers,
  };
}

/** A recording format this browser can make: Opus in WebM (Chrome, Firefox), else MP4/AAC (Safari). */
export function recorderMime(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/aac"].find((m) => MediaRecorder.isTypeSupported(m));
}

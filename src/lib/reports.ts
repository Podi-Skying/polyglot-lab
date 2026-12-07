/**
 * "Something's off" reports (Kai's revamp, item D, 2026-12-07): a sentence that sounds unnatural, an
 * answer that looks wrong, a clip that's misread. Kept in this browser, in a database of its own, and
 * listed on /reports/ to copy and send. Nothing is posted anywhere: some lines come from Kai's own
 * materials, which stay private.
 */
import Dexie, { type Table } from "dexie";

export type ReportReason = "unnatural" | "wrong-answer" | "audio" | "other";

export interface Report {
  id: string;
  createdAt: string;
  /** The page it came from, e.g. "/train/". */
  page: string;
  /** The line being reported, as shown. */
  text: string;
  reason: ReportReason;
  note?: string;
  /** Anything that pins it down: the card, the question, the expected answer. */
  context?: string;
  /** Set once it's been looked at and fixed (or judged fine). */
  resolved?: boolean;
}

class ReportsDB extends Dexie {
  reports!: Table<Report, string>;
  constructor() {
    super("polyglot-reports");
    this.version(1).stores({ reports: "id, createdAt" });
  }
}

let db: ReportsDB | null = null;
export const reportsDB = () => (db ??= new ReportsDB());

export const REASONS: Record<ReportReason, string> = {
  unnatural: "Sounds unnatural",
  "wrong-answer": "Answer looks wrong",
  audio: "Audio is wrong",
  other: "Something else",
};

/** All open reports as plain text, ready to paste into a message. Pure. */
export function reportsText(reports: Report[]): string {
  return reports
    .filter((r) => !r.resolved)
    .map((r, i) => [`${i + 1}. [${REASONS[r.reason]}] ${r.page}`, `   "${r.text}"`, r.context && `   ${r.context}`, r.note && `   Note: ${r.note}`].filter(Boolean).join("\n"))
    .join("\n\n");
}

import type { ProficiencyRecord } from "@/types";
import type { PlacementEstimate } from "@/lib/game/proficiency";

export interface LeitnerSummary {
  due: number;
  pending: number;
  /** Cards in Box 1–7 (re-tested cards only). */
  boxes: number[];
}

export interface RealmInfo {
  lang: "en" | "ja";
  href: string;
  self?: ProficiencyRecord;
  exams: ProficiencyRecord[];
  placement?: PlacementEstimate;
  leitner: LeitnerSummary;
  /** Grammar (and, for Japanese, kana and word) progress, each row a way in. */
  workshop?: { grammarDone: number; grammarTotal: number; grammarHref: string; vocab?: number; vocabHref?: string; kana?: boolean };
}

/** A side quest, shown in the starting town's panel on the world map. */
export interface SideQuest {
  kind: "core" | "grammar" | "sleep" | "boss" | "retest";
  title: string;
  detail: string;
  href: string;
}

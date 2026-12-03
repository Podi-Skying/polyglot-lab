import type { LegacyLeitner, Vocabulary } from "@/types";
import { sinByName, type SinDef } from "@/data/realms";
import { getDB, type PolyglotDB } from "@/lib/db";
import { lookupWord } from "@/lib/dictionary";

/**
 * Import a Leitner word sheet (Kai's "Leitner Box" Google Sheet exported as
 * CSV, or the JSON/CSV made from it). Everything stays in this browser.
 *
 * Rules (docs/SEVEN_SINS.md §Import): words, notes and collocations are kept
 * as written; blank dates stay blank; a word with no sin stays unclassified;
 * the old level is history only (the card is re-tested before it counts); an
 * existing card is tagged and filled in, never overwritten.
 */

export interface SheetRow {
  word: string;
  sin?: SinDef["id"];
  /** The sheet's sin/character text when it didn't match a sin. */
  sinText?: string;
  level?: number;
  firstLearned?: string;
  lastReviewed?: string;
  nextReview?: string;
  code?: string;
  partOfSpeech?: string;
  definition?: string;
  collocations: string[];
}

export interface ImportPlan {
  rows: SheetRow[];
  /** Rows dropped: empty or template rows. */
  skipped: number;
  duplicates: string[];
  unclassified: string[];
  missingDefinition: number;
  bySin: Record<string, number>;
}

/* ---------------------------------- parse ---------------------------------- */

/** RFC 4180-ish CSV: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const t = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim()));
}

const HEADERS: Record<keyof Omit<SheetRow, "sin" | "sinText" | "collocations"> | "sin" | "collocations" | "note", string[]> = {
  word: ["ielts vocabulary", "word", "單字", "vocabulary"],
  sin: ["七罪宗人物", "character", "sin", "七宗罪", "罪宗"],
  level: ["level", "legacylevel", "等級"],
  firstLearned: ["first 學習日", "first", "firstlearned", "學習日"],
  lastReviewed: ["last 複習日", "last", "lastreview", "lastreviewed"],
  nextReview: ["next 複習日", "next", "nextreview"],
  code: ["單字編號", "code", "legacyid", "id"],
  partOfSpeech: ["partofspeech", "pos", "詞性"],
  definition: ["definition", "meaning", "解釋"],
  note: ["附註", "note", "notes", "note_and_collocation", "notesandcollocations"],
  collocations: ["collocations", "collocation", "搭配詞"],
};

const norm = (h: string) => h.trim().toLowerCase().replace(/\s+/g, " ");

/** "2025/5/22" → "2025-05-22"; anything else that isn't a date → undefined (never today). */
export function normDate(v: string | undefined): string | undefined {
  const m = v?.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : undefined;
}

const POS = /^(n|v|adj|adv|prep|conj|pron|phr|phrase|int)\.\s*/i;

/** Split "adj. too much      excessive sugar" (a PDF-merged note) into its parts. */
export function splitNote(note: string | undefined): { partOfSpeech?: string; definition?: string; collocations: string[] } {
  const raw = (note ?? "").trim();
  if (!raw || raw === "附註") return { collocations: [] };
  const [first, ...rest] = raw.split(/\s{3,}/);
  const pos = first.match(POS);
  return {
    partOfSpeech: pos ? `${pos[1].toLowerCase()}.` : undefined,
    definition: (pos ? first.slice(pos[0].length) : first).trim() || undefined,
    collocations: rest.map((x) => x.trim()).filter(Boolean),
  };
}

function toRow(get: (k: keyof typeof HEADERS) => string | undefined): SheetRow | null {
  const word = get("word")?.trim();
  if (!word || norm(word) === "ielts vocabulary") return null;
  const sinText = get("sin")?.trim();
  const sin = sinText ? sinByName(sinText)?.id : undefined;
  const level = Number(get("level")?.replace(/[^\d]/g, "")) || undefined;
  const note = splitNote(get("note"));
  const definition = get("definition")?.trim() || note.definition;
  const coll = get("collocations")?.trim();
  return {
    word,
    sin,
    sinText: !sin && sinText ? sinText : undefined,
    level: level && level >= 1 && level <= 7 ? level : undefined,
    firstLearned: normDate(get("firstLearned")),
    lastReviewed: normDate(get("lastReviewed")),
    nextReview: normDate(get("nextReview")),
    code: get("code")?.trim() || undefined,
    partOfSpeech: get("partOfSpeech")?.trim() || note.partOfSpeech,
    definition,
    collocations: [...(coll ? coll.split(/\s*;\s*|\n/).filter(Boolean) : []), ...note.collocations],
  };
}

/** Read a CSV or JSON export into rows plus a summary to confirm before anything is written. */
export function planImport(text: string): ImportPlan {
  let raw: (SheetRow | null)[] = [];
  let total = 0;
  const trimmed = text.trim();
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    const data = JSON.parse(trimmed) as unknown;
    const list = (Array.isArray(data) ? data : [...((data as { words?: unknown[] }).words ?? []), ...((data as { unclassified?: unknown[] }).unclassified ?? [])]) as Record<string, unknown>[];
    total = list.length;
    raw = list.map((o) => {
      if (typeof o === "string") return toRow((k) => (k === "word" ? o : undefined));
      const keys = new Map(Object.keys(o).map((k) => [norm(k), k]));
      return toRow((k) => {
        for (const h of HEADERS[k]) {
          const key = keys.get(h);
          const v = key !== undefined ? o[key] : undefined;
          if (v !== undefined && v !== null) return Array.isArray(v) ? v.join("; ") : String(v);
        }
        return undefined;
      });
    });
  } else {
    const [head, ...body] = parseCsv(text);
    const idx = new Map((head ?? []).map((h, i) => [norm(h), i]));
    const col = (k: keyof typeof HEADERS) => HEADERS[k].map((h) => idx.get(h)).find((i) => i !== undefined);
    total = body.length;
    raw = body.map((r) => toRow((k) => {
      const i = col(k);
      return i === undefined ? undefined : r[i];
    }));
  }
  const seen = new Set<string>();
  const duplicates: string[] = [];
  const rows: SheetRow[] = [];
  for (const r of raw) {
    if (!r) continue;
    const key = r.word.toLowerCase();
    if (seen.has(key)) {
      duplicates.push(r.word);
      continue;
    }
    seen.add(key);
    rows.push(r);
  }
  const bySin: Record<string, number> = {};
  for (const r of rows) if (r.sin) bySin[r.sin] = (bySin[r.sin] ?? 0) + 1;
  return {
    rows,
    skipped: total - rows.length - duplicates.length,
    duplicates,
    unclassified: rows.filter((r) => !r.sin).map((r) => r.word),
    missingDefinition: rows.filter((r) => !r.definition).length,
    bySin,
  };
}

/* ---------------------------------- write ---------------------------------- */

const slug = (w: string) =>
  w
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "word";

export interface ImportResult {
  added: number;
  merged: number;
}

/** Write the confirmed rows. Running it twice changes nothing the second time. */
export async function applyImport(rows: SheetRow[], languageId: string, db: PolyglotDB = getDB()): Promise<ImportResult> {
  const now = new Date().toISOString();
  let added = 0;
  let merged = 0;
  await db.transaction("rw", db.vocabulary, async () => {
    const existing = await db.vocabulary.where("languageId").equals(languageId).toArray();
    const byWord = new Map(existing.map((v) => [v.word.trim().toLowerCase(), v]));
    for (const r of rows) {
      const legacy: LegacyLeitner | undefined = r.level
        ? { level: r.level, firstLearned: r.firstLearned, lastReviewed: r.lastReviewed, nextReview: r.nextReview, code: r.code, character: r.sinText ?? undefined, importedAt: now }
        : undefined;
      const same = byWord.get(r.word.toLowerCase());
      if (same) {
        const themeIds = r.sin && !same.themeIds?.includes(r.sin) ? [...(same.themeIds ?? []), r.sin] : same.themeIds;
        const patch: Partial<Vocabulary> = {
          themeIds,
          legacy: same.legacy ?? legacy,
          collocations: same.collocations?.length ? same.collocations : r.collocations.length ? r.collocations : undefined,
          translation: same.translation || r.definition || "",
          partOfSpeech: same.partOfSpeech || r.partOfSpeech,
        };
        const changed = (Object.keys(patch) as (keyof Vocabulary)[]).some((k) => JSON.stringify(patch[k]) !== JSON.stringify(same[k]));
        if (changed) {
          await db.vocabulary.update(same.id, { ...patch, updatedAt: now });
          merged++;
        }
        continue;
      }
      const card: Vocabulary = {
        id: `leitner-${slug(r.word)}`,
        languageId,
        word: r.word,
        translation: r.definition ?? "",
        partOfSpeech: r.partOfSpeech,
        category: "everyday",
        source: "Leitner Box",
        themeIds: r.sin ? [r.sin] : [],
        collocations: r.collocations.length ? r.collocations : undefined,
        legacy,
        createdAt: now,
        updatedAt: now,
      };
      await db.vocabulary.put(card);
      byWord.set(r.word.toLowerCase(), card);
      added++;
    }
  });
  return { added, merged };
}

/**
 * Fill in an English definition (and IPA, and a UK recording) for imported
 * words that came without one, from the public dictionary, a few at a time.
 * Marked as auto-filled so the learner can tell it from their own notes.
 */
export async function fillMissingDefinitions(
  languageId: string,
  onProgress: (done: number, total: number) => void,
  signal?: AbortSignal,
  db: PolyglotDB = getDB(),
): Promise<number> {
  const todo = (await db.vocabulary.where("languageId").equals(languageId).toArray()).filter((v) => !v.translation.trim());
  let done = 0;
  let filled = 0;
  const queue = [...todo];
  const worker = async () => {
    for (let v = queue.shift(); v && !signal?.aborted; v = queue.shift()) {
      const e = await lookupWord(v.word, signal);
      if (e?.definition) {
        await db.vocabulary.update(v.id, {
          translation: e.definition,
          definitionSource: "auto",
          partOfSpeech: v.partOfSpeech || e.partOfSpeech,
          ...(v.pronunciation === undefined && e.phonetic ? { pronunciation: e.phonetic } : {}),
          ...(e.audioUk && !v.audioUrl ? { audioUrl: e.audioUk } : {}),
          updatedAt: new Date().toISOString(),
        });
        filled++;
      }
      onProgress(++done, todo.length);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  return filled;
}

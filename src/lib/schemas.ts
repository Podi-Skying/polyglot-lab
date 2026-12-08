import { getDB, type PolyglotDB } from "@/lib/db";
import { saveVocabulary } from "@/lib/db/learning";
import { nowIso } from "@/lib/dates";
import { localProgressChanged } from "@/lib/storage/localProgress";
import { NEW_PER_SESSION, WORKED, schemaCardId, schemaTheme, type Schema, type SchemaPhrase } from "@/data/schemas";
import type { Vocabulary } from "@/types";

/**
 * The Schema Workshop's record: which phrases were guessed from their picture on first sight, and how.
 * Kept in this browser (like the restaurant's progress); the phrases themselves are cards in the database.
 */
export interface SchemaGuess {
  /** schemaCardId of the phrase. */
  id: string;
  correct: boolean;
  at: string;
}

export interface SchemaProgress {
  guesses: SchemaGuess[];
}

export const SCHEMA_STORE = "polyglot.schemas.v1";

export function loadSchemaProgress(): SchemaProgress {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(SCHEMA_STORE);
    const p = raw ? (JSON.parse(raw) as Partial<SchemaProgress>) : {};
    return { guesses: Array.isArray(p.guesses) ? p.guesses.filter((g) => g && typeof g.id === "string") : [] };
  } catch {
    return { guesses: [] };
  }
}

/** Only the first guess at a phrase counts: after that it isn't unseen any more. */
export function recordGuess(p: SchemaProgress, id: string, correct: boolean): SchemaProgress {
  if (p.guesses.some((g) => g.id === id)) return p;
  const next = { guesses: [...p.guesses, { id, correct, at: nowIso() }] };
  try {
    localStorage.setItem(SCHEMA_STORE, JSON.stringify(next));
    localProgressChanged();
  } catch {
    /* storage full or blocked: the guess just isn't kept */
  }
  return next;
}

/** First-sight accuracy, overall and early against recent: the compounding the workshop is meant to show. */
export function guessStats(p: SchemaProgress) {
  const g = p.guesses;
  const rate = (xs: SchemaGuess[]) => (xs.length ? Math.round((100 * xs.filter((x) => x.correct).length) / xs.length) : null);
  const span = Math.min(8, Math.floor(g.length / 2));
  return {
    total: g.length,
    correct: g.filter((x) => x.correct).length,
    rate: rate(g),
    early: span >= 4 ? rate(g.slice(0, span)) : null,
    recent: span >= 4 ? rate(g.slice(-span)) : null,
  };
}

/** The card for a phrase if the learner already has one: the workshop's own, or the same phrase from the mailbox. */
export function cardFor(schema: Schema, phrase: SchemaPhrase, cards: Vocabulary[]): Vocabulary | undefined {
  const id = schemaCardId(schema, phrase);
  const text = phrase.phrase.toLowerCase();
  return cards.find((c) => c.id === id) ?? cards.find((c) => c.languageId === "lang-en" && c.word.trim().toLowerCase() === text);
}

export interface SessionPlan {
  /** Shown as worked examples (only in a schema's first session). */
  worked: SchemaPhrase[];
  /** Guessed from the picture. */
  predict: SchemaPhrase[];
  /** Whether this is the schema's first session: the picture stays on screen while guessing. */
  first: boolean;
  /** New phrases still left after this session. */
  left: number;
}

/** The next session of a schema: at most NEW_PER_SESSION new phrases, worked examples first. */
export function planSession(schema: Schema, cards: Vocabulary[]): SessionPlan {
  const fresh = schema.phrases.filter((p) => !cardFor(schema, p, cards));
  const first = fresh.length === schema.phrases.length;
  const worked = first ? schema.phrases.slice(0, WORKED) : [];
  const predict = fresh.filter((p) => !worked.includes(p)).slice(0, NEW_PER_SESSION - worked.length);
  return { worked, predict, first, left: fresh.length - worked.length - predict.length };
}

/** Make the session's phrases into cards (or tag the learner's own card with the schema). Returns the card ids. */
export async function addSchemaCards(schema: Schema, phrases: SchemaPhrase[], today: string, db: PolyglotDB = getDB()): Promise<string[]> {
  const ids: string[] = [];
  const theme = schemaTheme(schema);
  for (const p of phrases) {
    const all = await db.vocabulary.where("languageId").equals("lang-en").toArray();
    const have = cardFor(schema, p, all);
    if (have) {
      if (!have.themeIds?.includes(theme)) await db.vocabulary.update(have.id, { themeIds: [...(have.themeIds ?? []), theme], updatedAt: nowIso() });
      ids.push(have.id);
      continue;
    }
    ids.push(
      await saveVocabulary(
        {
          id: schemaCardId(schema, p),
          languageId: "lang-en",
          word: p.phrase,
          translation: p.zh,
          partOfSpeech: "phrase",
          exampleSentence: p.example,
          category: "collocation",
          source: `Schema Workshop · ${schema.word}`,
          themeIds: [theme],
          // The workshop's own definition: no dictionary lookup replaces it.
          dictionary: { checkedAt: nowIso(), definition: p.definition },
        },
        today,
        db,
      ),
    );
  }
  return ids;
}

/** A schema is mastered when every phrase is a card at Lv.4 or higher (eight days between reviews). */
export const MASTERED_LEVEL = 4;

export function schemaState(schema: Schema, cards: Vocabulary[], levelOf: (id: string) => number | undefined) {
  const held = schema.phrases.map((p) => cardFor(schema, p, cards)).filter((c): c is Vocabulary => !!c);
  const levels = held.map((c) => levelOf(c.id) ?? 1);
  return {
    cards: held,
    started: held.length > 0,
    complete: held.length === schema.phrases.length,
    mastered: held.length === schema.phrases.length && levels.every((l) => l >= MASTERED_LEVEL),
    atLevel: levels.filter((l) => l >= MASTERED_LEVEL).length,
  };
}


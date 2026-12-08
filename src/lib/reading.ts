import { localProgressChanged } from "@/lib/storage/localProgress";
import { nowIso } from "@/lib/dates";
import { wordCount, type ReadingArticle } from "@/data/reading";

/**
 * The Reading Room (docs/LEARNING_PRINCIPLES.md §4). While reading, the learner only underlines words, like
 * a pencil on a newspaper (Multiple Track Attack), so the reading isn't interrupted (SSS); the meanings
 * come after. An article counts as read on evidence: the end was reached, after at least the time it takes
 * to read it at 400 words a minute. Read articles add to a running total towards a million words.
 */

export interface Token {
  text: string;
  /** A word that can be underlined; spaces and punctuation are not. */
  word: boolean;
}

export interface Sentence {
  text: string;
  tokens: Token[];
}

const WORD = /[A-Za-z]+(?:['’-][A-Za-z]+)*/g;

export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index), word: false });
    out.push({ text: m[0], word: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), word: false });
  return out;
}

/** A paragraph's sentences, each with its tokens. A full stop inside a number or initials isn't expected here. */
export function sentencesOf(paragraph: string): Sentence[] {
  return paragraph
    .split(/(?<=[.!?]['’"]?)\s+(?=[A-Z'‘"])/)
    .filter(Boolean)
    .map((text) => ({ text, tokens: tokenize(text) }));
}

/** An underlined span: paragraph, sentence, and its first and last token (inclusive). */
export interface Mark {
  p: number;
  s: number;
  from: number;
  to: number;
}

export const markKey = (m: Mark) => `${m.p}.${m.s}.${m.from}.${m.to}`;

/** What an underline says: the words from the first to the last, in lower case unless a name. */
export function markText(sentence: Sentence, m: Pick<Mark, "from" | "to">): string {
  const raw = sentence.tokens
    .slice(m.from, m.to + 1)
    .map((t) => t.text)
    .join("")
    .replace(/[^A-Za-z'’ -]+/g, " ")
    .replace(/’/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return raw.toLowerCase();
}

/** Whether a token is inside one of the marks of its sentence. */
export const markOf = (marks: Mark[], p: number, s: number, t: number) => marks.find((m) => m.p === p && m.s === s && t >= m.from && t <= m.to);

/** Toggle a single-word underline; a word inside a phrase removes the whole phrase. */
export function toggleWord(marks: Mark[], p: number, s: number, t: number): Mark[] {
  const hit = markOf(marks, p, s, t);
  if (hit) return marks.filter((m) => m !== hit);
  return [...marks, { p, s, from: t, to: t }];
}

/** A phrase from the anchor to this token (same sentence); any marks it overlaps are replaced. */
export function addPhrase(marks: Mark[], anchor: Pick<Mark, "p" | "s" | "from">, t: number): Mark[] {
  const from = Math.min(anchor.from, t);
  const to = Math.max(anchor.from, t);
  const rest = marks.filter((m) => !(m.p === anchor.p && m.s === anchor.s && m.from <= to && m.to >= from));
  return [...rest, { p: anchor.p, s: anchor.s, from, to }];
}

/** Reading time that counts as having read the whole article (400 words a minute), in milliseconds. */
export const minReadMs = (a: ReadingArticle) => Math.round((wordCount(a) / 400) * 60_000);

/* --------------------------------- progress -------------------------------- */

export interface ReadingProgress {
  /** Articles read on evidence: when, and how many words. */
  read: Record<string, { at: string; words: number }>;
  /** Underlines not yet sorted out, by article: kept if the learner leaves and comes back. */
  marks: Record<string, Mark[]>;
  /** Cards added from each article. */
  added: Record<string, string[]>;
  /** Times each article was listened to from the first sentence to the last (100LS). */
  listens: Record<string, number>;
}

export const READING_STORE = "polyglot.reading.v1";
const EMPTY: ReadingProgress = { read: {}, marks: {}, added: {}, listens: {} };

export function loadReading(): ReadingProgress {
  try {
    const raw = typeof localStorage === "undefined" ? null : localStorage.getItem(READING_STORE);
    const p = raw ? (JSON.parse(raw) as Partial<ReadingProgress>) : {};
    return { read: p.read ?? {}, marks: p.marks ?? {}, added: p.added ?? {}, listens: p.listens ?? {} };
  } catch {
    return EMPTY;
  }
}

export function saveReading(p: ReadingProgress) {
  try {
    localStorage.setItem(READING_STORE, JSON.stringify(p));
    localProgressChanged();
  } catch {
    /* storage full or blocked */
  }
}

export const withMarks = (p: ReadingProgress, id: string, marks: Mark[]): ReadingProgress => ({ ...p, marks: { ...p.marks, [id]: marks } });

/** Read once counts once: reading an article again doesn't add its words to the total twice. */
export const withRead = (p: ReadingProgress, a: ReadingArticle): ReadingProgress => (p.read[a.id] ? p : { ...p, read: { ...p.read, [a.id]: { at: nowIso(), words: wordCount(a) } } });

export const withAdded = (p: ReadingProgress, id: string, cardIds: string[]): ReadingProgress => ({
  ...p,
  marks: { ...p.marks, [id]: [] },
  added: { ...p.added, [id]: [...new Set([...(p.added[id] ?? []), ...cardIds])] },
});

/** One more full listen (every sentence played, start to end, without skipping ahead). */
export const withListen = (p: ReadingProgress, id: string): ReadingProgress => ({ ...p, listens: { ...p.listens, [id]: (p.listens[id] ?? 0) + 1 } });

/** 100LS: the same material listened to and shadowed a hundred times, until it is your own. */
export const LISTEN_GOAL = 100;

/** The pause after a sentence in shadowing, long enough to say it back: about 0.45 s a word, at least 1.5 s. */
export const shadowPauseMs = (sentence: string) => Math.max(1500, Math.round(sentence.split(/\s+/).length * 450));

export const totalWordsRead = (p: ReadingProgress) => Object.values(p.read).reduce((n, r) => n + r.words, 0);

/** The million words SSS extensive reading aims for. */
export const READING_GOAL = 1_000_000;

/** A comfortable number of new words from one article (cognitive load): more is allowed, with a note. */
export const SUGGESTED_NEW = 8;

/**
 * Daily practice for the Core 30 (src/data/core30.ts). Every day, every word you've met comes up
 * once, and new words join ten at a time until all 30 are in play. Each word climbs a ladder of
 * question types, from seeing its picture to using it with no options:
 *
 *   level 0  picture  — which word is this picture?
 *   level 1  gap      — fill the sentence (options)
 *   level 2  logic    — an abstract use: which core picture is behind it?
 *   level 3  trap     — the natural sentence, or what a fixed phrase means
 *   level 4  type     — fill the sentence, typing the word
 *   level 5  mastered — still practised daily, with a mixed question
 *
 * A right answer moves the word up one level, a wrong one moves it down one and the question comes
 * back later in the same session. Progress lives in this browser (localStorage).
 */
import { CORE30, coreById, corePicture, type CoreWord, type Gap, type Trap } from "@/data/core30";
import { localProgressChanged } from "@/lib/storage/localProgress";

export const MAX_LEVEL = 5;
export const NEW_PER_DAY = 10;
export const ROUND = 10;

export type QType = "picture" | "gap" | "logic" | "trap" | "type";
const LADDER: QType[] = ["picture", "gap", "logic", "trap", "type"];

export interface WordState {
  level: number;
  right: number;
  wrong: number;
  /** The day it was last asked, and the day it was first met (YYYY-MM-DD). */
  last?: string;
  since?: string;
}

export interface CoreProgress {
  words: Record<string, WordState>;
  /** Words met so far, in the order they were introduced. */
  met: string[];
  /** Words answered on each day. */
  days: Record<string, string[]>;
}

export const EMPTY: CoreProgress = { words: {}, met: [], days: {} };
const KEY = "polyglot.core30.v1";

export function loadCore(): CoreProgress {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as CoreProgress) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function saveCore(p: CoreProgress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    localProgressChanged();
  } catch {}
}

/** The order words are introduced: space words and verbs alternate, pairs close together. */
export const INTRO_ORDER = ["in", "go", "on", "come", "at", "put", "to", "take", "from", "get", "for", "give", "with", "have", "about", "make", "do", "between", "keep", "under", "want", "need", "know", "think", "feel", "look", "find", "use", "work", "say"];

/** Today's words: everything met before, plus new ones until ten have been introduced today. */
export function todaysWords(p: CoreProgress, today: string): { ids: string[]; fresh: string[] } {
  const introducedToday = p.met.filter((id) => p.words[id]?.since === today).length;
  const fresh = INTRO_ORDER.filter((id) => !p.met.includes(id)).slice(0, Math.max(0, NEW_PER_DAY - introducedToday));
  return { ids: [...p.met, ...fresh], fresh };
}

/** Words still to answer today, weakest first, space words and verbs mixed. */
export function todaysQueue(p: CoreProgress, today: string): string[] {
  const done = new Set(p.days[today] ?? []);
  const { ids } = todaysWords(p, today);
  const left = ids.filter((id) => !done.has(id));
  const lvl = (id: string) => p.words[id]?.level ?? -1;
  const space = left.filter((id) => coreById(id)?.kind === "space").sort((a, b) => lvl(a) - lvl(b));
  const verbs = left.filter((id) => coreById(id)?.kind === "verb").sort((a, b) => lvl(a) - lvl(b));
  const out: string[] = [];
  while (space.length || verbs.length) {
    if (verbs.length) out.push(verbs.shift()!);
    if (space.length) out.push(space.shift()!);
  }
  return out;
}

export function typeFor(level: number, seed: number): QType {
  if (level < MAX_LEVEL) return LADDER[Math.max(0, level)];
  return LADDER[1 + (seed % 4)];
}

export interface Question {
  word: CoreWord;
  type: QType;
  /** The line shown above the options. */
  prompt: string;
  /** For gap and type questions: the sentence with ___. */
  sentence?: string;
  /** The highlighted word in a logic question's sentence. */
  options: string[];
  answer: string;
  why: string;
  whyZh: string;
  /** Typed answers that also count (other forms of the answer word). */
  accept?: string[];
}

function pick<T>(list: T[], n: number, rand: () => number): T[] {
  const copy = [...list];
  const out: T[] = [];
  while (copy.length && out.length < n) out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  return out;
}

export function shuffled<T>(list: T[], rand: () => number = Math.random): T[] {
  return pick(list, list.length, rand);
}

/** Same-kind words to stand beside the answer: its look-alikes first. */
function rivals(w: CoreWord, n: number, rand: () => number): CoreWord[] {
  const pairs = w.pair.map((id) => coreById(id)).filter((x): x is CoreWord => !!x && x.kind === w.kind);
  const rest = CORE30.filter((x) => x.kind === w.kind && x.id !== w.id && !w.pair.includes(x.id));
  return [...pick(pairs, n, rand), ...pick(rest, n, rand)].slice(0, n);
}

export function buildQuestion(id: string, type: QType, rand: () => number = Math.random): Question {
  const w = coreById(id)!;
  const coreWhy = { why: `${w.id}: ${w.core}`, whyZh: `${w.id}：${w.coreZh}` };
  if (type === "picture") {
    return { word: w, type, prompt: "Which word is this picture?", options: shuffled([w.id, ...rivals(w, 3, rand).map((x) => x.id)], rand), answer: w.id, ...coreWhy };
  }
  if (type === "gap" || type === "type") {
    const gap: Gap = w.gaps[Math.floor(rand() * w.gaps.length)];
    const base = { word: w, type, prompt: type === "gap" ? "Fill the gap." : "Type the missing word.", sentence: gap.s, answer: gap.a, ...coreWhy };
    return type === "gap" ? { ...base, options: shuffled([gap.a, ...gap.d], rand) } : { ...base, options: [], accept: [gap.a.toLowerCase()] };
  }
  if (type === "logic") {
    const rung = w.ladder[2 + Math.floor(rand() * (w.ladder.length - 2))];
    const others = rivals(w, 3, rand);
    return {
      word: w,
      type,
      prompt: `Which picture is behind "${w.id}" here?`,
      sentence: rung.en,
      options: shuffled([corePicture(w), ...others.map((x) => corePicture(x))], rand),
      answer: corePicture(w),
      why: `${rung.en} — ${w.core}`,
      whyZh: `${rung.zh}（${w.coreZh}）`,
    };
  }
  const trap: Trap = w.traps[Math.floor(rand() * w.traps.length)];
  if (trap.kind === "natural")
    return { word: w, type, prompt: "Trap! Which one does a native speaker say?", options: shuffled([trap.good, trap.bad], rand), answer: trap.good, why: trap.why, whyZh: trap.zh };
  return { word: w, type, prompt: `Trap! ${trap.s} What does it mean?`, options: shuffled([trap.a, ...trap.d], rand), answer: trap.a, why: trap.why, whyZh: trap.zh };
}

/** Typed answers: case and surrounding spaces don't matter. */
export function checkTyped(q: Question, text: string): boolean {
  const t = text.trim().toLowerCase();
  return t === q.answer.toLowerCase() || !!q.accept?.includes(t);
}

/** Record an answer. Wrong answers drop a level; the first answer of the day decides the day's tick. */
export function recordAnswer(p: CoreProgress, id: string, ok: boolean, today: string): CoreProgress {
  const prev = p.words[id] ?? { level: 0, right: 0, wrong: 0 };
  const level = ok ? Math.min(MAX_LEVEL, prev.level + 1) : Math.max(0, prev.level - 1);
  const met = p.met.includes(id) ? p.met : [...p.met, id];
  const day = p.days[today] ?? [];
  return {
    words: { ...p.words, [id]: { level, right: prev.right + (ok ? 1 : 0), wrong: prev.wrong + (ok ? 0 : 1), last: today, since: prev.since ?? today } },
    met,
    days: { ...p.days, [today]: day.includes(id) ? day : [...day, id] },
  };
}

export const mastered = (p: CoreProgress) => CORE30.filter((w) => (p.words[w.id]?.level ?? 0) >= MAX_LEVEL).length;

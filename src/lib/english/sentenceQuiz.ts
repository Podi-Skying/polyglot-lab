import { seededShuffle } from "@/lib/japanese/sentence";

/**
 * Understanding questions for an English book sentence (Dragon English 100 and similar), in English only.
 * They test whether the learner understands the sentence, not whether they remember it word for word:
 *
 * - choose: the word that carries the meaning is taken out; four options all fit the grammar, only one
 *   makes sense.
 * - judge: the sentence is shown as it is or with that word swapped for a word from another sentence; the
 *   learner says whether it makes sense, and if not, finds the wrong word and picks the right one.
 * - order: the sentence in shuffled chunks, put back in order.
 *
 * Distractors come from the other sentences of the same book, picked by word shape (same ending, similar
 * length), so now and then one may also make sense: the question can be reported and skipped.
 */

export type SentenceQuizKind = "choose" | "judge" | "order";

export interface ChooseQuiz {
  kind: "choose";
  /** The sentence split around the blank. */
  before: string;
  after: string;
  answer: string;
  options: string[];
}

export interface JudgeQuiz {
  kind: "judge";
  /** The sentence as shown, as parts: words at odd indexes (see `wordParts`). */
  parts: string[];
  /** Whether the shown sentence is the real one. */
  makesSense: boolean;
  /** Part index of the swapped word (when it does not make sense). */
  wrongPart?: number;
  /** The word that belongs there, and the options to fix it. */
  answer: string;
  fixOptions: string[];
}

export interface OrderQuiz {
  kind: "order";
  chunks: string[];
  shuffled: string[];
}

export type SentenceQuiz = ChooseQuiz | JudgeQuiz | OrderQuiz;

const STOP = new Set(
  "a an the of to in on at by for and or but if is are was were be been being am it its this that these those i you he she we they me him her us them my your his our their with as from not no do does did done so than too very can could will would shall should may might must have has had there here what when where which who whom whose why how all any some each every more most much many such just also only then into onto over under about after before again once out up down off yes".split(
    " ",
  ),
);

/** Words at odd indexes, the text between them at even ones; joining the parts gives the sentence back. */
export const wordParts = (sentence: string): string[] => sentence.split(/([A-Za-z][A-Za-z'’-]*)/);

const isContent = (w: string) => w.length >= 3 && !STOP.has(w.toLowerCase()) && !/['’]/.test(w);

const SHAPES: [string, RegExp][] = [
  ["ly", /ly$/],
  ["ing", /ing$/],
  ["ed", /ed$/],
  ["adj", /(ous|ful|ive|able|ible|less|ical|ic|al|ent|ant|ary|ish)$/],
  ["s", /[^s]s$/],
];
/** A rough word class from the ending: enough to keep options grammatical without a tagger. */
export const shapeOf = (w: string) => SHAPES.find(([, re]) => re.test(w.toLowerCase()))?.[0] ?? "base";

function hash(seed: string): number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** The part index of the word the meaning hangs on: the longest content word, with endings that mark a describing word first. */
export function keyWordPart(parts: string[]): number | null {
  let best: number | null = null;
  let bestScore = -1;
  for (let i = 1; i < parts.length; i += 2) {
    const w = parts[i];
    if (!isContent(w) || w.length < 4) continue;
    // A capital inside the sentence is likely a name: not a meaning word to test.
    if (i > 1 && /^[A-Z]/.test(w)) continue;
    const score = w.length + (shapeOf(w) === "adj" ? 3 : 0);
    if (score > bestScore) {
      best = i;
      bestScore = score;
    }
  }
  return best;
}

const matchCase = (w: string, like: string) => (/^[A-Z]/.test(like) ? w[0].toUpperCase() + w.slice(1) : w);

/** Words from the other sentences that look like `answer` (same ending, similar length), most alike first. */
export function distractors(answer: string, sentence: string, others: string[], seed: string, n = 3): string[] {
  const own = new Set((sentence.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []).map((w) => w.toLowerCase()));
  const a = answer.toLowerCase();
  const stem = a.slice(0, Math.max(4, a.length - 3));
  const pool = new Set<string>();
  for (const o of others)
    for (const w of o.match(/[A-Za-z][A-Za-z'’-]*/g) ?? []) {
      const l = w.toLowerCase();
      // Skip names, the sentence's own words and forms of the answer itself.
      if (!isContent(w) || /^[A-Z]/.test(w) || own.has(l) || l.startsWith(stem) || a.startsWith(l.slice(0, Math.max(4, l.length - 3)))) continue;
      pool.add(l);
    }
  const shape = shapeOf(a);
  const near = (list: string[]) => seededShuffle(list, seed).sort((x, y) => Math.abs(x.length - a.length) - Math.abs(y.length - a.length));
  const same = near([...pool].filter((w) => shapeOf(w) === shape)).slice(0, 8);
  const picked = seededShuffle(same, `${seed}:pick`).slice(0, n);
  if (picked.length < n) picked.push(...near([...pool].filter((w) => !picked.includes(w))).slice(0, n - picked.length));
  return picked.map((w) => matchCase(w, answer));
}

function chooseQuiz(sentence: string, others: string[], seed: string): ChooseQuiz | null {
  const parts = wordParts(sentence);
  const k = keyWordPart(parts);
  if (k === null) return null;
  const answer = parts[k];
  const wrong = distractors(answer, sentence, others, seed);
  if (wrong.length < 3) return null;
  return { kind: "choose", before: parts.slice(0, k).join(""), after: parts.slice(k + 1).join(""), answer, options: seededShuffle([answer, ...wrong], `${seed}:options`) };
}

function judgeQuiz(sentence: string, others: string[], seed: string): JudgeQuiz | null {
  const parts = wordParts(sentence);
  const k = keyWordPart(parts);
  if (k === null) return null;
  const answer = parts[k];
  const wrong = distractors(answer, sentence, others, seed);
  if (wrong.length < 3) return null;
  // About one in three is the real sentence, so "it makes sense" is a real answer too.
  if (hash(`${seed}:real`) % 3 === 0) return { kind: "judge", parts, makesSense: true, answer, fixOptions: [] };
  const shown = [...parts];
  shown[k] = wrong[0];
  return { kind: "judge", parts: shown, makesSense: false, wrongPart: k, answer, fixOptions: seededShuffle([answer, wrong[1], wrong[2]], `${seed}:fix`) };
}

function orderQuiz(sentence: string, seed: string): OrderQuiz | null {
  const words = sentence.trim().split(/\s+/);
  if (words.length < 4) return null;
  const size = Math.max(1, Math.round(words.length / 5));
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(" "));
  if (chunks.length < 3) return null;
  let shuffled = chunks;
  for (let i = 0; i < 8 && shuffled.every((c, j) => c === chunks[j]); i++) shuffled = seededShuffle(chunks, `${seed}:${i}`);
  if (shuffled.every((c, j) => c === chunks[j])) shuffled = [...chunks].reverse();
  return { kind: "order", chunks, shuffled };
}

/** The question for the n-th quiz of a sentence: choose and judge take turns; every fifth is order. */
export const KIND_CYCLE: SentenceQuizKind[] = ["choose", "judge", "choose", "judge", "order"];

export function sentenceQuiz(sentence: string, others: string[], n: number, seed: string): SentenceQuiz | null {
  const first = KIND_CYCLE[n % KIND_CYCLE.length];
  const order: SentenceQuizKind[] = [first, ...(["choose", "judge", "order"] as const).filter((k) => k !== first)];
  for (const kind of order) {
    const q = kind === "choose" ? chooseQuiz(sentence, others, seed) : kind === "judge" ? judgeQuiz(sentence, others, seed) : orderQuiz(sentence, seed);
    if (q) return q;
  }
  return null;
}

/** Whether chunks put in this order give the sentence back (equal chunks are interchangeable). */
export const orderIsRight = (q: OrderQuiz, placed: string[]) => placed.length === q.chunks.length && placed.every((c, i) => c === q.chunks[i]);

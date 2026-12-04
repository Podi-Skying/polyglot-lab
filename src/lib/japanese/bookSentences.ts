import type { LearningUnit } from "@/types";
import { seededShuffle } from "@/lib/japanese/sentence";

/**
 * Book sentences (Dragon English 100 and similar): each unit pairs a Japanese sentence with its English.
 * In the Japanese course the learner first understands the Japanese from the English (stage 1), then
 * recognises it (stage 2: pick it out, put its chunks in order). Producing it comes later (stage 3–4).
 * The book's text is never in the code: it comes from the learner's own import, kept in their browser.
 */

export const EN_BOOK_COURSE = "dragon-english-100";
export const JA_BOOK_COURSE = "dragon-japanese-100";
export const JA_BOOK_TITLE = "Dragon English 100 — Japanese Sentences";

const KANA = /[぀-ヿ]/;
const KANJI = /[㐀-鿿豈-﫿々〆ヶ]/;
export const hasKana = (s: string | undefined) => !!s && KANA.test(s);
export const hasKanji = (s: string) => KANJI.test(s);
export const toHiragana = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** An English unit whose prompt is Japanese: its English practice must not show that Japanese. */
export const isJapanesePromptUnit = (unit: Pick<LearningUnit, "prompt" | "content">, langCode: string | undefined) => langCode === "en" && hasKana(unit.prompt) && !!unit.content;

const STOP = new Set("a an the of to in on at by for and or but if is are was were be been am it its this that these those i you he she we they me him her us them my your his our their with as from not no do does did so than too very can could will would shall should may might must have has had".split(" "));

/**
 * The English practice for such a unit: the sentence with every other content word hidden (first letter
 * kept). Deterministic, so the same unit always shows the same gaps.
 */
export function clozeOf(english: string): string {
  let n = 0;
  return english.replace(/[A-Za-z][A-Za-z'’-]*/g, (w) => {
    if (w.length < 3 || STOP.has(w.toLowerCase())) return w;
    n++;
    return n % 2 === 1 ? w[0] + "_".repeat(w.length - 1) : w;
  });
}

/* ------------------------------ tokens & chunks ----------------------------- */

export interface JaToken {
  surface: string;
  /** Hiragana reading of the surface ("" when unknown). */
  reading: string;
  /** Dictionary form, used to look the word up. */
  basic: string;
  pos: string;
  /** Finer part of speech (非自立, 接尾, …). */
  detail: string;
}

export interface JaChunk {
  text: string;
  tokens: JaToken[];
  /** The content word the chunk is about, in dictionary form (for the gloss). */
  head?: string;
}

const CONTENT = new Set(["名詞", "動詞", "形容詞", "副詞", "連体詞", "接続詞", "感動詞", "接頭詞"]);

/**
 * Group tokens into chunks a learner can hold: a content word with the particles and endings that follow
 * it (車を / 運転する / のは / 危険だ). Compound nouns, prefixes and dependent words stay with their head.
 */
export function chunksOf(tokens: JaToken[]): JaChunk[] {
  const chunks: JaChunk[] = [];
  let prev: JaToken | undefined;
  for (const t of tokens) {
    const startsNew =
      CONTENT.has(t.pos) &&
      t.detail !== "非自立" &&
      t.detail !== "接尾" &&
      !(prev && prev.pos === "接頭詞") &&
      !(prev && prev.pos === "名詞" && t.pos === "名詞" && prev.detail !== "非自立") &&
      !(prev && prev.pos === "名詞" && prev.detail === "数" && t.detail === "助数詞") &&
      // 運転 + する is one verb.
      !(prev && prev.detail === "サ変接続" && t.pos === "動詞" && (t.basic === "する" || t.surface === "する"));
    if (startsNew || chunks.length === 0) chunks.push({ text: "", tokens: [] });
    const c = chunks[chunks.length - 1];
    c.tokens.push(t);
    c.text += t.surface;
    if (!c.head && CONTENT.has(t.pos) && t.pos !== "接頭詞") c.head = t.basic && t.basic !== "*" ? t.basic : t.surface;
    prev = t;
  }
  return chunks;
}

/**
 * Ruby parts for one token: kanji get their reading on top, kana around them stay as they are
 * (空けて, あけて: 空[あ] + けて). Falls back to the whole reading over the whole word.
 */
export function rubyParts(t: Pick<JaToken, "surface" | "reading">): { text: string; ruby?: string }[] {
  const { surface } = t;
  const reading = toHiragana(t.reading);
  if (!hasKanji(surface) || !reading || toHiragana(surface) === reading) return [{ text: surface }];
  // Kana shared at the start and end are written plainly.
  let a = 0;
  while (a < surface.length && a < reading.length && !hasKanji(surface[a]) && toHiragana(surface[a]) === reading[a]) a++;
  let b = 0;
  while (b < surface.length - a && b < reading.length - a && !hasKanji(surface[surface.length - 1 - b]) && toHiragana(surface[surface.length - 1 - b]) === reading[reading.length - 1 - b]) b++;
  const mid = surface.slice(a, surface.length - b);
  const midReading = reading.slice(a, reading.length - b);
  const parts: { text: string; ruby?: string }[] = [];
  if (a) parts.push({ text: surface.slice(0, a) });
  parts.push(midReading ? { text: mid, ruby: midReading } : { text: mid });
  if (b) parts.push({ text: surface.slice(surface.length - b) });
  return parts;
}

/* ---------------------------------- stage 2 --------------------------------- */

/** The chunks in a shuffled order that is never the right one (when there is more than one). */
export function shuffledChunks(chunks: string[], seed: string): string[] {
  if (chunks.length < 2) return [...chunks];
  for (let i = 0; i < 8; i++) {
    const s = seededShuffle(chunks, `${seed}:${i}`);
    if (s.some((c, j) => c !== chunks[j])) return s;
  }
  return [...chunks].reverse();
}

/** Three Japanese sentences to choose from: the right one and two others from the same book, closest in length. */
export function sentenceOptions(unit: LearningUnit, all: LearningUnit[]): string[] {
  const right = unit.content!;
  const others = all
    .filter((u) => u.id !== unit.id && u.content && u.content !== right)
    .sort((x, y) => Math.abs(x.content!.length - right.length) - Math.abs(y.content!.length - right.length))
    .slice(0, 2)
    .map((u) => u.content!);
  return seededShuffle([right, ...others], unit.id);
}

/** Stage progress from a unit's saved activities. */
export interface SentenceStages {
  understood: boolean;
  chose: boolean;
  ordered: boolean;
}

export function stagesOf(activities: { activityType: string; notes?: string; autoScore?: number }[]): SentenceStages {
  const passed = (n: string) => activities.some((a) => a.activityType === "assess" && a.notes === n && (a.autoScore ?? 0) >= 1);
  return { understood: activities.some((a) => a.activityType === "understand"), chose: passed("choose"), ordered: passed("order") };
}

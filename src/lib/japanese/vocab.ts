import type { CardSkill, Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";
import type { TrainingQuestion } from "@/lib/cards/training";
import { isDueCard } from "@/lib/cards/mastery";
import { JA_AUDIO_LINES } from "@/data/japaneseAudio";
import { JA_ROUND, JA_WORDS, jaKeyOf, jaWord, type JaWord } from "@/data/japaneseVocab";
import { toRomaji } from "./romaji";

/**
 * Questions for Japanese vocabulary cards. Everything a question shows is Japanese or English (the quiz
 * rule: no Chinese inside a question). Choice questions are a first check and never move a card up;
 * typed questions (reading, production, a word in a sentence) are the evidence that does, exactly as for
 * English cards (lib/cards/mastery.ts).
 */
export type JaQuestionType = "meaning-choice" | "reading-choice" | "listen-choice" | "reading-type" | "produce-type" | "context-type";

export interface JaQuestion {
  id: string;
  type: JaQuestionType;
  cardId: string;
  word: JaWord;
  skill: CardSkill;
  /** For choice questions: the options (surface, kana or English) and the right one. */
  options?: string[];
  answer: string;
  /** Typed questions: every written form that counts as right (kanji, kana, romaji). */
  accepted?: string[];
  /** context-type: the word in a short passage (lib/japanese/passage), when it has one. */
  passage?: NonNullable<TrainingQuestion["passage"]>;
}

export const JA_TYPE_SKILL: Record<JaQuestionType, CardSkill> = {
  "meaning-choice": "recognition",
  "reading-choice": "recognition",
  "listen-choice": "listening",
  "reading-type": "recall",
  "produce-type": "recall",
  "context-type": "application",
};

/** Katakana → hiragana, so コーヒー and こーひー compare equal. */
const hira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** What a typed answer is compared on: no spaces or punctuation, kana folded to hiragana, romaji lower-case. */
export function normalizeJa(s: string): string {
  return hira(s.normalize("NFKC").trim().toLowerCase()).replace(/[\s'’\-。、．，,.!?！？「」]/g, "");
}

/** Written forms accepted for a word or phrase: as written, its reading, and its Hepburn romaji. */
export function acceptedForms(surface: string, kana: string): string[] {
  const romaji = toRomaji(kana);
  return [...new Set([surface, kana, romaji, romaji.replace(/'/g, "")].map(normalizeJa))];
}

export function checkJa(input: string, accepted: string[]): boolean {
  const n = normalizeJa(input);
  return n.length > 0 && accepted.includes(n);
}

/** Has the word a kanji spelling worth a reading question? (パン, コーヒー, バス don't.) */
export const hasKanji = (w: JaWord) => /[一-鿿]/.test(w.surface);
/** A pre-recorded clip exists for the word, so a listening question works on every device. */
export const hasClip = (w: JaWord) => JA_AUDIO_LINES.has(w.surface);

/** Small deterministic shuffle, so a question looks the same if the page re-renders. */
function shuffle<T>(list: T[], seed: string): T[] {
  let h = 0;
  for (const c of seed) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = (Math.imul(h, 1103515245) + 12345) | 0;
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Three other words for the options: same part of speech first, never one that shares the answer. */
function distractors(w: JaWord, field: (x: JaWord) => string, seed: string): string[] {
  const right = field(w);
  const pool = JA_WORDS.filter((x) => x.key !== w.key && field(x) !== right);
  const same = shuffle(pool.filter((x) => x.pos === w.pos), seed);
  const other = shuffle(pool.filter((x) => x.pos !== w.pos), seed);
  return [...new Set([...same, ...other].map(field))].slice(0, 3);
}

/**
 * The question type for a card, by how far it is: a new card is met with choices, then its reading and
 * production are typed, and from Lv.3 it is used in a sentence. `n` rotates between the types of a stage.
 */
export function questionTypeFor(w: JaWord, m: CardMastery | undefined, n: number): JaQuestionType {
  const answered = m?.attempts ?? 0;
  if (answered === 0) return "meaning-choice";
  if (answered === 1) return hasKanji(w) ? "reading-choice" : hasClip(w) ? "listen-choice" : "meaning-choice";
  const level = m?.level ?? 1;
  const typed: JaQuestionType[] = level >= 3 ? ["context-type", "produce-type", ...(hasKanji(w) ? (["reading-type"] as const) : [])] : [...(hasKanji(w) ? (["reading-type"] as const) : []), "produce-type", "context-type"];
  // Every few questions, a choice keeps listening in the mix where a clip exists.
  if (hasClip(w) && n % 4 === 3) return "listen-choice";
  return typed[n % typed.length];
}

export function jaQuestion(cardId: string, type: JaQuestionType): JaQuestion | null {
  const key = jaKeyOf(cardId);
  const w = key ? jaWord(key) : undefined;
  if (!w) return null;
  const id = `jv:${type}:${w.key}`;
  const base = { id, type, cardId, word: w, skill: JA_TYPE_SKILL[type] };
  switch (type) {
    case "meaning-choice":
      return { ...base, answer: w.meaningEn, options: shuffle([w.meaningEn, ...distractors(w, (x) => x.meaningEn, id)], id) };
    case "reading-choice":
      return { ...base, answer: w.kana, options: shuffle([w.kana, ...distractors(w, (x) => x.kana, id)], id) };
    case "listen-choice":
      return { ...base, answer: w.surface, options: shuffle([w.surface, ...distractors(w, (x) => x.surface, id)], id) };
    case "reading-type":
      // The reading itself: the kanji spelling doesn't count here.
      return { ...base, answer: w.kana, accepted: acceptedForms(w.kana, w.kana) };
    case "produce-type":
      return { ...base, answer: w.surface, accepted: acceptedForms(w.surface, w.kana) };
    case "context-type":
      return { ...base, answer: w.blank, accepted: acceptedForms(w.blank, w.blankKana) };
  }
}

/** The example with the word blanked out. */
export const blanked = (w: JaWord) => w.example.replace(w.blank, "＿＿");

/**
 * A round: due cards first, then cards never answered, then the weakest, up to JA_ROUND. Only Japanese
 * workshop cards already collected take part. A card not due isn't asked twice in a day if it was answered
 * today already, unless nothing else is left.
 */
export function jaRound(cards: Vocabulary[], mastery: Map<string, CardMastery>, today: string, size = JA_ROUND): string[] {
  const ours = cards.filter((c) => jaKeyOf(c.id));
  const m = (id: string) => mastery.get(id);
  const due = ours.filter((c) => m(c.id)?.attempts && isDueCard(m(c.id)!, today));
  const fresh = ours.filter((c) => !m(c.id)?.attempts);
  const rest = ours
    .filter((c) => !due.includes(c) && !fresh.includes(c))
    .sort((a, b) => (m(a.id)?.level ?? 1) - (m(b.id)?.level ?? 1) || (m(a.id)?.scores.recall ?? 0) - (m(b.id)?.scores.recall ?? 0));
  return [...due, ...fresh, ...rest].slice(0, size).map((c) => c.id);
}

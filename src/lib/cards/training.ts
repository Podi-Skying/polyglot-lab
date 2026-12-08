import type { CardActivity, CardSkill, Vocabulary } from "@/types";
import { blankOut } from "./answer";
import { THEMES } from "@/data/realms";
import { IELTS_POOL } from "@/data/ieltsPool";
import { areSynonyms, synonymsOf } from "@/data/synonyms";
import { shuffle } from "./battle";
import { nextSkillFor, type CardMastery } from "./mastery";
import { adverbOf, adverbRule, comparativeOf, ingForm, misspellings, PARTICLES, phrasalParts, posOf, SUFFIXES, suffixOf, verbForms, verbRule } from "./wordForms";

/*
 * English training is English-only: every cue is an English definition, an English sentence, a sound or
 * the word's form. No question shows a Chinese translation or asks for one.
 *
 * Each question type has a generator that returns null when the card lacks what it needs (a sentence,
 * a definition, synonyms, a known suffix...). The picker takes the stage the card is at (mastery.ts:
 * nextSkillFor), keeps the types that can be made, avoids the type this card saw last, and picks one.
 *
 * Only typed answers move a card up (mastery.ts); picking from options is practice and a check. So the
 * recall and application stages use typed types, and the first meeting uses option types.
 */

export type QuestionType =
  | "vocab-cloze"
  | "collocation-cloze"
  | "sentence-completion"
  | "contextual-meaning"
  | "definition-recall"
  | "definition-match"
  | "synonym"
  | "antonym"
  | "odd-one-out"
  | "collocation"
  | "part-of-speech"
  | "affix"
  | "missing-letters"
  | "spelling-audio"
  | "listening-cloze"
  | "spelling-correction"
  | "verb-forms"
  | "error-correction"
  | "passage-cloze"
  | "definition-choice"
  | "spelling-choice"
  | "letter-order"
  | "phrasal-particle"
  | "audio-word"
  | "audio-definition"
  | "comparative"
  | "word-formation";

/** Names and instructions are English on purpose: the question itself is part of the English practice. */
export const QUESTION_TYPES: Record<QuestionType, { name: string; instruction: string; suffix: string }> = {
  "vocab-cloze": { name: "Vocabulary Cloze", instruction: "Type the missing word.", suffix: "a" },
  "collocation-cloze": { name: "Collocation Cloze", instruction: "Type the word that completes this collocation.", suffix: "a" },
  "sentence-completion": { name: "Sentence Completion", instruction: "Choose the word that best completes the sentence.", suffix: "sc" },
  "contextual-meaning": { name: "Contextual Meaning", instruction: "What does the highlighted word mean in this sentence?", suffix: "cm" },
  "definition-recall": { name: "Word from Definition", instruction: "Type the word that matches this definition.", suffix: "d" },
  "definition-match": { name: "Meaning Discrimination", instruction: "Which word matches this definition?", suffix: "gd" },
  synonym: { name: "Synonym", instruction: "Choose the word closest in meaning.", suffix: "gs" },
  antonym: { name: "Antonym", instruction: "Choose the word most opposite in meaning.", suffix: "ga" },
  "odd-one-out": { name: "Odd One Out", instruction: "Which word does not belong with the others?", suffix: "oo" },
  collocation: { name: "Collocation", instruction: "Choose the word that most naturally fills the gap.", suffix: "co" },
  "part-of-speech": { name: "Part of Speech", instruction: "What part of speech is the highlighted word here?", suffix: "ps" },
  affix: { name: "Prefix & Suffix", instruction: "Look at the ending of the word.", suffix: "af" },
  "missing-letters": { name: "Missing Letters", instruction: "Fill in the missing letters and type the whole word.", suffix: "s" },
  "spelling-audio": { name: "Spelling from Audio", instruction: "Listen and type the word you hear.", suffix: "sa" },
  "listening-cloze": { name: "Listening Cloze", instruction: "Listen to the sentence and type the missing word.", suffix: "lc" },
  "spelling-correction": { name: "Spelling Correction", instruction: "This spelling is wrong. Type the word correctly.", suffix: "sx" },
  "verb-forms": { name: "Verb Forms", instruction: "Type the verb form asked for.", suffix: "vf" },
  "error-correction": { name: "Error Correction", instruction: "One word is in the wrong form. Type the correct word.", suffix: "ec" },
  "passage-cloze": { name: "Passage Cloze", instruction: "Choose a word from the box for each gap.", suffix: "p" },
  "definition-choice": { name: "Definition", instruction: "Choose the meaning of this word.", suffix: "dc" },
  "spelling-choice": { name: "Spelling", instruction: "Choose the correct spelling.", suffix: "sp" },
  "letter-order": { name: "Letter Order", instruction: "Put the letters in order and type the word.", suffix: "lo" },
  "phrasal-particle": { name: "Phrasal Verb", instruction: "Choose the word that completes the phrasal verb.", suffix: "pv" },
  "audio-word": { name: "Listen & Choose", instruction: "Listen, then choose the word you hear.", suffix: "aw" },
  "audio-definition": { name: "Listen for Meaning", instruction: "Listen, then choose what the word means.", suffix: "ad" },
  comparative: { name: "Comparative & Superlative", instruction: "Type the form asked for.", suffix: "cs" },
  "word-formation": { name: "Word Formation", instruction: "Type the word in the form asked for.", suffix: "wf" },
};

/** One training question about one card (or, for a passage, several). */
export interface TrainingQuestion {
  id: string;
  cardId: string;
  type: QuestionType;
  skill: CardSkill;
  activity: CardActivity;
  kind: "choose" | "type" | "passage";
  /** Overrides the type's instruction. */
  instruction?: string;
  /** The English cue: a definition, or a direct question ("Type the past simple of …"). */
  prompt?: string;
  /** A sentence, with ______ where the answer goes (cloze) or with the word in it (`highlight`). */
  sentence?: string;
  /** The word to mark inside `sentence`. */
  highlight?: string;
  /** A word shown large (synonym, antonym, affix, spelling correction). */
  word?: string;
  /** What the listen button reads (listening types). */
  speak?: string;
  /** The word with letters hidden, e.g. "p_l_c_". */
  pattern?: string;
  partOfSpeech?: string;
  options?: { key: string; label: string }[];
  /** The right option's key. */
  answerKey?: string;
  /** Typed answers accepted as right. */
  accepted: string[];
  /** Other words that fit (data/synonyms.ts): right, but neither raise nor lower the card. */
  synonyms?: string[];
  /** The answer as shown in feedback. */
  answerText: string;
  /** Why the answer is what it is: a rule or a contrast, shown after the answer. English only. */
  explain?: string;
  /** Passage cloze: one blank per card, and the word box. */
  blanks?: { cardId: string; sentence: string; answer: string }[];
  bank?: string[];
}

const pickOne = <T,>(list: T[], rand: () => number): T => list[Math.floor(rand() * list.length) % list.length];
const lower = (s: string) => s.toLowerCase();
const isPlain = (w: string) => /^[a-z][a-z'-]*$/i.test(w);

/** Hide every other letter after the first, keeping spaces and hyphens: "policy" → "p_l_c_". */
export function spellingPattern(word: string): string {
  let n = 0;
  return [...word]
    .map((ch, i) => {
      if (!/[a-z]/i.test(ch)) return ch;
      n++;
      return i === 0 || n % 2 === 1 ? ch : "_";
    })
    .join("");
}

/** The dictionary sense for the card's own part of speech ("calm" the adjective, not the verb). */
function senseOf(card: Vocabulary) {
  const pos = posOf(card.partOfSpeech);
  const senses = card.dictionary?.senses;
  if (!senses?.length) return undefined;
  return (pos && senses.find((x) => posOf(x.pos) === pos)) || (pos ? undefined : senses[0]);
}

/** The card's English definition, in the sense that matches its part of speech when the dictionary has one. */
/** The game's own short English definitions (theme and IELTS pool words), written for the sense the card is in. */
const OWN_DEFINITIONS = new Map(
  [...THEMES.filter((t) => t.languageCode === "en").flatMap((t) => t.words), ...IELTS_POOL].map((w) => [w.word.toLowerCase(), { pos: w.partOfSpeech, definition: w.definition }] as const),
);

export function definitionOf(card: Vocabulary): string | undefined {
  // A theme or pool word keeps its own definition: the dictionary's first sense is often another meaning.
  if (card.languageId === "lang-en") {
    const own = OWN_DEFINITIONS.get(card.word.trim().toLowerCase());
    // Only in the same part of speech: an imported "calm" (verb) is another sense.
    if (own && (!posOf(card.partOfSpeech) || posOf(card.partOfSpeech) === posOf(own.pos))) return own.definition;
  }
  const s = senseOf(card);
  if (s) return s.definition;
  // Looked up with senses but none in the card's part of speech: the first definition would be another sense.
  if (card.dictionary?.senses?.length && posOf(card.partOfSpeech)) return undefined;
  return card.dictionary?.definition;
}

/** The dictionary's example, only when it uses the word in the card's sense. */
export function dictionaryExampleOf(card: Vocabulary): string | undefined {
  if (card.dictionary?.senses) return senseOf(card)?.example;
  return card.dictionary?.example;
}

/** A definition that doesn't give the word away. */
export function usableDefinition(card: Vocabulary): string | undefined {
  const d = definitionOf(card);
  if (!d || d.length > 220) return undefined;
  const stem = lower(card.word).slice(0, Math.max(4, card.word.length - 2));
  return lower(d).includes(stem) ? undefined : d;
}

/** Sentences and collocations that hold the word, in a stable order (their index is part of the question id). */
function sources(card: Vocabulary): (string | undefined)[] {
  return [card.exampleSentence, dictionaryExampleOf(card), ...(card.collocations ?? [])];
}

const containsWord = (sentence: string, word: string) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(sentence);

/** A full sentence (not a bare collocation) that contains the word as written. */
function sentenceWith(card: Vocabulary, rand: () => number): string | undefined {
  // The learner's own sentence first; the dictionary's only when it is in the card's sense.
  const list = [card.exampleSentence, dictionaryExampleOf(card)].filter((s): s is string => !!s && s.split(/\s+/).length >= 5 && containsWord(s, card.word));
  return list[0] ?? (list.length ? pickOne(list, rand) : undefined);
}

const STOP = new Set(["a", "an", "the", "to", "of", "in", "on", "at", "for", "with", "by", "and", "or", "be", "is", "are", "was", "it", "its", "one's", "someone", "something", "sb", "sth", "your", "my", "his", "her", "their"]);

/** The other content word in a short collocation ("play a significant role" → "role"). */
function partnerOf(collocation: string, word: string): string | undefined {
  const head = lower(word);
  const words = collocation.split(/\s+/).map((w) => lower(w.replace(/[^a-z'-]/gi, "")));
  if (!words.includes(head) || words.length > 5) return undefined;
  const others = words.filter((w) => w && w !== head && !STOP.has(w) && w.length >= 3);
  return others.length === 1 ? others[0] : others.at(-1);
}

interface Ctx {
  card: Vocabulary;
  others: Vocabulary[];
  rand: () => number;
  level: number;
  canSpeak: boolean;
  delayed: boolean;
}

type Gen = (c: Ctx, skill: CardSkill) => TrainingQuestion | null;

function base(c: Ctx, type: QuestionType, skill: CardSkill, activity: CardActivity, kind: TrainingQuestion["kind"], extra = ""): Omit<TrainingQuestion, "answerText"> & { answerText: string } {
  return {
    id: `train-${c.card.id}-${QUESTION_TYPES[type].suffix}${extra}`,
    cardId: c.card.id,
    type,
    skill,
    activity,
    kind,
    partOfSpeech: c.card.partOfSpeech,
    accepted: [c.card.word],
    answerText: c.card.word,
  };
}

/** Two words that could both be the answer: listed synonyms, or synonyms in either card's dictionary facts. */
const tooClose = (a: Vocabulary, b: Vocabulary) =>
  areSynonyms(a.word, b.word, a.dictionary?.synonyms) || (b.dictionary?.synonyms ?? []).some((w) => lower(w) === lower(a.word));

/** Three other words for options, same part of speech where possible, none equal to the card's word or a synonym of it. */
function distractors(c: Ctx, n = 3, filter: (v: Vocabulary) => boolean = () => true): Vocabulary[] {
  const pool = c.others.filter((o) => filter(o) && !tooClose(c.card, o));
  const same = pool.filter((o) => posOf(o.partOfSpeech) && posOf(o.partOfSpeech) === posOf(c.card.partOfSpeech));
  return shuffle(same.length >= n ? same : pool, c.rand).slice(0, n);
}

/** Vocabulary Cloze and Collocation Cloze: type the word into a sentence or collocation. */
const cloze: Gen = (c) => {
  const list = sources(c.card);
  const usable = list.map((x, i) => (x && blankOut(x, [c.card.word]) ? i : -1)).filter((i) => i >= 0);
  if (!usable.length) return null;
  const i = pickOne(usable, c.rand);
  const isCollocation = i >= 2;
  // The example sentence keeps its old id, so answers recorded before stay the same context.
  const q = base(c, isCollocation ? "collocation-cloze" : "vocab-cloze", "application", "sentence_application", "type", i === 0 ? "" : String(i));
  const definition = usableDefinition(c.card);
  // Listed synonyms fit the card's own example (i = 0), not every sentence or collocation.
  const synonyms = i === 0 ? synonymsOf(c.card.word) : [];
  return { ...q, sentence: blankOut(list[i]!, [c.card.word])!, prompt: isCollocation ? definition : undefined, ...(synonyms.length ? { synonyms } : {}) };
};

/** Sentence Completion: pick the word for the gap. */
const sentenceCompletion: Gen = (c) => {
  const s = sentenceWith(c.card, c.rand);
  const d = distractors(c, 3, (o) => !(s && containsWord(s, o.word)));
  if (!s || d.length < 3) return null;
  return {
    ...base(c, "sentence-completion", "recognition", "recognition", "choose"),
    sentence: blankOut(s, [c.card.word])!,
    options: shuffle([c.card, ...d], c.rand).map((v) => ({ key: v.id, label: v.word })),
    answerKey: c.card.id,
  };
};

/** Contextual Meaning: the word in a sentence; choose its definition. */
const contextualMeaning: Gen = (c) => {
  const s = sentenceWith(c.card, c.rand);
  const def = definitionOf(c.card);
  const d = distractors(c, 3, (o) => !!definitionOf(o) && definitionOf(o) !== def);
  if (!s || !def || d.length < 3) return null;
  return {
    ...base(c, "contextual-meaning", "recognition", "recognition", "choose"),
    sentence: s,
    highlight: c.card.word,
    options: shuffle([c.card, ...d], c.rand).map((v) => ({ key: v.id, label: definitionOf(v)! })),
    answerKey: c.card.id,
    answerText: def,
    explain: `In this sentence, “${c.card.word}” means: ${def}`,
  };
};

/** Word from Definition: type the word. */
const definitionRecall: Gen = (c) => {
  const def = usableDefinition(c.card);
  if (!def) return null;
  const synonyms = synonymsOf(c.card.word);
  return { ...base(c, "definition-recall", "recall", c.delayed ? "delayed_review" : "recall", "type"), prompt: def, ...(synonyms.length ? { synonyms } : {}) };
};

/** Meaning Discrimination: choose the word for a definition (kept rare: Kai prefers words in context). */
const definitionMatch: Gen = (c) => {
  const def = usableDefinition(c.card);
  const d = distractors(c);
  if (!def || d.length < 3) return null;
  return {
    ...base(c, "definition-match", "recognition", "recognition", "choose"),
    prompt: def,
    options: shuffle([c.card, ...d], c.rand).map((v) => ({ key: v.id, label: v.word })),
    answerKey: c.card.id,
  };
};

/** Synonym or antonym: choose the related word among unrelated ones. */
function relation(kind: "synonym" | "antonym"): Gen {
  return (c) => {
    const list = (kind === "synonym" ? c.card.dictionary?.synonyms : c.card.dictionary?.antonyms)?.filter(isPlain) ?? [];
    const near = new Set([lower(c.card.word), ...(c.card.dictionary?.synonyms ?? []), ...(c.card.dictionary?.antonyms ?? [])]);
    const answer = list.find((w) => !c.others.some((o) => lower(o.word) === w));
    const d = distractors(c, 3, (o) => !near.has(lower(o.word)) && !(o.dictionary?.synonyms ?? []).includes(lower(c.card.word)) && !(o.dictionary?.antonyms ?? []).includes(lower(c.card.word)));
    if (!answer || d.length < 3) return null;
    return {
      ...base(c, kind, "recognition", "recognition", "choose"),
      word: c.card.word,
      options: shuffle([{ key: "answer", label: answer }, ...d.map((v) => ({ key: v.id, label: v.word }))], c.rand),
      answerKey: "answer",
      answerText: answer,
      explain: `“${c.card.word}” and “${answer}” are ${kind === "synonym" ? "close in meaning" : "opposite in meaning"}.`,
    };
  };
}

/** Odd One Out: the word, two of its synonyms, and one unrelated word. */
const oddOneOut: Gen = (c) => {
  const syn = (c.card.dictionary?.synonyms ?? []).filter(isPlain).slice(0, 2);
  const near = new Set([lower(c.card.word), ...(c.card.dictionary?.synonyms ?? []), ...(c.card.dictionary?.antonyms ?? [])]);
  const odd = distractors(c, 1, (o) => !near.has(lower(o.word)) && !(o.dictionary?.synonyms ?? []).some((s) => near.has(s)))[0];
  if (syn.length < 2 || !odd) return null;
  return {
    ...base(c, "odd-one-out", "recognition", "recognition", "choose"),
    options: shuffle([{ key: "w", label: c.card.word }, ...syn.map((s, i) => ({ key: `s${i}`, label: s })), { key: "odd", label: odd.word }], c.rand),
    answerKey: "odd",
    answerText: odd.word,
    explain: `“${c.card.word}”, “${syn[0]}” and “${syn[1]}” are close in meaning; “${odd.word}” is not.`,
  };
};

/** Collocation: the word's partner in one of its collocations, among partners of other words. */
const collocation: Gen = (c) => {
  const list = (c.card.collocations ?? []).map((x) => ({ x, p: partnerOf(x, c.card.word) })).filter((r) => r.p);
  if (!list.length) return null;
  const { x, p } = pickOne(list, c.rand);
  const others = [...new Set(c.others.flatMap((o) => (o.collocations ?? []).map((y) => partnerOf(y, o.word)).filter((y): y is string => !!y && y !== p)))];
  const own = new Set(list.map((r) => r.p));
  const d = shuffle(others.filter((w) => !own.has(w)), c.rand).slice(0, 3);
  if (d.length < 3) return null;
  return {
    ...base(c, "collocation", "recognition", "recognition", "choose"),
    sentence: x.replace(new RegExp(`\\b${p}\\b`, "i"), "______"),
    highlight: c.card.word,
    options: shuffle([{ key: "answer", label: p! }, ...d.map((w, i) => ({ key: `d${i}`, label: w }))], c.rand),
    answerKey: "answer",
    answerText: x,
  };
};

const POS = ["noun", "verb", "adjective", "adverb"] as const;
const POS_ROLE: Record<(typeof POS)[number], string> = {
  noun: "it names a person, thing, place or idea.",
  verb: "it shows an action or a state.",
  adjective: "it describes a noun.",
  adverb: "it tells how, when, where or how much.",
};

/** Part of Speech: what the word is doing in a sentence (its card's word class). */
const partOfSpeech: Gen = (c) => {
  const pos = posOf(c.card.partOfSpeech);
  const s = sentenceWith(c.card, c.rand);
  if (!pos || !s) return null;
  return {
    ...base(c, "part-of-speech", "recognition", "recognition", "choose"),
    sentence: s,
    highlight: c.card.word,
    options: POS.map((p) => ({ key: p, label: p })),
    answerKey: pos,
    answerText: pos,
    explain: `Here “${c.card.word}” is ${pos === "adjective" || pos === "adverb" ? "an" : "a"} ${pos}: ${POS_ROLE[pos]}`,
  };
};

/** Prefix & Suffix: what a word's ending makes it, or what the ending means. */
const affix: Gen = (c) => {
  const a = suffixOf(c.card.word, c.card.partOfSpeech);
  if (!a) return null;
  const q = base(c, "affix", "recognition", "recognition", "choose");
  if (c.rand() < 0.5)
    return { ...q, word: c.card.word, prompt: `The ending “-${a.suffix}” makes this word a…`, options: POS.map((p) => ({ key: p, label: p })), answerKey: a.makes, answerText: `-${a.suffix} → ${a.makes}`, explain: `“-${a.suffix}” makes ${a.makes === "adjective" || a.makes === "adverb" ? "an" : "a"} ${a.makes}. It means “${a.meaning}”.` };
  const meanings = [...new Set(SUFFIXES.map((s) => s.meaning))].filter((m) => m !== a.meaning);
  return {
    ...q,
    word: c.card.word,
    prompt: `What does the ending “-${a.suffix}” mean?`,
    options: shuffle([{ key: "answer", label: a.meaning }, ...shuffle(meanings, c.rand).slice(0, 3).map((m, i) => ({ key: `d${i}`, label: m }))], c.rand),
    answerKey: "answer",
    answerText: `-${a.suffix}: ${a.meaning}`,
    explain: `“-${a.suffix}” means “${a.meaning}”, and makes ${a.makes === "adjective" || a.makes === "adverb" ? "an" : "a"} ${a.makes}.`,
  };
};

/** Missing Letters: every other letter shown, cued by the definition or the sentence. */
const missingLetters: Gen = (c) => {
  if (c.card.word.length < 5 || !/^[a-z][a-z' -]*$/i.test(c.card.word)) return null;
  const def = usableDefinition(c.card);
  const s = sentenceWith(c.card, c.rand);
  if (!def && !s) return null;
  return {
    ...base(c, "missing-letters", "recall", "spelling", "type"),
    pattern: spellingPattern(c.card.word),
    prompt: def,
    sentence: def ? undefined : blankOut(s!, [c.card.word])!,
  };
};

/** Spelling from Audio: hear the word, type it. */
const spellingAudio: Gen = (c) => {
  if (!c.canSpeak) return null;
  return { ...base(c, "spelling-audio", "listening", "listening", "type"), speak: c.card.word };
};

/** Listening Cloze: hear the whole sentence, type the missing word. */
const listeningCloze: Gen = (c) => {
  const s = sentenceWith(c.card, c.rand);
  if (!c.canSpeak || !s) return null;
  return { ...base(c, "listening-cloze", "listening", "listening", "type"), speak: s, sentence: blankOut(s, [c.card.word])! };
};

/** Spelling Correction: a misspelling to fix. Letters are given, so it practises but doesn't promote. */
const spellingCorrection: Gen = (c) => {
  if (!isPlain(c.card.word) || c.card.word.length < 4) return null;
  const wrong = misspellings(c.card.word);
  if (!wrong.length) return null;
  const shown = pickOne(wrong, c.rand);
  return { ...base(c, "spelling-correction", "recognition", "spelling", "type"), word: shown, prompt: usableDefinition(c.card), explain: spellingDiff(shown, c.card.word) };
};

/** Verb Forms: past simple or past participle. */
const verbFormsQ: Gen = (c) => {
  if (posOf(c.card.partOfSpeech) !== "verb") return null;
  const f = verbForms(c.card.word);
  if (!f) return null;
  const participle = c.rand() < 0.5;
  const accepted = participle ? f.participle : f.past;
  return {
    ...base(c, "verb-forms", "recall", c.delayed ? "delayed_review" : "recall", "type", participle ? "p" : ""),
    prompt: `Type the ${participle ? "past participle" : "past simple"} of “${c.card.word}”.`,
    accepted,
    answerText: accepted[0],
    explain: verbRule(c.card.word),
  };
};

/** Error Correction: the word in the sentence is put in a wrong form; type the right one. */
const errorCorrection: Gen = (c) => {
  const s = sentenceWith(c.card, c.rand);
  const pos = posOf(c.card.partOfSpeech);
  if (!s || !isPlain(c.card.word)) return null;
  let wrong: string | null = null;
  if (pos === "adjective") wrong = adverbOf(c.card.word);
  else if (pos === "verb") wrong = c.rand() < 0.5 ? ingForm(c.card.word) : (verbForms(c.card.word)?.past[0] ?? null);
  if (!wrong || lower(wrong) === lower(c.card.word)) return null;
  return {
    ...base(c, "error-correction", "recall", c.delayed ? "delayed_review" : "recall", "type"),
    sentence: s.replace(new RegExp(`\\b${c.card.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"), wrong),
    highlight: wrong,
    explain: `The sentence needs the ${pos} “${c.card.word}”, not “${wrong}”.`,
  };
};

/** Where a misspelling goes wrong, in plain words: "Not “recieve” but “receive”: ei, not ie." */
export function spellingDiff(wrong: string, right: string): string {
  let i = 0;
  while (i < wrong.length && i < right.length && wrong[i].toLowerCase() === right[i].toLowerCase()) i++;
  let j = 0;
  while (j < wrong.length - i && j < right.length - i && wrong.at(-1 - j)!.toLowerCase() === right.at(-1 - j)!.toLowerCase()) j++;
  const bad = wrong.slice(i, wrong.length - j);
  const good = right.slice(i, right.length - j);
  const what = !good ? `no “${bad}” there` : !bad ? `“${good}” is needed there` : `“${good}”, not “${bad}”`;
  return `Not “${wrong}” but “${right}”: ${what}.`;
}

/** The cue for a spelling question: the definition, or the sentence with a gap. */
function spellingCue(c: Ctx): { prompt?: string; sentence?: string } | null {
  const def = usableDefinition(c.card);
  if (def) return { prompt: def };
  const s = sentenceWith(c.card, c.rand);
  return s ? { sentence: blankOut(s, [c.card.word])! } : null;
}

/** Definition: the word shown on its own; choose its meaning. */
const definitionChoice: Gen = (c) => {
  const def = definitionOf(c.card);
  const d = distractors(c, 3, (o) => !!definitionOf(o) && definitionOf(o) !== def);
  if (!def || d.length < 3) return null;
  return {
    ...base(c, "definition-choice", "recognition", "recognition", "choose"),
    word: c.card.word,
    options: shuffle([c.card, ...d], c.rand).map((v) => ({ key: v.id, label: definitionOf(v)! })),
    answerKey: c.card.id,
    answerText: def,
  };
};

/** Spelling: the right spelling among three likely mistakes. */
const spellingChoice: Gen = (c) => {
  if (!isPlain(c.card.word) || c.card.word.length < 5) return null;
  const wrong = shuffle(misspellings(c.card.word), c.rand).slice(0, 3);
  const cue = spellingCue(c);
  if (wrong.length < 3 || !cue) return null;
  return {
    ...base(c, "spelling-choice", "recognition", "spelling", "choose"),
    ...cue,
    options: shuffle([{ key: "answer", label: c.card.word }, ...wrong.map((w, i) => ({ key: `d${i}`, label: w }))], c.rand),
    answerKey: "answer",
  };
};

/** Letter Order: the word's letters shuffled; type the word. Letters are given, so it practises but doesn't promote. */
const letterOrder: Gen = (c) => {
  const w = c.card.word;
  if (!/^[a-z]{4,12}$/i.test(w)) return null;
  const cue = spellingCue(c);
  if (!cue) return null;
  let mixed = w;
  for (let k = 0; k < 6 && lower(mixed) === lower(w); k++) mixed = shuffle([...w], c.rand).join("");
  if (lower(mixed) === lower(w)) mixed = [...w].reverse().join("");
  if (lower(mixed) === lower(w)) return null;
  return { ...base(c, "letter-order", "recognition", "spelling", "type"), ...cue, word: [...lower(mixed)].join(" ") };
};

/** Phrasal Verb: the particle missing from a phrasal verb, in its sentence or with its definition. */
const phrasalParticle: Gen = (c) => {
  const parts = phrasalParts(c.card.word);
  if (!parts) return null;
  const [verb, particle] = parts;
  const s = sentenceWith(c.card, c.rand);
  const def = usableDefinition(c.card) ?? definitionOf(c.card);
  if (!s && !def) return null;
  const sentence = s ? s.replace(new RegExp(`\\b(${verb})\\s+${particle}\\b`, "i"), "$1 ______") : undefined;
  const d = shuffle(PARTICLES.filter((p) => p !== particle), c.rand).slice(0, 3);
  return {
    ...base(c, "phrasal-particle", "recognition", "recognition", "choose"),
    sentence: sentence && sentence !== s ? sentence : undefined,
    prompt: sentence && sentence !== s ? undefined : `${verb} ______ : ${def}`,
    options: shuffle([particle, ...d], c.rand).map((p) => ({ key: p, label: p })),
    answerKey: particle,
    answerText: c.card.word,
    explain: def ? `${c.card.word}: ${def}` : undefined,
  };
};

/** Words that look or sound alike first: the same first letter, then a close length. */
function lookAlikes(c: Ctx): Vocabulary[] {
  const w = lower(c.card.word);
  const score = (o: Vocabulary) => (lower(o.word)[0] === w[0] ? 0 : 10) + Math.abs(o.word.length - w.length);
  return shuffle(c.others, c.rand)
    .sort((a, b) => score(a) - score(b))
    .slice(0, 3);
}

/** Listen & Choose: hear the word, choose it among look-alikes. */
const audioWord: Gen = (c) => {
  const d = lookAlikes(c);
  if (!c.canSpeak || d.length < 3) return null;
  return {
    ...base(c, "audio-word", "listening", "listening", "choose"),
    speak: c.card.word,
    options: shuffle([c.card, ...d], c.rand).map((v) => ({ key: v.id, label: v.word })),
    answerKey: c.card.id,
  };
};

/** Listen for Meaning: hear the word, choose its definition. */
const audioDefinition: Gen = (c) => {
  const def = definitionOf(c.card);
  const d = distractors(c, 3, (o) => !!definitionOf(o) && definitionOf(o) !== def);
  if (!c.canSpeak || !def || d.length < 3) return null;
  return {
    ...base(c, "audio-definition", "listening", "listening", "choose"),
    speak: c.card.word,
    options: shuffle([c.card, ...d], c.rand).map((v) => ({ key: v.id, label: definitionOf(v)! })),
    answerKey: c.card.id,
    answerText: `${c.card.word}: ${def}`,
  };
};

/** Comparative & Superlative: type the form. */
const comparativeQ: Gen = (c) => {
  if (posOf(c.card.partOfSpeech) !== "adjective") return null;
  const f = comparativeOf(c.card.word);
  if (!f) return null;
  const sup = c.rand() < 0.5;
  const form = sup ? f.superlative : f.comparative;
  return {
    ...base(c, "comparative", "recall", c.delayed ? "delayed_review" : "recall", "type", sup ? "s" : ""),
    prompt: `Type the ${sup ? "superlative" : "comparative"} of “${c.card.word}”.`,
    accepted: [form],
    answerText: form,
    explain: `${c.card.word} – ${f.comparative} – ${f.superlative}. ${f.rule}`,
  };
};

/** Word Formation: the adverb made from an adjective. */
const wordFormation: Gen = (c) => {
  if (posOf(c.card.partOfSpeech) !== "adjective") return null;
  const adv = adverbOf(c.card.word);
  if (!adv) return null;
  return {
    ...base(c, "word-formation", "recall", c.delayed ? "delayed_review" : "recall", "type"),
    prompt: `Type the adverb made from “${c.card.word}”.`,
    accepted: [adv],
    answerText: adv,
    explain: `${c.card.word} → ${adv}. ${adverbRule(c.card.word)}`,
  };
};

const GEN: Record<Exclude<QuestionType, "collocation-cloze" | "passage-cloze">, Gen> = {
  "vocab-cloze": cloze,
  "sentence-completion": sentenceCompletion,
  "contextual-meaning": contextualMeaning,
  "definition-recall": definitionRecall,
  "definition-match": definitionMatch,
  synonym: relation("synonym"),
  antonym: relation("antonym"),
  "odd-one-out": oddOneOut,
  collocation,
  "part-of-speech": partOfSpeech,
  affix,
  "missing-letters": missingLetters,
  "spelling-audio": spellingAudio,
  "listening-cloze": listeningCloze,
  "spelling-correction": spellingCorrection,
  "verb-forms": verbFormsQ,
  "error-correction": errorCorrection,
  "definition-choice": definitionChoice,
  "spelling-choice": spellingChoice,
  "letter-order": letterOrder,
  "phrasal-particle": phrasalParticle,
  "audio-word": audioWord,
  "audio-definition": audioDefinition,
  comparative: comparativeQ,
  "word-formation": wordFormation,
};
type GenType = keyof typeof GEN;

/** Types for each stage, in the order tried when the random pick can't be made. */
const STAGES: Record<"check" | "listen" | "recall" | "apply" | "placement", GenType[]> = {
  // First meeting: words in context first; definition matching only when nothing else can be made.
  check: [
    "contextual-meaning",
    "sentence-completion",
    "phrasal-particle",
    "synonym",
    "antonym",
    "collocation",
    "odd-one-out",
    "part-of-speech",
    "affix",
    "definition-choice",
    "spelling-choice",
    "letter-order",
  ],
  listen: ["listening-cloze", "spelling-audio", "audio-word", "audio-definition"],
  recall: ["vocab-cloze", "definition-recall", "error-correction", "verb-forms", "comparative", "word-formation", "missing-letters"],
  apply: ["vocab-cloze"],
  placement: ["vocab-cloze", "definition-recall", "error-correction"],
};
/** Tried in order when a stage has nothing to offer. */
const FALLBACK: GenType[] = ["vocab-cloze", "definition-recall", "definition-match", "spelling-audio", "letter-order", "spelling-correction"];

/** The question type a recorded question id belongs to (to avoid asking the same way twice in a row). */
export function typeOfQuestionId(id: string | undefined, cardId: string): QuestionType | undefined {
  const prefix = `train-${cardId}-`;
  if (!id?.startsWith(prefix)) return undefined;
  const suffix = id.slice(prefix.length);
  if (suffix === "" || /^a\d*$/.test(suffix) || /^\d+$/.test(suffix)) return "vocab-cloze";
  if (suffix === "vfp") return "verb-forms";
  if (suffix === "css") return "comparative";
  return (Object.keys(QUESTION_TYPES) as QuestionType[]).find((t) => QUESTION_TYPES[t].suffix === suffix);
}

/**
 * Choose the question that moves this card forward. Stages come from mastery (nextSkillFor):
 * Check on the first meeting (option types, in context), Recall at Levels 1–4 (typed: cloze, definition,
 * error correction, verb forms, missing letters), Apply at Levels 4–5 (a cloze in a new sentence or
 * collocation). A card already met whose listening is weak gets a listening question when the device can speak.
 */
export function trainingQuestion(
  card: Vocabulary,
  mastery: CardMastery | undefined,
  pool: Vocabulary[],
  opts: { canSpeak?: boolean; delayed?: boolean; rand?: () => number; avoid?: QuestionType; used?: QuestionType[] } = {},
): TrainingQuestion {
  const rand = opts.rand ?? Math.random;
  const skill = mastery ? nextSkillFor(mastery) : "recognition";
  const ctx: Ctx = {
    card,
    others: pool.filter((p) => p.id !== card.id && lower(p.word) !== lower(card.word)),
    rand,
    level: mastery?.level ?? 1,
    canSpeak: !!opts.canSpeak,
    delayed: !!opts.delayed,
  };
  const stage = mastery?.needsPlacement
    ? "placement"
    : skill === "application"
      ? "apply"
      : skill === "recall"
        ? "recall"
        : opts.canSpeak && mastery && mastery.attempts > 0 && mastery.scores.listening < 50
          ? "listen"
          : "check";
  let types = STAGES[stage];
  // Missing letters is a Level 1–2 scaffold.
  if (ctx.level > 2) types = types.filter((t) => t !== "missing-letters");
  const tryTypes = (list: GenType[]) => {
    const made = list.map((t) => GEN[t](ctx, skill)).filter((q): q is TrainingQuestion => !!q);
    // Not the way this card was asked last time, and not a way already used in this round, when others exist.
    const notLast = made.filter((q) => q.type !== opts.avoid);
    const unused = notLast.filter((q) => !opts.used?.includes(q.type));
    const from = unused.length ? unused : notLast.length ? notLast : made;
    return from.length ? pickOne(from, rand) : null;
  };
  return (
    tryTypes(types) ??
    tryTypes(FALLBACK) ?? {
      // A card with nothing English to go on and no voice: the word itself, to retype from memory after a look.
      ...base(ctx, "spelling-correction", "recognition", "spelling", "type"),
      instruction: "Look at the word, then type it.",
      word: card.word,
    }
  );
}

/**
 * Passage Cloze: three or four of the round's cards, one sentence each, joined into a passage with a word
 * box. Each gap is recorded as an answer about its own card. Null when fewer than three sentences fit.
 */
export function passageQuestion(cards: Vocabulary[], rand: () => number = Math.random): TrainingQuestion | null {
  const blanks = shuffle(cards, rand)
    .map((c) => {
      const s = [c.exampleSentence, dictionaryExampleOf(c)].find((x) => !!x && x.split(/\s+/).length >= 5 && blankOut(x, [c.word]));
      return s ? { cardId: c.id, sentence: blankOut(s, [c.word])!, answer: c.word } : null;
    })
    .filter((b): b is NonNullable<typeof b> => !!b)
    // One word per gap: two cards with the same word would make the box ambiguous.
    .filter((b, i, list) => list.findIndex((x) => lower(x.answer) === lower(b.answer)) === i)
    // Nor two synonyms: either word would fit either gap.
    .filter((b, i, list) => !list.slice(0, i).some((x) => areSynonyms(x.answer, b.answer)))
    .slice(0, 4);
  if (blanks.length < 3) return null;
  return {
    id: `train-passage-${blanks.map((b) => b.cardId).join("-")}`,
    cardId: blanks[0].cardId,
    type: "passage-cloze",
    skill: "recognition",
    activity: "recognition",
    kind: "passage",
    accepted: [],
    answerText: "",
    blanks,
    bank: shuffle(blanks.map((b) => b.answer), rand),
  };
}

/**
 * A short round: weakest cards first (spec §12.3: due and shaky before new),
 * so a five-minute session always works on what is closest to slipping.
 */
export function pickTrainingCards(cards: Vocabulary[], mastery: Map<string, CardMastery>, size: number, dueIds: Set<string> = new Set()): Vocabulary[] {
  const key = (c: Vocabulary) => {
    const m = mastery.get(c.id);
    // Re-tests first (an imported card waits for one), then due and missed cards, then the lowest levels.
    return (m?.needsPlacement ? -20 : 0) + (dueIds.has(c.id) || m?.shaky ? -10 : 0) + (m?.level ?? 0);
  };
  return [...cards].sort((a, b) => key(a) - key(b)).slice(0, size);
}

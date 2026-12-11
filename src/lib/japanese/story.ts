/**
 * Picture stories: short Japanese tales read scene by scene, each scene closed by one particle strike,
 * and a recall round at the end. Data lives in src/data/stories; this file parses the line format.
 */

export interface StoryQuiz {
  /** Index of the line in the scene. */
  line: number;
  /** The particle blanked out (its first occurrence in the line). */
  particle: string;
  options: string[];
  /** Grammar point card the answer counts for (without the jg: prefix), or null when the workshop has none yet. */
  point: string | null;
  whyEn: string;
}

export interface StoryScene {
  art: string;
  titleEn: string;
  /** [Japanese line, English meaning, speaker key]. One or two lines per scene, each scene its own picture. */
  lines: [string, string, string][];
  /** Some scenes end with an ink creature: fill a particle gap in one of the scene's lines. */
  quiz?: StoryQuiz;
  /** Where a speaker stands in this picture (percent from the left), when not at their usual place. */
  at?: Record<string, number>;
}

export interface StorySpeaker {
  /** Shown over the speech bubble (Japanese); the narrator has none. */
  name?: string;
  nameEn: string;
  /** Kokoro voice the line is recorded in (scripts/ja_audio.py). */
  voice: string;
  /** Speaking pace for the recording; two characters can share a voice at different paces. */
  speed?: number;
  /** Usual place in the pictures (percent from the left); the speech bubble's tail points there. */
  at?: number;
}

export interface StoryRecall {
  qJa: string;
  qEn: string;
  options: string[];
  answer: number;
}

export interface Story {
  id: string;
  title: string;
  titleKana: string;
  titleEn: string;
  summaryEn: string;
  speakers: Record<string, StorySpeaker>;
  scenes: StoryScene[];
  /** Scenes (indexes, in story order) shown shuffled at the end to be put back in order. */
  orderScenes: number[];
  recall: StoryRecall[];
  /** English meaning per word as written in the story (conjugated forms included). */
  glossary: Record<string, string>;
}

export interface StoryToken {
  /** As written. */
  text: string;
  /** Reading in kana, when it differs from the text. */
  kana?: string;
  particle: boolean;
  /** Punctuation that follows the word (、。」 etc.). */
  after: string;
  /** Punctuation before the word (「). */
  before: string;
}

const LEAD = /^[「『（]+/;
const TRAIL = /[、。」』）？！…]+$/;

/** Splits a story line into words. "笠|かさ _を 作りました|つくりました。" */
export function parseLine(line: string): StoryToken[] {
  return line
    .split(/\s+/)
    .filter(Boolean)
    .map((raw) => {
      const before = raw.match(LEAD)?.[0] ?? "";
      let rest = raw.slice(before.length);
      const after = rest.match(TRAIL)?.[0] ?? "";
      rest = rest.slice(0, rest.length - after.length);
      const particle = rest.startsWith("_");
      if (particle) rest = rest.slice(1);
      const [text, kana] = rest.split("|");
      return { text, kana: kana && kana !== text ? kana : undefined, particle, after, before };
    });
}

/** The line as written: 「町で笠を売ります。」 */
export const lineText = (tokens: StoryToken[]) => tokens.map((t) => t.before + t.text + t.after).join("");

const SPOKEN: Record<string, string> = { は: "わ", へ: "え", を: "お" };

/** All kana, particles spelled as spoken, for the speech engine (no kanji misreadings). */
export const lineSpoken = (tokens: StoryToken[]) => tokens.map((t) => t.before + (t.particle ? (SPOKEN[t.text] ?? t.text) : (t.kana ?? t.text)) + t.after).join("");

/** Index of the token blanked by a quiz: the first time its particle appears in the line. */
export const blankIndex = (tokens: StoryToken[], particle: string) => tokens.findIndex((t) => t.particle && t.text === particle);

/** Every line of the story, in reading order (scenes, then recall questions and answers). */
export function storyLines(s: Story): string[] {
  return [...s.scenes.flatMap((sc) => sc.lines.map(([ja]) => ja)), ...s.recall.flatMap((r) => [r.qJa, ...r.options])];
}

/** Words that need a gloss: everything that is not a particle. */
export const glossWords = (s: Story) => [...new Set(storyLines(s).flatMap((l) => parseLine(l).filter((t) => !t.particle).map((t) => t.text)))];

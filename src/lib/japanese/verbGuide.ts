import { conjugate, specFromKey, type VerbDef } from "./verbs";

/**
 * The Verb Building Blocks guide: the teaching material of the Japanese workshop's exploration stage.
 * Every Japanese form shown is built by the conjugation engine (verbs.ts), never typed by hand, so the
 * tables cannot drift from what the forge and the tests accept.
 */

export const GUIDE_VERBS: VerbDef[] = [
  { id: "aruku", dict: "歩く", kana: "あるく", cls: "godan", meaning: "走路", meaningEn: "walk" },
  { id: "nomu", dict: "飲む", kana: "のむ", cls: "godan", meaning: "喝", meaningEn: "drink" },
  { id: "oyogu", dict: "泳ぐ", kana: "およぐ", cls: "godan", meaning: "游泳", meaningEn: "swim" },
  { id: "hashiru", dict: "走る", kana: "はしる", cls: "godan", meaning: "跑", meaningEn: "run" },
  { id: "taberu", dict: "食べる", kana: "たべる", cls: "ichidan", meaning: "吃", meaningEn: "eat" },
  { id: "miru", dict: "見る", kana: "みる", cls: "ichidan", meaning: "看", meaningEn: "see, watch" },
  { id: "kiru-wear", dict: "着る", kana: "きる", cls: "ichidan", meaning: "穿（衣服）", meaningEn: "wear" },
  { id: "kiru-cut", dict: "切る", kana: "きる", cls: "godan", meaning: "切", meaningEn: "cut" },
  { id: "deru", dict: "出る", kana: "でる", cls: "ichidan", meaning: "出去", meaningEn: "go out" },
  { id: "hairu", dict: "入る", kana: "はいる", cls: "godan", meaning: "進去", meaningEn: "go in, enter" },
  { id: "suru", dict: "する", kana: "する", cls: "suru", meaning: "做", meaningEn: "do" },
  { id: "kuru", dict: "来る", kana: "くる", cls: "kuru", meaning: "來", meaningEn: "come" },
];

export const guideVerb = (id: string) => GUIDE_VERBS.find((v) => v.id === id)!;

/** A form of a guide verb, written and read: e.g. form("nomu", "polite-nonpast-positive") → 飲みます / のみます. */
export function form(id: string, key: string): { text: string; kana: string; stem: string; ending: string } {
  const c = conjugate(guideVerb(id), specFromKey(key));
  return { text: c.surface, kana: c.kana, stem: c.stem, ending: c.ending };
}

/** The five-vowel rows a godan verb's last kana slides along (あ い う え お). */
const ROWS: Record<string, string> = {
  う: "わいうえお",
  く: "かきくけこ",
  ぐ: "がぎぐげご",
  す: "さしすせそ",
  つ: "たちつてと",
  ぬ: "なにぬねの",
  ぶ: "ばびぶべぼ",
  む: "まみむめも",
  る: "らりるれろ",
};
export const VOWELS = ["a", "i", "u", "e", "o"] as const;
export type Vowel = (typeof VOWELS)[number];

/** A godan verb with its last kana slid to a vowel row: slide(歩く, "a") → 歩か / あるか. */
export function slide(id: string, vowel: Vowel): { text: string; kana: string } {
  const v = guideVerb(id);
  const last = v.dict.slice(-1);
  const row = ROWS[last];
  if (v.cls !== "godan" || !row) throw new Error(`${v.dict} is not a godan verb`);
  const k = row[VOWELS.indexOf(vowel)];
  return { text: v.dict.slice(0, -1) + k, kana: v.kana.slice(0, -1) + k };
}

/** The kana a dictionary form can end in: all on the う row. */
export const U_ENDINGS = ["う", "く", "ぐ", "す", "つ", "ぬ", "ぶ", "む", "る"];

/* --------------------------------- checks -------------------------------- */

/** A Japanese piece with its reading (for furigana). */
export interface JaText {
  text: string;
  kana?: string;
}

/** A check question. Inside a question everything is English or Japanese (quiz rule). */
export interface GuideCheck {
  id: string;
  prompt: string;
  /** Japanese shown with the prompt. */
  cue?: JaText;
  options: JaText[];
  answer: number;
  /** One English line shown after answering. */
  why: string;
}

const t = (id: string, key: string): JaText => {
  const f = form(id, key);
  return { text: f.text, kana: f.kana };
};
const raw = (text: string, kana?: string): JaText => ({ text, kana });

export const GUIDE_SECTIONS = ["u-row", "stem", "families", "irregular", "detective", "sentence", "challenge"] as const;
export type GuideSection = (typeof GUIDE_SECTIONS)[number];

export const GUIDE_CHECKS: Record<GuideSection, GuideCheck[]> = {
  "u-row": [
    {
      id: "u1",
      prompt: "Which word is a verb in its dictionary form?",
      options: [raw("本", "ほん"), raw("飲む", "のむ"), raw("学校", "がっこう"), raw("先生", "せんせい")],
      answer: 1,
      why: "飲む ends in む, a sound on the う row: verbs in dictionary form always do.",
    },
  ],
  stem: [
    {
      id: "s1",
      prompt: "Which one says, politely, that you ate (past)?",
      cue: raw("食べる", "たべる"),
      options: [t("taberu", "polite-nonpast-positive"), t("taberu", "polite-past-positive"), t("taberu", "plain-nonpast-negative")],
      answer: 1,
      why: "Stem 食べ + ending ました: polite and past.",
    },
  ],
  families: [
    {
      id: "f1",
      prompt: "Build it: 飲む + ます",
      options: [raw("飲むます", "のむます"), t("nomu", "polite-nonpast-positive"), raw("飲まます", "のまます")],
      answer: 1,
      why: "A godan verb slides to the い row before ます: む → み, 飲みます.",
    },
    {
      id: "f2",
      prompt: "Build it: 食べる + ない",
      options: [t("taberu", "plain-nonpast-negative"), raw("食べらない", "たべらない"), raw("食べるない", "たべるない")],
      answer: 0,
      why: "An ichidan verb drops る and adds the ending: 食べ + ない.",
    },
  ],
  irregular: [
    {
      id: "i1",
      prompt: "する, polite form:",
      options: [raw("すります"), t("suru", "polite-nonpast-positive"), raw("すます")],
      answer: 1,
      why: "する is irregular: します, しない.",
    },
    {
      id: "i2",
      prompt: "Build it: 来る + ない",
      options: [raw("来らない", "くらない"), raw("来ない", "きない"), t("kuru", "plain-nonpast-negative")],
      answer: 2,
      why: "来る is irregular: 来ない is read こない; 来ます is read きます.",
    },
  ],
  detective: [
    {
      id: "d1",
      prompt: "入口 is read いりぐち (with り). 入る (はいる), polite form:",
      options: [raw("入ます", "はいます"), t("hairu", "polite-nonpast-positive"), raw("入れます", "はいれます")],
      answer: 1,
      why: "The り in いりぐち hints that 入る is godan: る → り, 入ります.",
    },
  ],
  // The sentence section's check is the ordering task on the page itself.
  sentence: [],
  challenge: [
    {
      id: "c1",
      prompt: "泳ぐ (swim), polite form:",
      options: [raw("泳ぐます", "およぐます"), raw("泳ます", "およます"), t("oyogu", "polite-nonpast-positive")],
      answer: 2,
      why: "Godan: ぐ slides to ぎ before ます, 泳ぎます.",
    },
    {
      id: "c2",
      prompt: "食べる, polite and negative (won't eat):",
      options: [t("taberu", "polite-nonpast-negative"), raw("食べないます", "たべないます"), raw("食べりません", "たべりません")],
      answer: 0,
      why: "Ichidan: drop る, add ません, 食べません (tabemasen).",
    },
    {
      id: "c3",
      prompt: "入口 is read いりぐち. Which family is 入る (はいる)?",
      options: [raw("一段 (ichidan)"), raw("五段 (godan)"), raw("不規則 (irregular)")],
      answer: 1,
      why: "The り sound points to the godan い row: 入ります.",
    },
  ],
};

/* -------------------------------- sentence -------------------------------- */

/** The sentence-castle example: topic first, verb last, the middle pieces in either order. */
export const CASTLE = {
  topic: raw("太郎は", "たろうは"),
  middle: [raw("先生に", "せんせいに"), raw("のりこの本を", "のりこのほんを")],
  verb: raw("あげました"),
};

/** Whether chunks (by text) make a correct sentence: topic first, verb last, both middle pieces between. */
export function castleIsRight(order: string[]): boolean {
  if (order.length !== 4) return false;
  const mid = new Set(order.slice(1, 3));
  return order[0] === CASTLE.topic.text && order[3] === CASTLE.verb.text && CASTLE.middle.every((m) => mid.has(m.text));
}

/* -------------------------------- progress -------------------------------- */

const KEY = "pl-verb-guide";

/** Sections passed, kept on this device. */
export function loadGuideProgress(): Set<GuideSection> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return new Set((Array.isArray(saved) ? saved : []).filter((s): s is GuideSection => (GUIDE_SECTIONS as readonly string[]).includes(s)));
  } catch {
    return new Set();
  }
}

export function saveGuideProgress(done: Set<GuideSection>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...done]));
  } catch {
    /* private mode: progress lasts for this visit */
  }
}

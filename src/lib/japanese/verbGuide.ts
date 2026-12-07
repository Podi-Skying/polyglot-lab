import { conjugate, specFromKey, type VerbDef } from "./verbs";
import { localProgressChanged } from "@/lib/storage/localProgress";

/**
 * The Verb Building Blocks course: the teaching material of the Japanese workshop's exploration stage,
 * written so a primary-school child can follow it. Every Japanese verb form shown is built by the
 * conjugation engine (verbs.ts) or by the small helpers below, never typed by hand, so the tables cannot
 * drift from what the forge and the tests accept.
 */

const V = (id: string, dict: string, kana: string, cls: VerbDef["cls"], meaning: string, meaningEn: string): VerbDef => ({ id, dict, kana, cls, meaning, meaningEn });

export const GUIDE_VERBS: VerbDef[] = [
  // ichidan (group II)
  V("taberu", "食べる", "たべる", "ichidan", "吃", "eat"),
  V("miru", "見る", "みる", "ichidan", "看", "see, watch"),
  V("neru", "寝る", "ねる", "ichidan", "睡覺", "sleep"),
  V("okiru", "起きる", "おきる", "ichidan", "起床", "get up"),
  V("kiru-wear", "着る", "きる", "ichidan", "穿（衣服）", "wear"),
  V("deru", "出る", "でる", "ichidan", "出去", "go out"),
  // godan (group I)
  V("nomu", "飲む", "のむ", "godan", "喝", "drink"),
  V("kaku", "書く", "かく", "godan", "寫", "write"),
  V("kau", "買う", "かう", "godan", "買", "buy"),
  V("hanasu", "話す", "はなす", "godan", "說話", "speak"),
  V("iku", "行く", "いく", "godan", "去", "go"),
  V("aruku", "歩く", "あるく", "godan", "走路", "walk"),
  V("oyogu", "泳ぐ", "およぐ", "godan", "游泳", "swim"),
  V("kaeru", "帰る", "かえる", "godan", "回家", "go home"),
  V("matsu", "待つ", "まつ", "godan", "等", "wait"),
  V("asobu", "遊ぶ", "あそぶ", "godan", "玩", "play"),
  V("yomu", "読む", "よむ", "godan", "讀、看（書）", "read"),
  V("kiku", "聞く", "きく", "godan", "聽", "listen"),
  V("isogu", "急ぐ", "いそぐ", "godan", "趕快", "hurry"),
  V("kasu", "貸す", "かす", "godan", "借給別人", "lend"),
  V("hashiru", "走る", "はしる", "godan", "跑", "run"),
  V("kiru-cut", "切る", "きる", "godan", "切", "cut"),
  V("hairu", "入る", "はいる", "godan", "進去", "go in"),
  // irregular (group III)
  V("suru", "する", "する", "suru", "做", "do"),
  V("kuru", "来る", "くる", "kuru", "來", "come"),
  V("benkyou", "勉強する", "べんきょうする", "suru", "讀書、學習", "study"),
];

export const guideVerb = (id: string) => {
  const v = GUIDE_VERBS.find((x) => x.id === id);
  if (!v) throw new Error(`Unknown guide verb ${id}`);
  return v;
};

/** Japanese with its reading (for furigana). */
export interface JaText {
  text: string;
  kana?: string;
}

/** A form of a guide verb, written and read: e.g. form("nomu", "polite-nonpast-positive") → 飲みます / のみます. */
export function form(id: string, key: string): { text: string; kana: string; stem: string; ending: string } {
  const c = conjugate(guideVerb(id), specFromKey(key));
  return { text: c.surface, kana: c.kana, stem: c.stem, ending: c.ending };
}

/** The five basic forms the course starts with, in the order it teaches them. */
export const FIVE_FORMS = [
  { key: "polite-nonpast-positive", name: "ます形" },
  { key: "plain-nonpast-positive", name: "辭書形" },
  { key: "te", name: "て形" },
  { key: "plain-past-positive", name: "た形" },
  { key: "plain-nonpast-negative", name: "ない形" },
] as const;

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

/** A godan verb with its last kana slid to a vowel row: slide(歩く, "a") → 歩か / あるか. (う uses わ on the あ row.) */
export function slide(id: string, vowel: Vowel): JaText & { kana: string } {
  const v = guideVerb(id);
  const row = ROWS[v.dict.slice(-1)];
  if (v.cls !== "godan" || !row) throw new Error(`${v.dict} is not a godan verb`);
  const k = vowel === "o" && v.dict.endsWith("う") ? "お" : row[VOWELS.indexOf(vowel)];
  return { text: v.dict.slice(0, -1) + k, kana: v.kana.slice(0, -1) + k };
}

/** The kana a dictionary form can end in: all on the う row. */
export const U_ENDINGS = ["う", "く", "ぐ", "す", "つ", "ぬ", "ぶ", "む", "る"];

/** The forms beyond the engine: want to, let's, can, and the て-form patterns. */
export type ExtraForm = "tai" | "taiPolite" | "volitional" | "mashou" | "potential" | "potentialPolite" | "teKudasai" | "teIru" | "teImasu" | "teImashita";

/** A form built from the engine's forms: extra("nomu", "tai") → 飲みたい / のみたい. */
export function extra(id: string, kind: ExtraForm): JaText & { kana: string } {
  const v = guideVerb(id);
  const masu = form(id, "polite-nonpast-positive");
  const stem = { text: masu.text.slice(0, -2), kana: masu.kana.slice(0, -2) }; // 飲み / のみ
  const te = form(id, "te");
  const join = (a: { text: string; kana: string }, end: string) => ({ text: a.text + end, kana: a.kana + end });
  const pre = { text: v.dict.slice(0, -2), kana: v.kana.slice(0, -2) }; // 勉強 / べんきょう for する verbs
  switch (kind) {
    case "tai":
      return join(stem, "たい");
    case "taiPolite":
      return join(stem, "たいです");
    case "mashou":
      return join(stem, "ましょう");
    case "teKudasai":
      return join(te, "ください");
    case "teIru":
      return join(te, "いる");
    case "teImasu":
      return join(te, "います");
    case "teImashita":
      return join(te, "いました");
    case "volitional": {
      if (v.cls === "suru") return join(pre, "しよう");
      if (v.cls === "kuru") return { text: "来よう", kana: "こよう" };
      if (v.cls === "ichidan") return join({ text: v.dict.slice(0, -1), kana: v.kana.slice(0, -1) }, "よう");
      return join(slide(id, "o"), "う");
    }
    case "potential":
    case "potentialPolite": {
      const end = kind === "potential" ? "る" : "ます";
      if (v.cls === "suru") return join(pre, kind === "potential" ? "できる" : "できます");
      if (v.cls === "kuru") return kind === "potential" ? { text: "来られる", kana: "こられる" } : { text: "来られます", kana: "こられます" };
      if (v.cls === "ichidan") return join({ text: v.dict.slice(0, -1), kana: v.kana.slice(0, -1) }, kind === "potential" ? "られる" : "られます");
      return join(slide(id, "e"), end);
    }
  }
}

/** The godan て/た groups, by the dictionary form's last kana. */
export const TE_GROUPS = [
  { ends: ["う", "つ", "る"], te: "って", ta: "った", verbs: ["kau", "matsu", "kaeru"] },
  { ends: ["む", "ぶ", "ぬ"], te: "んで", ta: "んだ", verbs: ["nomu", "asobu", "yomu"] },
  { ends: ["く"], te: "いて", ta: "いた", verbs: ["kaku", "kiku", "aruku"] },
  { ends: ["ぐ"], te: "いで", ta: "いだ", verbs: ["oyogu", "isogu"] },
  { ends: ["す"], te: "して", ta: "した", verbs: ["hanasu", "kasu"] },
] as const;

/* ------------------------------ example lines ------------------------------ */

/** A Japanese line in pieces, so each kanji run gets its own furigana. */
export type JaLine = JaText[];

/**
 * Write a line compactly: pieces separated by spaces, a kanji piece followed by |reading.
 * line("今日|きょう 、コーヒーを 飲みます|のみます").
 */
export function line(src: string): JaLine {
  return src.split(" ").map((p) => {
    const [text, kana] = p.split("|");
    return kana ? { text, kana } : { text };
  });
}
export const lineText = (l: JaLine) => l.map((p) => p.text).join("");
export const lineKana = (l: JaLine) => l.map((p) => p.kana ?? p.text).join("");

/** An example sentence with its meaning in both interface languages. */
export interface Example {
  ja: JaLine;
  zh: string;
  en: string;
}
const ex = (src: string, zh: string, en: string): Example => ({ ja: line(src), zh, en });

/** Example sentences, by where the course uses them. */
export const EXAMPLES = {
  five: [
    ex("ごはんを 食べます|たべます 。", "我要吃飯。（有禮貌）", "I eat rice. (polite)"),
    ex("ごはんを 食べる|たべる 。", "我要吃飯。（跟朋友說）", "I eat rice. (casual)"),
    ex("食べて|たべて ください。", "請吃。", "Please eat."),
    ex("ごはんを 食べた|たべた 。", "我吃飯了。", "I ate rice."),
    ex("肉|にく を 食べない|たべない 。", "我不吃肉。", "I don't eat meat."),
  ],
  tomorrow: ex("明日|あした 、 映画|えいが を 見る|みる 。", "明天要看電影。", "Tomorrow I'll watch a film."),
  coffee: [
    ex("今日|きょう 、コーヒーを 飲みます|のみます 。", "今天要喝咖啡。", "Today I'll drink coffee."),
    ex("昨日|きのう 、コーヒーを 飲みました|のみました 。", "昨天喝了咖啡。", "Yesterday I drank coffee."),
    ex("今日|きょう 、コーヒーを 飲みません|のみません 。", "今天不喝咖啡。", "Today I won't drink coffee."),
    ex("昨日|きのう 、コーヒーを 飲みませんでした|のみませんでした 。", "昨天沒有喝咖啡。", "Yesterday I didn't drink coffee."),
  ],
  more: [
    ex("お 寿司|すし を 食べたい|たべたい 。", "我想吃壽司。", "I want to eat sushi."),
    ex("日本|にほん へ 行きたい|いきたい です。", "我想去日本。", "I want to go to Japan."),
    ex("一緒|いっしょ に 食べましょう|たべましょう か。", "我們一起吃，好嗎？", "Shall we eat together?"),
    ex("日本語|にほんご が 話せます|はなせます 。", "我會說日文。", "I can speak Japanese."),
  ],
  te: [
    ex("ちょっと 待って|まって ください。", "請等一下。", "Please wait a moment."),
    ex("日本語|にほんご を 勉強|べんきょう しています。", "我正在學日文。", "I'm studying Japanese."),
    ex("朝|あさ ごはんを 食べて|たべて 、 学校|がっこう へ 行きます|いきます 。", "吃完早餐，然後去學校。", "I eat breakfast, then go to school."),
    ex("起きて|おきて 、 顔|かお を 洗って|あらって 、ごはんを 食べます|たべます 。", "起床、洗臉，然後吃飯。", "I get up, wash my face, then eat."),
    ex("昨日|きのう の 午後|ごご 二時|にじ に 勉強|べんきょう していました。", "昨天下午兩點，我那時正在讀書。", "At 2 pm yesterday I was studying."),
  ],
};

/* --------------------------------- checks -------------------------------- */

/** A check question. Inside a question everything is English or Japanese (quiz rule). */
export interface GuideCheck {
  id: string;
  prompt: string;
  /** Japanese shown with the prompt. */
  cue?: JaLine;
  /** Each option is a line (most are one piece). */
  options: JaLine[];
  answer: number;
  /** One English line shown after answering. */
  why: string;
}

const t = (id: string, key: string): JaLine => {
  const f = form(id, key);
  return [{ text: f.text, kana: f.kana }];
};
const x = (id: string, kind: ExtraForm): JaLine => [extra(id, kind)];
const raw = (text: string, kana?: string): JaLine => [{ text, kana }];

export const GUIDE_SECTIONS = ["what", "five", "families", "group2", "group1", "teta", "group3", "detective", "polite", "more", "teUse", "sentence", "challenge"] as const;
export type GuideSection = (typeof GUIDE_SECTIONS)[number];

export const GUIDE_CHECKS: Record<GuideSection, GuideCheck[]> = {
  what: [
    {
      id: "w1",
      prompt: "Which word is a verb (an action word)?",
      options: [raw("本", "ほん"), raw("飲む", "のむ"), raw("学校", "がっこう"), raw("先生", "せんせい")],
      answer: 1,
      why: "飲む (drink) is an action, and it ends in む, a sound on the う row.",
    },
  ],
  five: [
    {
      id: "v1",
      prompt: "Which one means \"I ate\"?",
      cue: raw("食べる", "たべる"),
      options: [t("taberu", "plain-nonpast-negative"), t("taberu", "plain-past-positive"), t("taberu", "te")],
      answer: 1,
      why: "The た-form tells you it already happened: 食べた = ate.",
    },
    {
      id: "v2",
      prompt: "Which one means \"I don't eat\"?",
      cue: raw("食べる", "たべる"),
      options: [t("taberu", "polite-nonpast-positive"), t("taberu", "te"), t("taberu", "plain-nonpast-negative")],
      answer: 2,
      why: "The ない-form says no: 食べない = don't eat.",
    },
  ],
  families: [
    {
      id: "fa1",
      prompt: "帰る (go home) ends in る. Which family is it?",
      options: [raw("グループ I (u-verb)"), raw("グループ II (ru-verb)"), raw("グループ III (irregular)")],
      answer: 0,
      why: "帰る looks like a ru-verb but is group I: 帰ります, 帰らない.",
    },
  ],
  group2: [
    {
      id: "g2a",
      prompt: "Build it: 見る + ます",
      options: [raw("見るます", "みるます"), t("miru", "polite-nonpast-positive"), raw("見ります", "みります")],
      answer: 1,
      why: "Group II: take away る, then add ます. 見 + ます = 見ます.",
    },
    {
      id: "g2b",
      prompt: "寝る (sleep), the ない-form:",
      options: [t("neru", "plain-nonpast-negative"), raw("寝らない", "ねらない"), raw("寝るない", "ねるない")],
      answer: 0,
      why: "Take away る, add ない: 寝ない.",
    },
  ],
  group1: [
    {
      id: "g1a",
      prompt: "Build it: 書く + ます",
      options: [raw("書くます", "かくます"), raw("書かます", "かかます"), t("kaku", "polite-nonpast-positive")],
      answer: 2,
      why: "Before ます, slide to the い row: く → き, 書きます.",
    },
    {
      id: "g1b",
      prompt: "Build it: 買う + ない",
      options: [raw("買あない", "かあない"), t("kau", "plain-nonpast-negative"), raw("買いない", "かいない")],
      answer: 1,
      why: "う turns into わ before ない: 買わない.",
    },
  ],
  teta: [
    {
      id: "tt1",
      prompt: "飲む, the て-form:",
      options: [raw("飲みて", "のみて"), t("nomu", "te"), raw("飲って", "のって")],
      answer: 1,
      why: "む, ぶ, ぬ become んで: 飲んで.",
    },
    {
      id: "tt2",
      prompt: "書く, the た-form:",
      options: [t("kaku", "plain-past-positive"), raw("書った", "かった"), raw("書んだ", "かんだ")],
      answer: 0,
      why: "く becomes いた: 書いた.",
    },
    {
      id: "tt3",
      prompt: "行く, the て-form:",
      options: [raw("行いて", "いいて"), t("iku", "te"), raw("行んで", "いんで")],
      answer: 1,
      why: "行く is the special one: 行って, 行った.",
    },
    {
      id: "tt4",
      prompt: "話す, the て-form:",
      options: [raw("話って", "はなって"), raw("話いて", "はないて"), t("hanasu", "te")],
      answer: 2,
      why: "す becomes して: 話して.",
    },
  ],
  group3: [
    {
      id: "i1",
      prompt: "する, polite form:",
      options: [raw("すります"), t("suru", "polite-nonpast-positive"), raw("すます")],
      answer: 1,
      why: "する is a rule-breaker: します, しない, して.",
    },
    {
      id: "i2",
      prompt: "Build it: 来る + ない",
      options: [raw("来らない", "くらない"), raw("来ない", "きない"), t("kuru", "plain-nonpast-negative")],
      answer: 2,
      why: "来る changes its sound: 来ない is read こない; 来ます is read きます.",
    },
  ],
  detective: [
    {
      id: "d1",
      prompt: "入口 is read いりぐち (with り). 入る (はいる), polite form:",
      options: [raw("入ます", "はいます"), t("hairu", "polite-nonpast-positive"), raw("入れます", "はいれます")],
      answer: 1,
      why: "The り in いりぐち hints that 入る is group I: る → り, 入ります.",
    },
  ],
  polite: [
    {
      id: "p1",
      prompt: "Polite way to say \"I didn't drink\":",
      cue: raw("飲む", "のむ"),
      options: [t("nomu", "plain-past-negative"), t("nomu", "polite-past-negative"), t("nomu", "polite-nonpast-negative")],
      answer: 1,
      why: "Polite + didn't = ませんでした: 飲みませんでした. 飲まなかった is the casual way.",
    },
    {
      id: "p2",
      prompt: "You are talking to a shop assistant. Which sounds right?",
      options: [line("コーヒーを 飲む|のむ 。"), line("コーヒーを 飲みます|のみます 。")],
      answer: 1,
      why: "With people you don't know, use the polite ます form.",
    },
  ],
  more: [
    {
      id: "m1",
      prompt: "\"I want to eat\":",
      options: [x("taberu", "tai"), x("taberu", "volitional"), x("taberu", "potential")],
      answer: 0,
      why: "Want to = stem + たい: 食べたい.",
    },
    {
      id: "m2",
      prompt: "\"Let's drink!\" (polite):",
      options: [x("nomu", "taiPolite"), x("nomu", "mashou"), x("nomu", "potentialPolite")],
      answer: 1,
      why: "Let's = stem + ましょう: 飲みましょう.",
    },
    {
      id: "m3",
      prompt: "\"I can speak\":",
      options: [x("hanasu", "potential"), x("hanasu", "volitional"), x("hanasu", "tai")],
      answer: 0,
      why: "Can = slide to the え row + る: 話せる.",
    },
  ],
  teUse: [
    {
      id: "tu1",
      prompt: "What does 食べてください mean?",
      cue: x("taberu", "teKudasai"),
      options: [raw("Please eat."), raw("I want to eat."), raw("I ate.")],
      answer: 0,
      why: "て-form + ください = please do it.",
    },
    {
      id: "tu2",
      prompt: "\"I'm drinking (right now)\":",
      options: [x("nomu", "teImasu"), t("nomu", "polite-past-positive"), x("nomu", "teKudasai")],
      answer: 0,
      why: "て-form + います = doing it now: 飲んでいます.",
    },
  ],
  // The sentence section's check is the ordering task on the page itself.
  sentence: [],
  challenge: [
    {
      id: "c1",
      prompt: "食べる, the ます-form:",
      options: [t("taberu", "polite-nonpast-positive"), raw("食べみます", "たべみます"), raw("食べるます", "たべるます")],
      answer: 0,
      why: "Group II: take away る, add ます.",
    },
    {
      id: "c2",
      prompt: "飲む, the ない-form:",
      options: [raw("飲むない", "のむない"), t("nomu", "plain-nonpast-negative"), raw("飲みない", "のみない")],
      answer: 1,
      why: "Group I: slide to the あ row before ない, む → ま.",
    },
    {
      id: "c3",
      prompt: "書く, the て-form:",
      options: [t("kaku", "te"), raw("書きて", "かきて"), raw("書って", "かって")],
      answer: 0,
      why: "く becomes いて: 書いて.",
    },
    {
      id: "c4",
      prompt: "What does this mean?",
      cue: line("昨日|きのう 、 映画|えいが を 見ました|みました 。"),
      options: [raw("I'll watch a film tomorrow."), raw("I didn't watch a film yesterday."), raw("I watched a film yesterday.")],
      answer: 2,
      why: "昨日 = yesterday, 見ました = watched (polite past).",
    },
    {
      id: "c5",
      prompt: "What does this mean?",
      cue: line("日本語|にほんご が 話せます|はなせます 。"),
      options: [raw("I'm speaking Japanese now."), raw("I can speak Japanese."), raw("I don't speak Japanese.")],
      answer: 1,
      why: "話せます is the can-form of 話す.",
    },
    {
      id: "c6",
      prompt: "待つ, the て-form:",
      options: [raw("待ちて", "まちて"), t("matsu", "te"), raw("待んで", "まんで")],
      answer: 1,
      why: "う, つ, る become って: 待って.",
    },
    {
      id: "c7",
      prompt: "What does this mean?",
      cue: x("taberu", "teKudasai"),
      options: [raw("Please eat."), raw("I want to eat."), raw("I ate.")],
      answer: 0,
      why: "て-form + ください = please.",
    },
    {
      id: "c8",
      prompt: "来る, the ない-form:",
      options: [t("kuru", "plain-nonpast-negative"), raw("来らない", "こらない"), raw("来くない", "こくない")],
      answer: 0,
      why: "来ない, read こない.",
    },
  ],
};

/* -------------------------------- sentence -------------------------------- */

/** The sentence-castle example: topic first, verb last, the middle pieces in either order. */
export const CASTLE: { topic: JaText; middle: JaText[]; verb: JaText } = {
  topic: { text: "太郎は", kana: "たろうは" },
  middle: [
    { text: "先生に", kana: "せんせいに" },
    { text: "のりこの本を", kana: "のりこのほんを" },
  ],
  verb: { text: "あげました" },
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
    localProgressChanged();
  } catch {
    /* private mode: progress lasts for this visit */
  }
}

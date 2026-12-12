import type { VerbDef, FormSpec } from "@/lib/japanese/verbs";

/**
 * 言葉の工房 / The Word Workshop: the Japanese grammar region.
 * All words, sentences and situations here were written for Polyglot Lab.
 * Rules and decisions: docs/JAPANESE_GRAMMAR.md.
 */

/* ---------------------------------- words ---------------------------------- */

export type NounKind = "person" | "self" | "timeRel" | "timeAbs" | "place" | "food" | "drink" | "reading" | "letter" | "film" | "language" | "vehicle" | "wear" | "statue" | "weather" | "animal" | "thing" | "hole";

export interface NounDef {
  id: string;
  surface: string;
  kana: string;
  meaning: string;
  meaningEn: string;
  kind: NounKind;
  /** Relative time words fix the tense: 昨日 → past, 明日 → non-past. */
  tense?: "past" | "nonpast";
}

export const NOUNS: NounDef[] = [
  { id: "watashi", surface: "私", kana: "わたし", meaning: "我", meaningEn: "I", kind: "self" },
  { id: "tomodachi", surface: "友達", kana: "ともだち", meaning: "朋友", meaningEn: "friend", kind: "person" },
  { id: "haha", surface: "母", kana: "はは", meaning: "（我）媽媽", meaningEn: "(my) mother", kind: "person" },
  { id: "sensei", surface: "先生", kana: "せんせい", meaning: "老師", meaningEn: "teacher", kind: "person" },
  { id: "kinou", surface: "昨日", kana: "きのう", meaning: "昨天", meaningEn: "yesterday", kind: "timeRel", tense: "past" },
  { id: "kyou", surface: "今日", kana: "きょう", meaning: "今天", meaningEn: "today", kind: "timeRel" },
  { id: "ashita", surface: "明日", kana: "あした", meaning: "明天", meaningEn: "tomorrow", kind: "timeRel", tense: "nonpast" },
  { id: "maiasa", surface: "毎朝", kana: "まいあさ", meaning: "每天早上", meaningEn: "every morning", kind: "timeRel" },
  { id: "shichiji", surface: "七時", kana: "しちじ", meaning: "七點", meaningEn: "seven o'clock", kind: "timeAbs" },
  { id: "nichiyoubi", surface: "日曜日", kana: "にちようび", meaning: "星期日", meaningEn: "Sunday", kind: "timeAbs" },
  { id: "gakkou", surface: "学校", kana: "がっこう", meaning: "學校", meaningEn: "school", kind: "place" },
  { id: "toshokan", surface: "図書館", kana: "としょかん", meaning: "圖書館", meaningEn: "library", kind: "place" },
  { id: "eki", surface: "駅", kana: "えき", meaning: "車站", meaningEn: "station", kind: "place" },
  { id: "ie", surface: "家", kana: "いえ", meaning: "家", meaningEn: "home", kind: "place" },
  { id: "kouen", surface: "公園", kana: "こうえん", meaning: "公園", meaningEn: "park", kind: "place" },
  { id: "sushi", surface: "寿司", kana: "すし", meaning: "壽司", meaningEn: "sushi", kind: "food" },
  { id: "pan", surface: "パン", kana: "パン", meaning: "麵包", meaningEn: "bread", kind: "food" },
  { id: "mizu", surface: "水", kana: "みず", meaning: "水", meaningEn: "water", kind: "drink" },
  { id: "koohii", surface: "コーヒー", kana: "コーヒー", meaning: "咖啡", meaningEn: "coffee", kind: "drink" },
  { id: "hon", surface: "本", kana: "ほん", meaning: "書", meaningEn: "book", kind: "reading" },
  { id: "tegami", surface: "手紙", kana: "てがみ", meaning: "信", meaningEn: "letter", kind: "letter" },
  { id: "eiga", surface: "映画", kana: "えいが", meaning: "電影", meaningEn: "film", kind: "film" },
  { id: "nihongo", surface: "日本語", kana: "にほんご", meaning: "日文", meaningEn: "Japanese", kind: "language" },
  { id: "densha", surface: "電車", kana: "でんしゃ", meaning: "電車", meaningEn: "train", kind: "vehicle" },
  { id: "basu", surface: "バス", kana: "バス", meaning: "公車", meaningEn: "bus", kind: "vehicle" },
  // From the picture story かさじぞう (src/data/stories).
  { id: "ojiisan", surface: "おじいさん", kana: "おじいさん", meaning: "老爺爺", meaningEn: "old man", kind: "person" },
  { id: "obaasan", surface: "おばあさん", kana: "おばあさん", meaning: "老奶奶", meaningEn: "old woman", kind: "person" },
  { id: "kasa", surface: "笠", kana: "かさ", meaning: "斗笠", meaningEn: "straw hat", kind: "wear" },
  { id: "jizou", surface: "お地蔵さま", kana: "おじぞうさま", meaning: "地藏菩薩石像", meaningEn: "Jizo statue", kind: "statue" },
  { id: "yuki", surface: "雪", kana: "ゆき", meaning: "雪", meaningEn: "snow", kind: "weather" },
  { id: "machi", surface: "町", kana: "まち", meaning: "城鎮", meaningEn: "town", kind: "place" },
  { id: "mura", surface: "村", kana: "むら", meaning: "村子", meaningEn: "village", kind: "place" },
  { id: "mochi", surface: "お餅", kana: "おもち", meaning: "年糕", meaningEn: "rice cake", kind: "food" },
  // From the picture story おむすびころりん.
  { id: "omusubi", surface: "おむすび", kana: "おむすび", meaning: "飯糰", meaningEn: "rice ball", kind: "food" },
  { id: "yama", surface: "山", kana: "やま", meaning: "山", meaningEn: "mountain", kind: "place" },
  { id: "ana", surface: "穴", kana: "あな", meaning: "洞、洞穴", meaningEn: "hole", kind: "hole" },
  { id: "nezumi", surface: "ねずみ", kana: "ねずみ", meaning: "老鼠", meaningEn: "mouse", kind: "animal" },
  { id: "neko", surface: "猫", kana: "ねこ", meaning: "貓", meaningEn: "cat", kind: "animal" },
  { id: "hako", surface: "箱", kana: "はこ", meaning: "箱子、盒子", meaningEn: "box", kind: "thing" },
];

/** What a verb accepts around it. Anything not listed is flagged with a reason. */
export interface VerbFrame {
  /** Noun kinds that can be the direct object (を). */
  object?: NounKind[];
  /** A verb of motion: destination with に/へ. */
  motion?: boolean;
  /** Can happen at a place (で). */
  place?: boolean;
  /** Can be done with someone (と). */
  with?: boolean;
  /** Noun kinds that can be the means (で). */
  means?: NounKind[];
}

export interface JaVerb extends VerbDef {
  frame: VerbFrame;
}

export const VERBS: JaVerb[] = [
  { id: "taberu", dict: "食べる", kana: "たべる", cls: "ichidan", meaning: "吃", meaningEn: "eat", frame: { object: ["food"], place: true, with: true } },
  { id: "miru", dict: "見る", kana: "みる", cls: "ichidan", meaning: "看", meaningEn: "watch", frame: { object: ["film", "animal"], place: true, with: true } },
  { id: "okiru", dict: "起きる", kana: "おきる", cls: "ichidan", meaning: "起床", meaningEn: "get up", frame: {} },
  { id: "nomu", dict: "飲む", kana: "のむ", cls: "godan", meaning: "喝", meaningEn: "drink", frame: { object: ["drink"], place: true, with: true } },
  { id: "yomu", dict: "読む", kana: "よむ", cls: "godan", meaning: "讀", meaningEn: "read", frame: { object: ["reading", "letter"], place: true, means: ["vehicle"] } },
  { id: "kaku", dict: "書く", kana: "かく", cls: "godan", meaning: "寫", meaningEn: "write", frame: { object: ["letter"], place: true, means: ["language"] } },
  { id: "hanasu", dict: "話す", kana: "はなす", cls: "godan", meaning: "說", meaningEn: "speak", frame: { object: ["language"], place: true, with: true, means: ["language"] } },
  { id: "matsu", dict: "待つ", kana: "まつ", cls: "godan", meaning: "等", meaningEn: "wait for", frame: { object: ["person"], place: true } },
  { id: "kau", dict: "買う", kana: "かう", cls: "godan", meaning: "買", meaningEn: "buy", frame: { object: ["food", "drink", "reading", "wear"], place: true, with: true } },
  { id: "iku", dict: "行く", kana: "いく", cls: "godan", meaning: "去", meaningEn: "go", frame: { motion: true, with: true, means: ["vehicle"] } },
  { id: "kaeru", dict: "帰る", kana: "かえる", cls: "godan", meaning: "回去", meaningEn: "go home", frame: { motion: true, with: true, means: ["vehicle"] } },
  { id: "kuru", dict: "来る", kana: "くる", cls: "kuru", meaning: "來", meaningEn: "come", frame: { motion: true, with: true, means: ["vehicle"] } },
  { id: "uru", dict: "売る", kana: "うる", cls: "godan", meaning: "賣", meaningEn: "sell", frame: { object: ["food", "drink", "reading", "wear"], place: true, with: true } },
  { id: "tsukuru", dict: "作る", kana: "つくる", cls: "godan", meaning: "做", meaningEn: "make", frame: { object: ["food", "wear"], place: true, with: true } },
  { id: "kiru", dict: "切る", kana: "きる", cls: "godan", meaning: "切、剪", meaningEn: "cut", frame: { object: ["food"], place: true, with: true } },
  { id: "otosu", dict: "落とす", kana: "おとす", cls: "godan", meaning: "弄掉、掉落", meaningEn: "drop", frame: { object: ["food", "thing", "wear", "reading", "letter"], place: true } },
  { id: "nigeru", dict: "逃げる", kana: "にげる", cls: "ichidan", meaning: "逃跑", meaningEn: "run away", frame: { motion: true, with: true } },
  { id: "morau", dict: "もらう", kana: "もらう", cls: "godan", meaning: "收到、得到", meaningEn: "receive", frame: { object: ["food", "thing", "wear", "reading", "letter"], place: true } },
  { id: "benkyou", dict: "勉強する", kana: "べんきょうする", cls: "suru", meaning: "學習", meaningEn: "study", frame: { object: ["language"], place: true, with: true } },
];

export const nounById = (id: string) => NOUNS.find((n) => n.id === id);
export const verbById = (id: string) => VERBS.find((v) => v.id === id);

/* ------------------------------ grammar points ------------------------------ */

/**
 * Each grammar point is a card with its own Lv.1–7 mastery, replayed from the
 * answers on record like a word card. Ids are prefixed so they never collide
 * with vocabulary ids in the shared attempts table.
 */
export interface GrammarPoint {
  id: string;
  chapter: string;
  label: string;
  title: string;
  titleEn: string;
  /** One-line rule, shown in the lesson and after a mistake. */
  rule: string;
  ruleEn: string;
  example: string;
  exampleMeaning: string;
  exampleMeaningEn: string;
  /** Reading of a one-sentence example, particles spelled as spoken; used to record its audio. */
  exampleKana?: string;
}

export const GRAMMAR_PREFIX = "jg:";
export const isGrammarCardId = (id: string) => id.startsWith(GRAMMAR_PREFIX);

const P = (p: Omit<GrammarPoint, "id"> & { id: string }): GrammarPoint => ({ ...p, id: GRAMMAR_PREFIX + p.id });

export const GRAMMAR_POINTS: GrammarPoint[] = [
  // Chapter 1: the sentence ends with the verb
  P({ id: "wa-topic", chapter: "engine", label: "は", title: "は 標示主題", titleEn: "は marks the topic", rule: "は 帶出「這句話在說誰／什麼」。說自己時 私は 常可省略。", ruleEn: "は brings up what the sentence is about. 私は is often left out.", example: "私はコーヒーを飲みます。", exampleMeaning: "我喝咖啡。", exampleMeaningEn: "I drink coffee." , exampleKana: "わたしわコーヒーおのみます。" }),
  P({ id: "wo-object", chapter: "engine", label: "を", title: "を 標示受詞", titleEn: "を marks the object", rule: "動作直接作用的對象用 を：寿司を食べる、本を読む。", ruleEn: "The thing an action is done to takes を.", example: "寿司を食べます。", exampleMeaning: "吃壽司。", exampleMeaningEn: "I eat sushi." , exampleKana: "すしおたべます。" }),
  P({ id: "register", chapter: "engine", label: "敬語", title: "依對象選禮貌體", titleEn: "Politeness by listener", rule: "對店員、老師用禮貌體（〜ます）；對朋友、家人用普通體。", ruleEn: "Polite (〜ます) to staff and teachers, plain to friends and family.", example: "（店員に）食べます／（友達に）食べる", exampleMeaning: "同一個意思，對象不同，形式不同。", exampleMeaningEn: "(to a waiter) I'll eat. / (to a friend) I'll eat. Same meaning, different form." }),
  // Chapter 2: particles
  P({ id: "ni-dest", chapter: "particles", label: "に/へ", title: "に／へ 標示目的地", titleEn: "に / へ mark the destination", rule: "移動動詞（行く・来る・帰る）的目的地用 に 或 へ。", ruleEn: "Verbs of motion take their destination with に or へ.", example: "学校に行きます。", exampleMeaning: "去學校。", exampleMeaningEn: "I go to school." , exampleKana: "がっこうにいきます。" }),
  P({ id: "de-place", chapter: "particles", label: "で", title: "で 標示動作的場所", titleEn: "で marks where an action happens", rule: "動作在哪裡進行用 で：図書館で読む。移動的目的地不能用 で。", ruleEn: "Where an action happens takes で. A destination never does.", example: "図書館で本を読みます。", exampleMeaning: "在圖書館看書。", exampleMeaningEn: "I read a book at the library." , exampleKana: "としょかんでほんおよみます。" }),
  P({ id: "to-with", chapter: "particles", label: "と", title: "と 標示一起的人", titleEn: "と marks who you do it with", rule: "和誰一起做用 と：友達と行く。", ruleEn: "Who you do something with takes と.", example: "友達と公園に行きます。", exampleMeaning: "和朋友去公園。", exampleMeaningEn: "I go to the park with a friend." , exampleKana: "ともだちとこうえんにいきます。" }),
  P({ id: "ni-time", chapter: "particles", label: "時に", title: "時刻、星期加 に", titleEn: "Clock times and days take に", rule: "具體的時間點加 に：七時に、日曜日に。", ruleEn: "A specific point in time takes に.", example: "七時に起きます。", exampleMeaning: "七點起床。", exampleMeaningEn: "I get up at seven." , exampleKana: "しちじにおきます。" }),
  P({ id: "time-bare", chapter: "particles", label: "∅", title: "相對時間不加 に", titleEn: "Relative time takes no に", rule: "昨日・今日・明日・毎朝 這類相對時間詞不加 に。", ruleEn: "Relative time words such as 昨日 or 明日 take no に.", example: "昨日、寿司を食べました。", exampleMeaning: "昨天吃了壽司。", exampleMeaningEn: "Yesterday I ate sushi." , exampleKana: "きのう、すしおたべました。" }),
  P({ id: "de-means", chapter: "particles", label: "で", title: "で 標示手段", titleEn: "で marks the means", rule: "用什麼方法、交通工具、語言用 で：電車で行く、日本語で話す。", ruleEn: "The means (vehicle, language, tool) takes で.", example: "電車で帰ります。", exampleMeaning: "搭電車回去。", exampleMeaningEn: "I go home by train." , exampleKana: "でんしゃでかえります。" }),
  // Chapter 3: Verb Forge
  P({ id: "v-class", chapter: "forge", label: "分類", title: "分辨動詞類別", titleEn: "Tell the verb class", rule: "一段動詞以 -iる／-eる 結尾（食べる、見る），但 帰る 這類是五段；する、来る 不規則。", ruleEn: "Ichidan verbs end in -iru/-eru (食べる), but some like 帰る are godan; する and 来る are irregular.", example: "食べる→食べない／帰る→帰らない", exampleMeaning: "看起來一樣，變化不同。", exampleMeaningEn: "They look alike, but they change differently." }),
  P({ id: "f-polite-nonpast-positive", chapter: "forge", label: "ます", title: "ます形", titleEn: "〜ます", rule: "五段：字尾換成 い 段＋ます（飲む→飲みます）；一段：去る＋ます。", ruleEn: "Godan: last kana to the i-row + ます; ichidan: drop る + ます.", example: "飲みます・食べます", exampleMeaning: "喝・吃（禮貌）", exampleMeaningEn: "drink / eat (polite)" }),
  P({ id: "f-polite-nonpast-negative", chapter: "forge", label: "ません", title: "ません形", titleEn: "〜ません", rule: "和 ます 同一個詞幹，接 ません。", ruleEn: "Same stem as ます, then ません.", example: "飲みません", exampleMeaning: "不喝（禮貌）", exampleMeaningEn: "don't drink (polite)" }),
  P({ id: "f-polite-past-positive", chapter: "forge", label: "ました", title: "ました形", titleEn: "〜ました", rule: "和 ます 同一個詞幹，接 ました。", ruleEn: "Same stem as ます, then ました.", example: "飲みました", exampleMeaning: "喝了（禮貌）", exampleMeaningEn: "drank (polite)" }),
  P({ id: "f-polite-past-negative", chapter: "forge", label: "でした", title: "ませんでした形", titleEn: "〜ませんでした", rule: "和 ます 同一個詞幹，接 ませんでした。", ruleEn: "Same stem as ます, then ませんでした.", example: "飲みませんでした", exampleMeaning: "沒喝（禮貌）", exampleMeaningEn: "didn't drink (polite)" }),
  P({ id: "f-plain-nonpast-negative", chapter: "forge", label: "ない", title: "ない形", titleEn: "〜ない", rule: "五段：字尾換成 あ 段＋ない（う→わ）；一段：去る＋ない；来る→こない。", ruleEn: "Godan: last kana to the a-row + ない (う→わ); ichidan: drop る; 来る→こない.", example: "飲まない・買わない", exampleMeaning: "不喝・不買", exampleMeaningEn: "don't drink / don't buy" }),
  P({ id: "f-plain-past-positive", chapter: "forge", label: "た", title: "た形（音便）", titleEn: "〜た (sound change)", rule: "五段音便：う・つ・る→った、む・ぶ・ぬ→んだ、く→いた、ぐ→いだ、す→した；行く→行った。", ruleEn: "Godan sound change: う/つ/る→った, む/ぶ/ぬ→んだ, く→いた, ぐ→いだ, す→した; 行く→行った.", example: "飲んだ・書いた・行った", exampleMeaning: "喝了・寫了・去了", exampleMeaningEn: "drank / wrote / went" }),
  P({ id: "f-plain-past-negative", chapter: "forge", label: "なかった", title: "なかった形", titleEn: "〜なかった", rule: "ない形的 ない 換成 なかった。", ruleEn: "Take the ない form and change ない to なかった.", example: "飲まなかった", exampleMeaning: "沒喝", exampleMeaningEn: "didn't drink" }),
  P({ id: "f-te", chapter: "forge", label: "て", title: "て形", titleEn: "〜て", rule: "和 た形 同樣的音便，た→て、だ→で。", ruleEn: "Same sound change as た, with て/で.", example: "飲んで・書いて・行って", exampleMeaning: "喝・寫・去（連接）", exampleMeaningEn: "drink / write / go (linking form)" }),
  // Chapter 4: situations
  P({ id: "tense", chapter: "talk", label: "時態", title: "時間詞與時態一致", titleEn: "Time word and tense agree", rule: "昨日 配過去式；明日 配非過去式。非過去式可以表示習慣或未來。", ruleEn: "昨日 goes with the past; 明日 with the non-past, which also covers habits and the future.", example: "昨日食べました／明日食べます", exampleMeaning: "昨天吃了／明天要吃", exampleMeaningEn: "I ate yesterday / I'll eat tomorrow" }),
  P({ id: "polarity", chapter: "talk", label: "肯否", title: "肯定與否定", titleEn: "Positive or negative", rule: "「沒有、不」要用否定形：〜ません、〜ない。", ruleEn: "\"Not\" needs a negative form: 〜ません / 〜ない.", example: "行きません", exampleMeaning: "不去", exampleMeaningEn: "I won't go." }),
];

export const grammarPoint = (id: string) => GRAMMAR_POINTS.find((g) => g.id === id || g.id === GRAMMAR_PREFIX + id);
export const gid = (short: string) => GRAMMAR_PREFIX + short;
export const formPointId = (formKey: string) => gid(`f-${formKey}`);

/* ---------------------------------- chapters --------------------------------- */

export interface ChapterDef {
  id: "engine" | "particles" | "forge" | "talk";
  name: string;
  nameEn: string;
  lore: string;
  loreEn: string;
}

/**
 * The review's six levels, kept in order. 名詞擴充鏈 (の) and 自由造句 are planned,
 * not built; they are listed in docs/JAPANESE_GRAMMAR.md, not on screen.
 */
export const CHAPTERS: ChapterDef[] = [
  { id: "engine", name: "句尾引擎", nameEn: "The Sentence Engine", lore: "日文的動詞放在句尾，先學會用 は 和 を 組出一句話。", loreEn: "Japanese puts the verb last. Build your first sentences with は and を." },
  { id: "particles", name: "助詞裝配", nameEn: "Particle Fitting", lore: "同一個 学校，接 に 是去、接 で 是在那裡做事。", loreEn: "学校に means going there; 学校で means doing something there." },
  { id: "forge", name: "動詞鍛造", nameEn: "The Verb Forge", lore: "先認出動詞類別，再選對詞幹和字尾。", loreEn: "Tell the verb class, then pick the right stem and ending." },
  { id: "talk", name: "情境對話", nameEn: "Conversations", lore: "看對象和時間，把助詞和動詞變化一起用上。", loreEn: "Read who you are talking to and when, and use it all together." },
];

/* ---------------------------------- missions --------------------------------- */

export type Listener = "clerk" | "teacher" | "friend" | "family";
export const POLITE_LISTENERS: Listener[] = ["clerk", "teacher"];

export type Role = "topic" | "time" | "with" | "place" | "dest" | "means" | "object";
export const ROLE_ORDER: Role[] = ["topic", "time", "with", "place", "dest", "means", "object"];

export interface MissionDef {
  id: string;
  chapter: ChapterDef["id"];
  /** build: assemble from tiles; fix: one part is wrong, correct it; choose: pick the sentence that fits. */
  kind: "build" | "fix" | "choose";
  listener: Listener;
  /** What to say, in the learner's language. */
  say: string;
  sayEn: string;
  roles: Partial<Record<Role, string>>;
  /** Roles that may be left out (私は usually). */
  optional?: Role[];
  verb: string;
  form: Exclude<FormSpec, { te: true }>;
  /** Extra tiles that don't belong, so choosing the words matters. */
  distractors: string[];
}

const polite = (tense: "nonpast" | "past" = "nonpast", polarity: "positive" | "negative" = "positive") => ({ politeness: "polite" as const, tense, polarity });
const plain = (tense: "nonpast" | "past" = "nonpast", polarity: "positive" | "negative" = "positive") => ({ politeness: "plain" as const, tense, polarity });

export const MISSIONS: MissionDef[] = [
  // Chapter 1
  { id: "e1", chapter: "engine", kind: "build", listener: "teacher", say: "跟老師說：「我喝咖啡。」", sayEn: "Tell your teacher: \"I drink coffee.\"", roles: { topic: "watashi", object: "koohii" }, optional: ["topic"], verb: "nomu", form: polite(), distractors: ["mizu"] },
  { id: "e2", chapter: "engine", kind: "build", listener: "clerk", say: "跟店員說：「我要吃壽司。」", sayEn: "Tell the waiter: \"I'll have sushi.\"", roles: { object: "sushi" }, verb: "taberu", form: polite(), distractors: ["pan", "watashi"] },
  { id: "e3", chapter: "engine", kind: "build", listener: "friend", say: "跟朋友說：「我看電影。」", sayEn: "Tell a friend: \"I watch films.\"", roles: { topic: "watashi", object: "eiga" }, optional: ["topic"], verb: "miru", form: plain(), distractors: ["hon"] },
  { id: "e4", chapter: "engine", kind: "fix", listener: "teacher", say: "跟老師說：「我讀書。」", sayEn: "Tell your teacher: \"I read books.\"", roles: { topic: "watashi", object: "hon" }, optional: ["topic"], verb: "yomu", form: polite(), distractors: [] },
  // Chapter 2
  { id: "p1", chapter: "particles", kind: "build", listener: "teacher", say: "跟老師說：「我去學校。」", sayEn: "Tell your teacher: \"I go to school.\"", roles: { dest: "gakkou" }, verb: "iku", form: polite(), distractors: ["toshokan"] },
  { id: "p2", chapter: "particles", kind: "build", listener: "teacher", say: "跟老師說：「我在圖書館看書。」", sayEn: "Tell your teacher: \"I read books at the library.\"", roles: { place: "toshokan", object: "hon" }, verb: "yomu", form: polite(), distractors: ["gakkou"] },
  { id: "p3", chapter: "particles", kind: "build", listener: "friend", say: "跟朋友說：「我和媽媽去公園。」", sayEn: "Tell a friend: \"I'm going to the park with my mother.\"", roles: { with: "haha", dest: "kouen" }, verb: "iku", form: plain(), distractors: ["eki"] },
  { id: "p4", chapter: "particles", kind: "fix", listener: "teacher", say: "跟老師說：「我七點起床。」", sayEn: "Tell your teacher: \"I get up at seven.\"", roles: { topic: "watashi", time: "shichiji" }, optional: ["topic"], verb: "okiru", form: polite(), distractors: [] },
  { id: "p5", chapter: "particles", kind: "build", listener: "clerk", say: "跟店員說：「我搭電車回家。」", sayEn: "Tell the shop assistant: \"I'm going home by train.\"", roles: { means: "densha", dest: "ie" }, verb: "kaeru", form: polite(), distractors: ["basu"] },
  { id: "p6", chapter: "particles", kind: "fix", listener: "teacher", say: "跟老師說：「我在學校學日文。」", sayEn: "Tell your teacher: \"I study Japanese at school.\"", roles: { place: "gakkou", object: "nihongo" }, verb: "benkyou", form: polite(), distractors: [] },
  // Chapter 4
  { id: "t1", chapter: "talk", kind: "build", listener: "clerk", say: "跟店員說：「我昨天吃了壽司。」", sayEn: "Tell the waiter: \"I had sushi yesterday.\"", roles: { topic: "watashi", time: "kinou", object: "sushi" }, optional: ["topic"], verb: "taberu", form: polite("past"), distractors: ["ashita"] },
  { id: "t2", chapter: "talk", kind: "choose", listener: "friend", say: "跟朋友說：「我明天不去學校。」", sayEn: "Tell a friend: \"I'm not going to school tomorrow.\"", roles: { time: "ashita", dest: "gakkou" }, verb: "iku", form: plain("nonpast", "negative"), distractors: [] },
  { id: "t3", chapter: "talk", kind: "build", listener: "teacher", say: "跟老師說：「我昨天沒在圖書館看書。」", sayEn: "Tell your teacher: \"I didn't read at the library yesterday.\"", roles: { time: "kinou", place: "toshokan", object: "hon" }, verb: "yomu", form: polite("past", "negative"), distractors: ["kyou"] },
  { id: "t4", chapter: "talk", kind: "fix", listener: "friend", say: "跟朋友說：「我昨天和媽媽喝了咖啡。」", sayEn: "Tell a friend: \"I had coffee with my mother yesterday.\"", roles: { time: "kinou", with: "haha", object: "koohii" }, verb: "nomu", form: plain("past"), distractors: [] },
  { id: "t5", chapter: "talk", kind: "choose", listener: "clerk", say: "跟店員說：「我星期日搭公車來。」", sayEn: "Tell the shop assistant: \"I'll come by bus on Sunday.\"", roles: { time: "nichiyoubi", means: "basu" }, verb: "kuru", form: polite(), distractors: [] },
  { id: "t6", chapter: "talk", kind: "build", listener: "friend", say: "跟朋友說：「我每天早上在車站等朋友。」", sayEn: "Tell a friend: \"Every morning I wait for a friend at the station.\"", roles: { time: "maiasa", place: "eki", object: "tomodachi" }, verb: "matsu", form: plain(), distractors: ["ie"] },
  { id: "t7", chapter: "talk", kind: "choose", listener: "teacher", say: "跟老師說：「我昨天寫了信。」", sayEn: "Tell your teacher: \"I wrote a letter yesterday.\"", roles: { time: "kinou", object: "tegami" }, verb: "kaku", form: polite("past"), distractors: [] },
];

/** Particles offered in the picker per chapter: only what has been taught so far, plus が as the contrast to は. */
export const CHAPTER_PARTICLES: Record<ChapterDef["id"], string[]> = {
  engine: ["は", "が", "を", ""],
  particles: ["は", "が", "を", "に", "へ", "で", "と", ""],
  forge: ["は", "が", "を", "に", "へ", "で", "と", ""],
  talk: ["は", "が", "を", "に", "へ", "で", "と", "の", ""],
};

export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);

/* ----------------------------------- balance --------------------------------- */

/** Verbs the forge draws from, in the order they appear. */
export const FORGE_VERBS = ["taberu", "nomu", "iku", "kaeru", "miru", "kaku", "hanasu", "matsu", "kau", "benkyou", "kuru", "yomu", "uru", "tsukuru", "kiru", "otosu", "nigeru", "morau"];
export const FORGE_ROUND = 6;
/** A chapter counts as cleared for the next one when each card has at least one clean answer. */
export const MISSION_ROUND = 4;

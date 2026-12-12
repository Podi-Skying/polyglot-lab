import { NOUNS, VERBS } from "@/data/japanese";

/**
 * Japanese vocabulary cards: the words the Word Workshop's sentences are built from, so learning a word
 * here also helps its grammar tasks. Each word is a normal vocabulary card (language lang-ja) with the
 * shared Lv.1–7 Leitner record; its questions are asked through Japanese and English, never Chinese.
 * The Chinese meaning is kept for the card book only. Example sentences were written for Polyglot Lab.
 */

export const JA_VOCAB_THEME = "ja-workshop";
export const jaCardId = (key: string) => `theme-${JA_VOCAB_THEME}-${key}`;
export const jaKeyOf = (cardId: string) => (cardId.startsWith(`theme-${JA_VOCAB_THEME}-`) ? cardId.slice(`theme-${JA_VOCAB_THEME}-`.length) : null);

export interface JaWord {
  key: string;
  /** Written form (kanji where usual). */
  surface: string;
  kana: string;
  /** For the card book only; never shown inside a question. */
  meaning: string;
  meaningEn: string;
  pos: "noun" | "verb";
  /** An example sentence that contains `blank` exactly once. */
  example: string;
  exampleEn: string;
  /** The word as it appears in the example (a verb in its polite form), and its reading. */
  blank: string;
  blankKana: string;
}

type Extra = Pick<JaWord, "example" | "exampleEn" | "blank" | "blankKana">;

/** One sentence per word. Nouns appear as written; verbs in the polite non-past form. */
const EXAMPLES: Record<string, Extra> = {
  watashi: { example: "私は毎朝コーヒーを飲みます。", exampleEn: "I drink coffee every morning.", blank: "私", blankKana: "わたし" },
  tomodachi: { example: "友達と公園に行きます。", exampleEn: "I go to the park with a friend.", blank: "友達", blankKana: "ともだち" },
  haha: { example: "母と公園に行く。", exampleEn: "I'm going to the park with my mother.", blank: "母", blankKana: "はは" },
  sensei: { example: "先生は図書館で本を読みます。", exampleEn: "The teacher reads books at the library.", blank: "先生", blankKana: "せんせい" },
  kinou: { example: "昨日、寿司を食べました。", exampleEn: "Yesterday I ate sushi.", blank: "昨日", blankKana: "きのう" },
  kyou: { example: "今日、学校に行きます。", exampleEn: "I'm going to school today.", blank: "今日", blankKana: "きょう" },
  ashita: { example: "明日、学校に行かない。", exampleEn: "I'm not going to school tomorrow.", blank: "明日", blankKana: "あした" },
  maiasa: { example: "毎朝、駅で友達を待つ。", exampleEn: "Every morning I wait for a friend at the station.", blank: "毎朝", blankKana: "まいあさ" },
  shichiji: { example: "七時に起きます。", exampleEn: "I get up at seven.", blank: "七時", blankKana: "しちじ" },
  nichiyoubi: { example: "日曜日にバスで来ます。", exampleEn: "I'll come by bus on Sunday.", blank: "日曜日", blankKana: "にちようび" },
  gakkou: { example: "学校に行きます。", exampleEn: "I go to school.", blank: "学校", blankKana: "がっこう" },
  toshokan: { example: "図書館で本を読みます。", exampleEn: "I read books at the library.", blank: "図書館", blankKana: "としょかん" },
  eki: { example: "駅で母を待ちます。", exampleEn: "I wait for my mother at the station.", blank: "駅", blankKana: "えき" },
  ie: { example: "家に電車で帰ります。", exampleEn: "I go home by train.", blank: "家", blankKana: "いえ" },
  kouen: { example: "日曜日に公園に行きます。", exampleEn: "I go to the park on Sunday.", blank: "公園", blankKana: "こうえん" },
  sushi: { example: "寿司を食べます。", exampleEn: "I eat sushi.", blank: "寿司", blankKana: "すし" },
  pan: { example: "毎朝パンを食べます。", exampleEn: "I eat bread every morning.", blank: "パン", blankKana: "パン" },
  mizu: { example: "水を飲みます。", exampleEn: "I drink water.", blank: "水", blankKana: "みず" },
  koohii: { example: "私はコーヒーを飲みます。", exampleEn: "I drink coffee.", blank: "コーヒー", blankKana: "コーヒー" },
  hon: { example: "電車で本を読みます。", exampleEn: "I read a book on the train.", blank: "本", blankKana: "ほん" },
  tegami: { example: "昨日、手紙を書きました。", exampleEn: "I wrote a letter yesterday.", blank: "手紙", blankKana: "てがみ" },
  eiga: { example: "私は映画を見る。", exampleEn: "I watch films.", blank: "映画", blankKana: "えいが" },
  nihongo: { example: "学校で日本語を勉強します。", exampleEn: "I study Japanese at school.", blank: "日本語", blankKana: "にほんご" },
  densha: { example: "電車で帰ります。", exampleEn: "I go home by train.", blank: "電車", blankKana: "でんしゃ" },
  basu: { example: "バスで学校に行きます。", exampleEn: "I go to school by bus.", blank: "バス", blankKana: "バス" },
  taberu: { example: "友達とパンを食べます。", exampleEn: "I eat bread with a friend.", blank: "食べます", blankKana: "たべます" },
  miru: { example: "日曜日に映画を見ます。", exampleEn: "I watch a film on Sunday.", blank: "見ます", blankKana: "みます" },
  okiru: { example: "七時に起きます。", exampleEn: "I get up at seven.", blank: "起きます", blankKana: "おきます" },
  nomu: { example: "母とコーヒーを飲みます。", exampleEn: "I drink coffee with my mother.", blank: "飲みます", blankKana: "のみます" },
  yomu: { example: "図書館で本を読みます。", exampleEn: "I read books at the library.", blank: "読みます", blankKana: "よみます" },
  kaku: { example: "日本語で手紙を書きます。", exampleEn: "I write a letter in Japanese.", blank: "書きます", blankKana: "かきます" },
  hanasu: { example: "先生と日本語で話します。", exampleEn: "I speak with the teacher in Japanese.", blank: "話します", blankKana: "はなします" },
  matsu: { example: "駅で友達を待ちます。", exampleEn: "I wait for a friend at the station.", blank: "待ちます", blankKana: "まちます" },
  kau: { example: "駅でパンを買います。", exampleEn: "I buy bread at the station.", blank: "買います", blankKana: "かいます" },
  iku: { example: "学校に行きます。", exampleEn: "I go to school.", blank: "行きます", blankKana: "いきます" },
  kaeru: { example: "電車で家に帰ります。", exampleEn: "I go home by train.", blank: "帰ります", blankKana: "かえります" },
  kuru: { example: "友達が家に来ます。", exampleEn: "A friend is coming to my house.", blank: "来ます", blankKana: "きます" },
  ojiisan: { example: "おじいさんは雪の道を町へ行きました。", exampleEn: "The old man walked along the snowy road to town.", blank: "おじいさん", blankKana: "おじいさん" },
  obaasan: { example: "おばあさんと村に帰ります。", exampleEn: "I go back to the village with the old woman.", blank: "おばあさん", blankKana: "おばあさん" },
  kasa: { example: "町で笠を買います。", exampleEn: "I buy a straw hat in town.", blank: "笠", blankKana: "かさ" },
  jizou: { example: "道にお地蔵さまが六人いました。", exampleEn: "Six Jizo statues stood by the road.", blank: "お地蔵さま", blankKana: "おじぞうさま" },
  yuki: { example: "村に雪がたくさんあります。", exampleEn: "There is a lot of snow in the village.", blank: "雪", blankKana: "ゆき" },
  machi: { example: "日曜日に町へ行きます。", exampleEn: "I go to town on Sunday.", blank: "町", blankKana: "まち" },
  mura: { example: "母は村に帰りました。", exampleEn: "My mother went back to the village.", blank: "村", blankKana: "むら" },
  mochi: { example: "お正月にお餅を食べます。", exampleEn: "We eat rice cakes at New Year.", blank: "お餅", blankKana: "おもち" },
  uru: { example: "おじいさんは町で笠を売ります。", exampleEn: "The old man sells straw hats in town.", blank: "売ります", blankKana: "うります" },
  tsukuru: { example: "母と家でパンを作ります。", exampleEn: "I make bread at home with my mother.", blank: "作ります", blankKana: "つくります" },
  omusubi: { example: "公園でおむすびを食べます。", exampleEn: "I eat a rice ball in the park.", blank: "おむすび", blankKana: "おむすび" },
  yama: { example: "日曜日に友達と山に行きます。", exampleEn: "I go to the mountains with a friend on Sunday.", blank: "山", blankKana: "やま" },
  ana: { example: "公園に小さい穴があります。", exampleEn: "There is a small hole in the park.", blank: "穴", blankKana: "あな" },
  nezumi: { example: "家に小さいねずみがいます。", exampleEn: "There is a little mouse in the house.", blank: "ねずみ", blankKana: "ねずみ" },
  neko: { example: "友達の家に猫がいます。", exampleEn: "My friend has a cat at home.", blank: "猫", blankKana: "ねこ" },
  hako: { example: "箱の中に手紙があります。", exampleEn: "There is a letter in the box.", blank: "箱", blankKana: "はこ" },
  kiru: { example: "母はパンを切ります。", exampleEn: "My mother cuts the bread.", blank: "切ります", blankKana: "きります" },
  otosu: { example: "駅で手紙を落としました。", exampleEn: "I dropped a letter at the station.", blank: "落としました", blankKana: "おとしました" },
  nigeru: { example: "ねずみは猫から逃げます。", exampleEn: "The mouse runs away from the cat.", blank: "逃げます", blankKana: "にげます" },
  morau: { example: "先生から本をもらいました。", exampleEn: "I got a book from the teacher.", blank: "もらいました", blankKana: "もらいました" },
  benkyou: { example: "学校で日本語を勉強します。", exampleEn: "I study Japanese at school.", blank: "勉強します", blankKana: "べんきょうします" },
};

/** In the order they are collected: the words of the first grammar chapters first. */
const ORDER = [
  "watashi", "koohii", "nomu", "sushi", "taberu", "eiga", "miru", "hon", "yomu",
  "gakkou", "iku", "toshokan", "tomodachi", "haha", "kouen", "shichiji", "okiru", "ie", "kaeru", "densha", "basu", "nihongo", "benkyou",
  "kinou", "kyou", "ashita", "maiasa", "nichiyoubi", "kuru", "eki", "matsu", "tegami", "kaku", "sensei", "hanasu", "pan", "mizu", "kau",
  "ojiisan", "obaasan", "kasa", "tsukuru", "machi", "uru", "mochi", "yuki", "mura", "jizou",
  "omusubi", "yama", "ana", "nezumi", "neko", "hako", "kiru", "otosu", "nigeru", "morau",
];

export const JA_WORDS: JaWord[] = ORDER.map((key) => {
  const n = NOUNS.find((x) => x.id === key);
  if (n) return { key, surface: n.surface, kana: n.kana, meaning: n.meaning, meaningEn: n.meaningEn, pos: "noun" as const, ...EXAMPLES[key] };
  const v = VERBS.find((x) => x.id === key)!;
  return { key, surface: v.dict, kana: v.kana, meaning: v.meaning, meaningEn: v.meaningEn, pos: "verb" as const, ...EXAMPLES[key] };
});

export const jaWord = (key: string) => JA_WORDS.find((w) => w.key === key);
/** How many words one "collect" adds. */
export const JA_DISCOVERY_BATCH = 5;
export const JA_ROUND = 6;

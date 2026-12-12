/**
 * Japanese summary completion passages (Kai, 2026-12-09): the Word Workshop's words, each in a short
 * passage of three linked sentences instead of one sentence, so the sentences around a gap point at one
 * word ("改札の前で" points at 駅; "黒くて熱い" at コーヒー). Written for Polyglot Lab, original, with
 * beginner grammar and mostly the workshop's own words. Every workshop word is in one passage.
 *
 * `answer` is the form the sentence needs (書きました, 飲みます), `kana` its reading: either is right, as is
 * romaji. `alts` are other words that still fit: right, but the card stays where it is.
 */

export interface JaClozeGap {
  /** The workshop word key (japaneseVocab.ts). */
  key: string;
  answer: string;
  kana: string;
  alts?: string[];
}

export interface JaClozePassage {
  id: string;
  /** The text, with {0}, {1}, {2} where the gaps go. */
  text: string;
  gaps: JaClozeGap[];
}

const p = (id: string, text: string, ...gaps: JaClozeGap[]): JaClozePassage => ({ id, text, gaps });
const g = (key: string, answer: string, kana: string, alts: string[] = []): JaClozeGap => ({ key, answer, kana, ...(alts.length ? { alts } : {}) });

export const JA_PASSAGES: JaClozePassage[] = [
  p(
    "asa",
    "私は{0}、{1}に{2}。時計が7:00になると、すぐベッドから出ます。台所で{3}を一枚食べて、黒くて熱い{4}を飲みます。",
    g("maiasa", "毎朝", "まいあさ", ["毎日", "まいにち"]),
    g("shichiji", "七時", "しちじ", ["7時", "ななじ"]),
    g("okiru", "起きます", "おきます"),
    g("pan", "パン", "パン", ["トースト"]),
    g("koohii", "コーヒー", "コーヒー"),
  ),
  p(
    "toshokan",
    "{0}は学校が休みです。私は同じクラスの{1}と一緒に、静かで本がたくさんある{2}に行きます。そこで、二時間ぐらい漫画を{3}。",
    g("nichiyoubi", "日曜日", "にちようび", ["土曜日", "どようび"]),
    g("tomodachi", "友達", "ともだち"),
    g("toshokan", "図書館", "としょかん"),
    g("yomu", "読みます", "よみます", ["見ます", "みます"]),
  ),
  p(
    "eki",
    "学校が終わると、私は{0}に行って、改札の前で仕事帰りの{1}を{2}。彼女は会社員で、六時に仕事が終わります。二人で{3}に乗って、一緒に家に{4}。",
    g("eki", "駅", "えき"),
    g("haha", "母", "はは", ["お母さん", "おかあさん", "姉", "あね"]),
    g("matsu", "待ちます", "まちます"),
    g("densha", "電車", "でんしゃ", ["地下鉄", "ちかてつ"]),
    g("kaeru", "帰ります", "かえります"),
  ),
  p(
    "nihongo",
    "私は毎週月曜日に{0}で{1}を{2}。クラスの{3}は東京から来た人で、授業では英語を使わないで{4}。宿題は、ひらがなと漢字の練習です。",
    g("gakkou", "学校", "がっこう", ["教室", "きょうしつ"]),
    g("nihongo", "日本語", "にほんご"),
    g("benkyou", "勉強します", "べんきょうします", ["習います", "ならいます"]),
    g("sensei", "先生", "せんせい"),
    g("hanasu", "話します", "はなします", ["教えます", "おしえます"]),
  ),
  p(
    "tegami",
    "{0}の夜、私は東京のおばあさんに長い{1}を{2}。今日はとても忙しかったので、{3}の朝、ポストに出します。おばあさんは、いつも返事をくれます。",
    g("kinou", "昨日", "きのう"),
    g("tegami", "手紙", "てがみ"),
    g("kaku", "書きました", "かきました"),
    g("ashita", "明日", "あした"),
  ),
  p(
    "kouen",
    "{0}は朝から天気がいいので、母と一緒に大きな{1}に行きます。木の下で、家で作った{2}を{3}。暑いので、冷たい{4}もたくさん飲みます。",
    g("kyou", "今日", "きょう"),
    g("kouen", "公園", "こうえん"),
    g("sushi", "寿司", "すし", ["パン", "おにぎり", "サンドイッチ", "弁当", "べんとう"]),
    g("taberu", "食べます", "たべます"),
    g("mizu", "水", "みず", ["お茶", "おちゃ", "ジュース"]),
  ),
  p(
    "eiga",
    "土曜日の午後、{0}は姉と駅前のショッピングセンターへ{1}。家からそこまでは、{2}で二十分ぐらいです。大きなスクリーンで新しいアニメの{3}を{4}。",
    g("watashi", "私", "わたし", ["僕", "ぼく"]),
    g("iku", "行きます", "いきます"),
    g("basu", "バス", "バス", ["電車", "でんしゃ", "車", "くるま", "自転車", "じてんしゃ"]),
    g("eiga", "映画", "えいが"),
    g("miru", "見ます", "みます"),
  ),
  p(
    "ie",
    "明日、友達が私の{0}に遊びに{1}ので、今日スーパーでお菓子とジュースを{2}。明日は二人で冷たいジュースを{3}。それから、私の好きな漫画の{4}を一緒に読みます。",
    g("ie", "家", "いえ", ["うち"]),
    g("kuru", "来ます", "きます"),
    g("kau", "買います", "かいます"),
    g("nomu", "飲みます", "のみます"),
    g("hon", "本", "ほん"),
  ),
  p(
    "kasa",
    "{0}は毎年、冬になると、わらで{1}を{2}。雪の日には、それを持って{3}へ行き、市場で{4}。たくさん売れた日は、帰りに魚を買います。",
    g("ojiisan", "おじいさん", "おじいさん", ["おばあさん", "父", "ちち"]),
    g("kasa", "笠", "かさ", ["帽子", "ぼうし"]),
    g("tsukuru", "作ります", "つくります"),
    g("machi", "町", "まち"),
    g("uru", "売ります", "うります"),
  ),
  p(
    "oshougatsu",
    "お正月に、山の{0}に住んでいる{1}の家へ行きました。外は白い{2}でいっぱいで、道の横の{3}も白い帽子をかぶっているようでした。家に入ると、温かい{4}を焼いて、みんなで食べました。",
    g("mura", "村", "むら", ["田舎", "いなか"]),
    g("obaasan", "おばあさん", "おばあさん", ["おじいさん", "祖母", "そぼ"]),
    g("yuki", "雪", "ゆき"),
    g("jizou", "お地蔵さま", "おじぞうさま", ["地蔵", "じぞう", "お地蔵さん", "おじぞうさん"]),
    g("mochi", "お餅", "おもち", ["餅", "もち"]),
  ),
  p(
    "yama",
    "日曜日、母と{0}に登って、お昼に母が作った{1}を食べました。木の下に小さい{2}があって、中から{3}が顔を出しました。でも、近所の{4}を見て、すぐに中に戻りました。",
    g("yama", "山", "やま"),
    g("omusubi", "おむすび", "おむすび", ["おにぎり"]),
    g("ana", "穴", "あな"),
    g("nezumi", "ねずみ", "ねずみ", ["ネズミ"]),
    g("neko", "猫", "ねこ", ["ネコ"]),
  ),
  p(
    "hako",
    "誕生日に、友達から小さい{0}を{1}。母が中のケーキをナイフで{2}が、私は一つ床に{3}。すると犬が来て、それをくわえて{4}。",
    g("hako", "箱", "はこ"),
    g("morau", "もらいました", "もらいました"),
    g("kiru", "切りました", "きりました"),
    g("otosu", "落としました", "おとしました"),
    g("nigeru", "逃げました", "にげました"),
  ),
];

export const jaPassagesForKey = (key: string) => JA_PASSAGES.filter((x) => x.gaps.some((gap) => gap.key === key));

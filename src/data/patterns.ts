/**
 * Pattern Workshop data (Kai, 2026-12-14: "always look for patterns; languages have patterns"). Design:
 * docs/PATTERN_SYSTEM.md, principle P16 in docs/LEARNING_PRINCIPLES.md.
 *
 * One rule turns a word you already know into a word you don't. Only real patterns go in here: every
 * cognate pair follows the standard etymologies (Wiktionary etymology sections, Online Etymology
 * Dictionary). Pairs that only look alike, or only share a meaning, are kept apart in FALSE_FRIENDS so the
 * workshop can teach where a rule stops working.
 *
 * Written for Polyglot Lab. Everything a quiz shows is English; `zh` is for the teaching page only.
 */

/** The layers of docs/PATTERN_SYSTEM.md section 4 that this file covers. */
export type PatternLayer = "sound-spelling" | "word-building" | "word-family";

export interface PatternExample {
  /** The word you know (or the parts you start from), shown on the worked example. */
  from: string;
  /** The word the rule leads to. */
  to: string;
  /** What `to` means, in plain English. */
  gloss: string;
  /** A sentence with one ___; exactly one of answer/distractors fits. */
  clue: string;
  answer: string;
  distractors: [string, string];
  /** Level 1 (picture level, for children): the picture and the spoken explanation. */
  kid?: KidPair;
}

/** A sound the mouth picture can show (components/patterns/Mouth). */
export type MouthSound = "p" | "b" | "f" | "v" | "w" | "t" | "d" | "th" | "k" | "g" | "h" | "oo" | "ee" | "i" | "o" | "ow";

export interface KidPair {
  /** public/art/<pic>.webp: one picture of the new word. */
  pic: string;
  /** What the narrator says after the two words are read (Chinese teaching text; English words in it are read in English). */
  say: string;
}

export interface KidRule {
  /** The story that opens level 1. */
  story: string;
  /** The two mouth shapes to compare: the old sound and the new one. */
  mouth: [MouthSound, MouthSound];
  /** How to feel the difference in your own mouth. */
  mouthSay: string;
}

export interface Pattern {
  id: string;
  layer: PatternLayer;
  /** Short English name, e.g. "Latin p → English f". */
  title: string;
  /** The rule in one English line. */
  rule: string;
  zh: { title: string; rule: string };
  /** Level 2: the first two non-picture examples are the worked examples; the rest are guessed with the rule. */
  examples: PatternExample[];
  /** Level 1 (picture level): the story and mouth picture. Patterns without it have no level 1. */
  kid?: KidRule;
}

type Row = [from: string, to: string, gloss: string, clue: string, answer: string, distractors: [string, string]];

const rows = (list: Row[]): PatternExample[] =>
  list.map(([from, to, gloss, clue, answer, distractors]) => ({ from, to, gloss, clue, answer, distractors }));

export const PATTERNS: Pattern[] = [
  // ---- word families: everyday English word ↔ Latin/Greek academic word (Grimm's law) ----
  {
    id: "grimm-p-f",
    layer: "word-family",
    title: "Latin p → English f",
    rule: "Where a Latin or Greek word has p, the everyday English word from the same root has f.",
    zh: { title: "拉丁 p → 英文 f", rule: "拉丁、希臘字的 p，在同一個祖先的英文日常字裡變成 f。" },
    examples: rows([
      ["foot", "pedal", "a lever you push with your foot", "You push a bicycle pedal with your ___.", "foot", ["hand", "head"]],
      ["father", "paternal", "of or like a father", "Your paternal grandmother is your ___'s mother.", "father", ["mother", "sister"]],
      ["fish", "piscivore", "an animal that eats fish", "A piscivore is an animal that eats ___.", "fish", ["grass", "leaves"]],
      ["few", "paucity", "a very small amount of something", "A paucity of jobs means there are very ___ jobs.", "few", ["many", "good"]],
      ["full", "plenary", "attended by every member", "A plenary session is one where the ___ group meets together.", "full", ["half", "small"]],
      ["fire", "pyromaniac", "someone with a strong urge to start fires", "A pyromaniac is someone with a strong urge to start ___s.", "fire", ["river", "cloud"]],
      ["first", "prime", "first in importance", "The prime minister is the ___ minister, above all the others.", "first", ["last", "second"]],
    ]),
  },
  {
    id: "grimm-t-th",
    layer: "word-family",
    title: "Latin t → English th",
    rule: "Where a Latin or Greek word has t, the everyday English word from the same root has th.",
    zh: { title: "拉丁 t → 英文 th", rule: "拉丁、希臘字的 t，在英文日常字裡變成 th。" },
    examples: rows([
      ["three", "trilogy", "one story told in three books or films", "A trilogy is one story told in ___ books.", "three", ["two", "four"]],
      ["thin", "tenuous", "very thin or weak", "A tenuous link is weak, like a very ___ thread.", "thin", ["thick", "strong"]],
      ["third", "tertiary", "third in order", "Tertiary education comes ___, after primary and secondary school.", "third", ["first", "second"]],
    ]),
  },
  {
    id: "grimm-k-h",
    layer: "word-family",
    title: "Latin c (k) → English h",
    rule: "Where a Latin or Greek word has a hard c or k, the everyday English word from the same root has h.",
    zh: { title: "拉丁 c（k）→ 英文 h", rule: "拉丁、希臘字的 c、k，在英文日常字裡變成 h。" },
    examples: rows([
      ["heart", "cardiac", "of the heart", "A cardiac surgeon operates on the ___.", "heart", ["knee", "tooth"]],
      ["hundred", "century", "a period of a hundred years", "A century is a period of one ___ years.", "hundred", ["thousand", "ten"]],
      ["hound", "canine", "of dogs", "Canine means 'of dogs'; a ___ is a hunting dog.", "hound", ["horse", "hawk"]],
      ["horn", "unicorn", "an animal with one horn", "A unicorn has one ___ on its head.", "horn", ["wing", "tail"]],
      ["head", "capital", "a large letter, or the head city of a country", "A capital letter stands at the ___ of a sentence.", "head", ["end", "middle"]],
    ]),
  },
  {
    id: "grimm-d-t",
    layer: "word-family",
    title: "Latin d → English t",
    rule: "Where a Latin or Greek word has d, the everyday English word from the same root has t.",
    zh: { title: "拉丁 d → 英文 t", rule: "拉丁、希臘字的 d，在英文日常字裡變成 t。" },
    examples: rows([
      ["ten", "decimal", "counting in groups of ten", "The decimal system counts in groups of ___.", "ten", ["two", "twelve"]],
      ["tooth", "dentist", "a doctor for your teeth", "A dentist looks after every ___ in your mouth.", "tooth", ["ear", "eye"]],
      ["two", "dual", "having two parts", "A dual-language book has ___ languages in it.", "two", ["three", "ten"]],
      ["eat", "edible", "safe to eat", "Edible mushrooms are safe to ___.", "eat", ["touch", "smell"]],
      ["sit", "sedentary", "sitting a lot and not moving much", "A sedentary job means you ___ at a desk most of the day.", "sit", ["run", "dance"]],
      ["tame", "indomitable", "impossible to tame or defeat", "An indomitable spirit is one that nobody can ___.", "tame", ["see", "hear"]],
    ]),
  },
  {
    id: "grimm-g-k",
    layer: "word-family",
    title: "Latin g → English k",
    rule: "Where a Latin or Greek word has g, the everyday English word from the same root has k (or a hard c).",
    zh: { title: "拉丁 g → 英文 k", rule: "拉丁、希臘字的 g，在英文日常字裡變成 k（或硬音 c）。" },
    examples: rows([
      ["know", "cognitive", "about knowing and thinking", "Cognitive skills help you think, learn and ___ things.", "know", ["eat", "carry"]],
      ["cold", "glacier", "a huge, slow river of ice", "A glacier is a slow river of ice in a very ___ place.", "cold", ["hot", "dry"]],
      ["knee", "genuflect", "to bend one knee to the ground", "To genuflect is to bend one ___ to the ground.", "knee", ["elbow", "finger"]],
      ["kin", "genealogy", "the study of a family's history", "Genealogy is the study of your family, your ___.", "kin", ["neighbours", "teachers"]],
      ["corn", "granary", "a building that stores grain", "A granary is a building that stores grain, or ___.", "corn", ["water", "cars"]],
      ["acre", "agriculture", "farming the land", "Agriculture is farming the fields; an ___ is a measure of field.", "acre", ["hour", "inch"]],
    ]),
  },
  {
    id: "grimm-f-b",
    layer: "word-family",
    title: "Latin f → English b",
    rule: "Where a Latin word has f, the everyday English word from the same root often has b.",
    zh: { title: "拉丁 f → 英文 b", rule: "拉丁字的 f，在英文日常字裡常常是 b。" },
    examples: rows([
      ["brother", "fraternal", "like brothers", "Fraternal twins are a boy and his twin ___ who do not look the same.", "brother", ["mother", "teacher"]],
      ["break", "fracture", "a break in a bone", "A fracture is a ___ in a bone.", "break", ["smile", "song"]],
      ["bloom", "floral", "made of flowers", "A floral dress has a pattern of flowers in full ___.", "bloom", ["snow", "rain"]],
      ["bear", "fertile", "able to bear a lot of fruit or young", "Fertile land can ___ a lot of fruit.", "bear", ["eat", "sell"]],
    ]),
  },
  {
    id: "latin-v-w",
    layer: "word-family",
    title: "Latin v → English w",
    rule: "Latin v was said like w, and the everyday English word from the same root still has w.",
    zh: { title: "拉丁 v → 英文 w", rule: "拉丁的 v 古時候唸 w，同一個祖先的英文日常字還是 w。" },
    examples: rows([
      ["new", "novel", "new and different", "A novel idea is a ___ idea that nobody has had before.", "new", ["old", "boring"]],
      ["wind", "ventilate", "to let fresh air move through", "To ventilate a room, let the ___ blow through it.", "wind", ["sun", "light"]],
      ["will", "volunteer", "someone who helps of their own free will", "A volunteer works of their own free ___, without pay.", "will", ["food", "name"]],
      ["word", "verbal", "using spoken words", "A verbal agreement is made with spoken ___s, not on paper.", "word", ["colour", "number"]],
      ["witness", "evidence", "facts that show something is true", "In court, a ___ gives evidence about what they saw.", "witness", ["baker", "pilot"]],
      ["way", "via", "by way of, passing through", "We flew to Tokyo via Seoul, on the ___ there.", "way", ["day", "top"]],
      ["wine", "vineyard", "a farm of grape plants", "A vineyard grows grapes for making ___.", "wine", ["bread", "cheese"]],
    ]),
  },

  // ---- word families inside English: the vowel changes ----
  {
    id: "vowel-ablaut",
    layer: "word-family",
    title: "Vowel change: sing, sang, song",
    rule: "One English root changes its vowel to make the past tense or a related noun.",
    zh: { title: "換元音：sing、sang、song", rule: "同一個英文字根換元音，就變成過去式或相關的名詞。" },
    examples: rows([
      ["sing", "song", "something you sing", "The bird sang a beautiful ___.", "song", ["sing", "sung"]],
      ["sit", "seat", "a place to sit", "Please take a ___ by the window.", "seat", ["sit", "sat"]],
      ["ride", "road", "a way you ride along", "We rode our bikes along the ___ to the village.", "road", ["ride", "rid"]],
      ["bind", "bond", "something that ties people together", "A strong ___ ties the two friends together.", "bond", ["bind", "bend"]],
    ]),
  },
  {
    id: "vowel-umlaut",
    layer: "word-family",
    title: "Vowel change: full → fill, food → feed",
    rule: "An old i-sound changed the vowel, so a verb or noun from the same root has a different vowel.",
    zh: { title: "換元音：full → fill、food → feed", rule: "古英文的 i 音改變了元音，所以同一個字根的動詞或名詞，元音不一樣。" },
    examples: rows([
      ["full", "fill", "to make full", "Please ___ the glass to the top.", "fill", ["fall", "feel"]],
      ["food", "feed", "to give food to", "Don't forget to ___ the cat.", "feed", ["find", "fade"]],
      ["blood", "bleed", "to lose blood", "If you cut your finger, it will ___.", "bleed", ["blend", "breed"]],
      ["tale", "tell", "to say a tale", "Grandpa likes to ___ old stories.", "tell", ["tall", "toll"]],
      ["strong", "strength", "how strong something is", "Lifting weights builds your ___.", "strength", ["strongness", "strongth"]],
      ["long", "length", "how long something is", "What is the ___ of the river?", "length", ["longness", "longth"]],
    ]),
  },

  // ---- sound and spelling: the long vowel turns short (Great Vowel Shift pairs) ----
  {
    id: "vowel-shortening",
    layer: "sound-spelling",
    title: "Long vowel → short vowel",
    rule: "When a word grows longer, the long vowel often turns short: crime → criminal, wise → wisdom.",
    zh: { title: "長元音 → 短元音", rule: "字加長（加字尾）的時候，長元音常常變短：crime → criminal、wise → wisdom。拼法不變，聲音變了。" },
    examples: rows([
      ["crime", "criminal", "a person who commits a crime", "The police caught the ___ at the station.", "criminal", ["crimer", "crimenal"]],
      ["wise", "wisdom", "being wise", "In many stories the old owl is full of ___.", "wisdom", ["wisedom", "wisdum"]],
      ["five", "fifth", "number five in order", "Our class is on the ___ floor.", "fifth", ["fiveth", "fivth"]],
      ["wide", "width", "how wide something is", "Measure the ___ of the door.", "width", ["wideth", "widthe"]],
      ["deep", "depth", "how deep something is", "The ___ of the lake is ten metres.", "depth", ["deepth", "depthe"]],
      ["nation", "national", "of a whole nation", "The ___ flag flies over the school.", "national", ["nationl", "natinal"]],
      ["please", "pleasant", "nice, pleasing", "We had a ___ walk in the park.", "pleasant", ["pleasent", "pleasunt"]],
    ]),
  },

  // ---- word building: Latin rules for academic words ----
  {
    id: "latin-assimilation",
    layer: "word-building",
    title: "Prefix copies the next letter",
    rule: "The last letter of a prefix often turns into the first letter of the root: in + legal → illegal.",
    zh: { title: "字首被同化", rule: "字首最後一個字母，常常變成後面字根的第一個字母：in + legal → illegal。" },
    examples: rows([
      ["in + legal", "illegal", "not legal", "Parking here is not allowed; it is ___.", "illegal", ["inlegal", "unlegal"]],
      ["in + mortal", "immortal", "never dying", "In the story, the dragon can never die: it is ___.", "immortal", ["inmortal", "unmortal"]],
      ["in + regular", "irregular", "not following the usual rule", "'Go, went, gone' is an ___ verb.", "irregular", ["inregular", "unregular"]],
      ["con + lect", "collect", "to bring together", "She likes to ___ old stamps.", "collect", ["conlect", "colect"]],
      ["ad + tract", "attract", "to pull toward", "Bright flowers ___ bees.", "attract", ["adtract", "atract"]],
      ["sub + port", "support", "to hold up from below", "My friends ___ me when I am sad.", "support", ["subport", "suport"]],
      ["ob + pose", "oppose", "to be against", "Many people ___ the plan to cut down the forest.", "oppose", ["obpose", "opose"]],
      ["con + rect", "correct", "right, without mistakes", "Well done, your answer is ___.", "correct", ["conrect", "corect"]],
    ]),
  },
  {
    id: "latin-d-s",
    layer: "word-building",
    title: "d or t → s in the noun",
    rule: "Verbs ending in -de, -mit or -ceed change to s in the noun: decide → decision, permit → permission.",
    zh: { title: "名詞裡 d、t 變 s", rule: "-de、-mit、-ceed 結尾的動詞，變名詞時 d、t 變成 s：decide → decision、permit → permission。" },
    examples: rows([
      ["decide", "decision", "a choice you make", "We need to make a ___ today.", "decision", ["decidtion", "decition"]],
      ["permit", "permission", "being allowed to do something", "You need ___ to leave the room.", "permission", ["permition", "permittion"]],
      ["divide", "division", "splitting into parts", "Long ___ is hard at first.", "division", ["dividion", "divition"]],
      ["explode", "explosion", "a loud burst", "We heard a loud ___ from the mine.", "explosion", ["explodion", "explotion"]],
      ["persuade", "persuasion", "making someone agree", "It took a lot of ___ to get him to try the soup.", "persuasion", ["persuadion", "persuation"]],
      ["include", "inclusion", "being included", "The school cares about the ___ of every child.", "inclusion", ["includion", "inclution"]],
      ["admit", "admission", "being let in", "___ to the museum is free on Sundays.", "Admission", ["Admition", "Admittion"]],
      ["succeed", "success", "a good result", "The school play was a great ___.", "success", ["succeedness", "succes"]],
    ]),
  },
  {
    id: "latin-b-p",
    layer: "word-building",
    title: "b or v → p before t",
    rule: "Before -tion, b and v turn into p: describe → description, receive → reception.",
    zh: { title: "t 前面 b、v 變 p", rule: "接 -tion 的時候，b、v 變成 p：describe → description、receive → reception。" },
    examples: rows([
      ["describe", "description", "words that tell what something is like", "Write a short ___ of your bedroom.", "description", ["describtion", "descrition"]],
      ["receive", "reception", "the desk where guests are received", "Please wait at the hotel ___.", "reception", ["receivtion", "recetion"]],
      ["absorb", "absorption", "taking something in", "The ___ of water by the sponge was fast.", "absorption", ["absorbtion", "absortion"]],
      ["prescribe", "prescription", "a doctor's note for medicine", "The doctor gave me a ___ for the cough.", "prescription", ["prescribtion", "prescrition"]],
      ["subscribe", "subscription", "paying to receive something regularly", "My ___ to the magazine ends in May.", "subscription", ["subscribtion", "subscrition"]],
    ]),
  },
];

/**
 * Pairs a learner may link by mistake. "lookalike": they only look or sound alike. "meaning-only": they
 * share a meaning but come from different roots, so a sound rule cannot get you from one to the other.
 * Many of these come from popular word-root courses; the workshop uses them to show where the rules stop.
 */
export interface FalseFriend {
  a: string;
  b: string;
  kind: "lookalike" | "meaning-only";
  /** What each word really goes with, in plain English. */
  truth: string;
  zh: string;
}

export const FALSE_FRIENDS: FalseFriend[] = [
  { a: "rest", b: "rust", kind: "lookalike", truth: "Rust is related to red: rust is the red on old iron.", zh: "rust（鏽）其實是 red（紅色）的親戚，因為鏽是紅色的。和 rest（休息）沒有關係。" },
  { a: "big", b: "bag", kind: "lookalike", truth: "No known link: both words have unclear, separate origins.", zh: "big（大）和 bag（袋子）只是長得像，沒有人找到它們是親戚的證據。" },
  { a: "glue", b: "clue", kind: "lookalike", truth: "Clue was once 'clew', a ball of thread that shows the way; glue comes from Latin gluten.", zh: "clue（線索）原本是一團線，拉著線就能找到路。glue（膠水）來自另一個古羅馬的字，它們不是親戚。" },
  { a: "sun", b: "summer", kind: "lookalike", truth: "Sun goes with solar; summer comes from an old word for a season.", zh: "sun（太陽）的親戚是 solar（太陽的）。summer（夏天）來自另一個表示季節的字，它們不是親戚。" },
  { a: "see", b: "video", kind: "lookalike", truth: "Video goes with wit, wise and witness; see has a different root.", zh: "video 和 wit、wise、witness 同源；see 是另一個字根。" },
  { a: "solar", b: "solo", kind: "lookalike", truth: "Solar comes from the Latin for sun; solo comes from the Latin for alone.", zh: "solar 是「太陽」，solo 是「單獨」，兩個不同的拉丁字。" },
  { a: "fine", b: "benefit", kind: "lookalike", truth: "Fine goes with final and finish (the end); bene- goes with bonus (good).", zh: "fine 和 final、finish 同源（終點）；bene- 和 bonus 同源（好）。" },
  { a: "pen", b: "finance", kind: "lookalike", truth: "Pen comes from the Latin for feather; finance goes with finish (settling a debt).", zh: "pen 來自拉丁「羽毛」；finance 和 finish 同源（把帳結清）。" },
  { a: "time", b: "simultaneous", kind: "lookalike", truth: "Simultaneous is simul (at the same time) + -taneous; time goes with tide.", zh: "simultaneous 是 simul（同時）加字尾 -taneous；time 和 tide 同源。" },
  { a: "corn", b: "horn", kind: "lookalike", truth: "Corn (grain) goes with grain; horn goes with the corn in unicorn (Latin for horn).", zh: "corn（穀物）和 grain 同源；horn 和 unicorn 的 corn（拉丁「角」）同源。" },
  { a: "moon", b: "lunar", kind: "meaning-only", truth: "Same meaning, different roots: moon goes with month; lunar goes with light and lucid.", zh: "意思一樣，字根不同：moon 和 month 同源；lunar 和 light、lucid 同源。" },
  { a: "mouth", b: "oral", kind: "meaning-only", truth: "Same meaning, different roots: oral comes from the Latin for mouth.", zh: "意思一樣，字根不同：oral 來自拉丁的「嘴」。" },
  { a: "hand", b: "manual", kind: "meaning-only", truth: "Same meaning, different roots: manual comes from the Latin for hand.", zh: "意思一樣，字根不同：manual 來自拉丁的「手」。" },
  { a: "king", b: "regal", kind: "meaning-only", truth: "Same meaning, different roots: king goes with kin; regal comes from the Latin for king.", zh: "意思一樣，字根不同：king 和 kin 同源；regal 來自拉丁的「國王」。" },
  { a: "house", b: "domestic", kind: "meaning-only", truth: "Same meaning, different roots: domestic comes from the Latin for house.", zh: "意思一樣，字根不同：domestic 來自拉丁的「房子」。" },
];

export const patternById = (id: string) => PATTERNS.find((p) => p.id === id);

/** The card book's Chinese meaning of each example's new word (never shown in a quiz), keyed by `to`. */
export const PATTERN_ZH: Record<string, string> = {
  pedal: "踏板", paternal: "父親的、父系的", piscivore: "食魚動物", paucity: "缺乏、極少", plenary: "全體出席的", pyromaniac: "縱火狂", prime: "首要的",
  trilogy: "三部曲", tenuous: "薄弱的、站不住的", tertiary: "第三的（高等教育）",
  cardiac: "心臟的", century: "世紀、一百年", canine: "犬的；犬齒", unicorn: "獨角獸", capital: "大寫的；首都",
  decimal: "十進位的；小數", dentist: "牙醫", dual: "雙重的", edible: "可食用的", sedentary: "久坐的、少動的", indomitable: "不屈不撓的",
  cognitive: "認知的", glacier: "冰河", genuflect: "單膝下跪", genealogy: "家譜、系譜學", granary: "穀倉", agriculture: "農業",
  fraternal: "兄弟的；異卵的", fracture: "骨折、裂縫", floral: "花的、花卉圖案的", fertile: "肥沃的；能生育的",
  novel: "新穎的", ventilate: "使通風", volunteer: "志工、自願者", verbal: "口頭的、言語的", evidence: "證據", via: "經由", vineyard: "葡萄園",
  song: "歌", seat: "座位", road: "路", bond: "聯繫、羈絆",
  fill: "裝滿", feed: "餵", bleed: "流血", tell: "講述", strength: "力量", length: "長度",
  criminal: "罪犯", wisdom: "智慧", fifth: "第五", width: "寬度", depth: "深度", national: "國家的、全國的", pleasant: "令人愉快的",
  illegal: "違法的", immortal: "不死的", irregular: "不規則的", collect: "收集", attract: "吸引", support: "支持", oppose: "反對", correct: "正確的",
  decision: "決定", permission: "許可", division: "除法；分割", explosion: "爆炸", persuasion: "說服", inclusion: "包容、納入", admission: "入場；承認", success: "成功",
  description: "描述", reception: "接待處；接收", absorption: "吸收", prescription: "處方", subscription: "訂閱",
};

/** Card id for an example's new word. */
export const patternCardId = (p: Pattern, e: PatternExample) => `pattern-${p.id}-${e.to.toLowerCase().replace(/[^a-z]+/g, "-")}`;
export const patternTheme = (p: Pattern) => `pattern-${p.id}`;
/** Worked examples shown before any guessing, and new words per session (cognitive load, P3). */
export const PATTERN_WORKED = 2;
export const PATTERN_PER_SESSION = 4;
/** The example sentence a card keeps: the clue with its blank filled. */
export const filledClue = (e: PatternExample) => e.clue.replace("___", e.answer);

/* ------------------------------------------------------------------------------------------------ */
/* Level 1: the picture level (Kai, 2026-12-14: "make it something a primary-school child understands"). */
/* Each sound rule is explained with the mouth: the two sounds are made in the same place, only the air */
/* or the voice changes, so over many years one slid into the other. Every pair is a real cognate and   */
/* picturable. A pair already at level 2 is moved to level 1 by `to`; a new pair carries its own row.     */
/* ------------------------------------------------------------------------------------------------ */

const KID: Record<string, KidRule & { pairs: { to: string; say: string; row?: Row }[] }> = {
  "grimm-p-f": {
    story: "很久很久以前，有些字是一家人。後來他們搬到不同的地方住。住在英國的那一支，說話時把 p 慢慢說成了 f。所以英文的 foot，腳，它在古羅馬的親戚，開頭是 p！",
    mouth: ["p", "f"],
    mouthSay: "p 和 f 都用嘴唇。說 p，嘴唇先閉緊，再啪地打開。說 f，上排牙齒輕輕碰下嘴唇，讓氣呼地漏出來。把手放在嘴巴前面，說說看，感覺氣流不一樣。",
    pairs: [
      { to: "pedal", say: "用腳踩的東西，叫做 pedal，腳踏板。f 換成了 p！" },
      { to: "centipede", say: "pede 就是 foot，腳。centipede 是有好多好多腳的蜈蚣！", row: ["foot", "centipede", "a small animal with very many legs", "A centipede walks on many tiny legs, each with its own ___.", "foot", ["wing", "fin"]] },
      { to: "Pisces", say: "pisc 就是 fish，魚。雙魚座 Pisces，就是兩條魚。", row: ["fish", "Pisces", "the star sign of two fish", "Pisces, the star sign, is shown as a pair of swimming ___.", "fish", ["birds", "cats"]] },
    ],
  },
  "grimm-t-th": {
    story: "住在英國的那一支，也把 t 說成了 th。所以英文的 three，三，它在古羅馬和希臘的親戚是 tri。",
    mouth: ["t", "th"],
    mouthSay: "t 和 th 都用舌頭碰牙齒。說 t，舌尖頂住上排牙齒後面，再彈開。說 th，舌尖輕輕伸到上下牙齒中間，讓氣慢慢吹出來。照鏡子試試看！",
    pairs: [
      { to: "tricycle", say: "tri 就是 three，三。tricycle 是有三個輪子的三輪車。", row: ["three", "tricycle", "a bike with three wheels", "A tricycle is a bike with ___ wheels.", "three", ["two", "four"]] },
      { to: "triangle", say: "有三個角的形狀，叫做 triangle，三角形。", row: ["three", "triangle", "a shape with three sides", "A triangle has ___ sides.", "three", ["four", "five"]] },
      { to: "tripod", say: "有三隻腳的架子，叫做 tripod，三腳架。", row: ["three", "tripod", "a stand with three legs", "A camera tripod stands on ___ legs.", "three", ["two", "four"]] },
    ],
  },
  "grimm-k-h": {
    story: "住在英國的那一支，把 k 的聲音說成了 h。所以英文的 horn，角，它在古羅馬的親戚是 corn。",
    mouth: ["k", "h"],
    mouthSay: "k 和 h 都在嘴巴的最後面。說 k，舌頭後面先頂住，再一下子放開。說 h，什麼都不擋，讓氣從喉嚨直接哈出來，就像對著冰冷的手哈氣。",
    pairs: [
      { to: "unicorn", say: "corn 就是 horn，角。unicorn 是頭上有一隻角的獨角獸。" },
      { to: "cent", say: "cent 就是 hundred，一百。一百個 cent，就是一塊錢。", row: ["hundred", "cent", "one of the hundred small coins in a dollar", "A dollar is made of one ___ cents.", "hundred", ["thousand", "million"]] },
      { to: "captain", say: "cap 就是 head，頭。captain 是隊長、船長，一隊人的頭。", row: ["head", "captain", "the leader of a team or a ship", "The captain is the ___ of the team.", "head", ["foot", "tail"]] },
    ],
  },
  "grimm-d-t": {
    story: "住在英國的那一支，把 d 說成了 t。所以英文的 tooth，牙齒，它在古羅馬的親戚是 dent。",
    mouth: ["d", "t"],
    mouthSay: "d 和 t，嘴巴的位置一模一樣，舌尖都頂在上排牙齒後面。差別在喉嚨。手指輕輕摸著喉嚨，說 d，會感覺到震動。說 t，就不震動了。",
    pairs: [
      { to: "dentist", say: "dent 就是 tooth，牙齒。dentist 是幫你看牙齒的牙醫。" },
      { to: "duet", say: "du 就是 two，二。duet 是兩個人一起唱的二重唱。", row: ["two", "duet", "a song for two singers", "A duet is a song for ___ singers.", "two", ["three", "ten"]] },
      { to: "edible", say: "ed 就是 eat，吃。edible 的意思是可以吃的。" },
    ],
  },
  "grimm-g-k": {
    story: "住在英國的那一支，把 g 說成了 k。所以英文的 cold，冷，它在古羅馬的親戚，開頭是 g。",
    mouth: ["g", "k"],
    mouthSay: "g 和 k 也是同一個位置，都在嘴巴後面。手摸著喉嚨：說 g，喉嚨會震動。說 k，就不震動。",
    pairs: [
      { to: "glacier", say: "gla 就是 cold，冷。glacier 是又大又冷的冰河。" },
      { to: "ignore", say: "gno 就是 know，知道。ignore 是假裝不知道，不理它。", row: ["know", "ignore", "to act as if you don't know or see something", "If you ignore a sign, you act as if you don't ___ it is there.", "know", ["eat", "build"]] },
      { to: "grain", say: "grain 和 corn 是一家人，都是穀物。米和麥，都是 grain。", row: ["corn", "grain", "a small hard seed, like rice or wheat", "Rice, wheat and ___ are all kinds of grain.", "corn", ["milk", "salt"]] },
    ],
  },
  "grimm-f-b": {
    story: "也有反過來的：古羅馬人說 f 的地方，住在英國的那一支說成 b。所以英文的 bloom，開花，它的親戚是 flower，花。",
    mouth: ["f", "b"],
    mouthSay: "f 和 b 都用嘴唇。說 f，上排牙齒碰下嘴唇，讓氣漏出來。說 b，嘴唇閉起來再彈開，喉嚨還會震動。",
    pairs: [
      { to: "flower", say: "flo 就是 bloom，開花。flower 就是花。", row: ["bloom", "flower", "the coloured part of a plant", "In spring the trees ___ and are full of flowers.", "bloom", ["sleep", "melt"]] },
      { to: "fraction", say: "frac 就是 break，打破。把披薩切開，一塊一塊的，就是 fraction，分數。", row: ["break", "fraction", "a part of a whole, like a half", "A fraction is what you get when you ___ a whole into parts.", "break", ["paint", "wash"]] },
    ],
  },
  "latin-v-w": {
    story: "古羅馬人寫 v，其實唸起來像 w！所以英文的 new，新的，它在古羅馬的親戚是 nova。",
    mouth: ["w", "v"],
    mouthSay: "w 和 v 都用嘴唇。說 w，嘴唇嘟成一個小圓圈。說 v，上排牙齒碰下嘴唇，喉嚨會震動。",
    pairs: [
      { to: "nova", say: "nova 就是 new，新的。nova 是突然變得好亮、像新的一樣的星星。", row: ["new", "nova", "a star that suddenly shines very bright, like a new star", "A nova looks like a ___ star in the night sky.", "new", ["old", "cold"]] },
      { to: "verb", say: "verb 就是 word，字。verb 是表示動作的字，像 run 和 jump。", row: ["word", "verb", "an action word, like run or jump", "A verb is a ___ for an action, like run or jump.", "word", ["colour", "number"]] },
      { to: "ventilator", say: "vent 就是 wind，風。ventilator 是讓空氣流動的通風扇。", row: ["wind", "ventilator", "a fan that moves air in and out of a room", "A ventilator moves air like a gentle ___.", "wind", ["rain", "stone"]] },
    ],
  },
  "vowel-umlaut": {
    story: "英文有些字，變成很多個的時候，不是加 s，而是換掉中間的聲音：一隻腳 foot，兩隻腳 feet。",
    mouth: ["oo", "ee"],
    mouthSay: "說 oo，嘴巴嘟起來。說 ee，嘴巴像微笑一樣往兩邊拉開。從 foot 到 feet，嘴巴從嘟嘴變成微笑！",
    pairs: [
      { to: "feet", say: "一隻 foot，兩隻 feet。不加 s，換聲音！", row: ["foot", "feet", "more than one foot", "I have two ___ and ten toes.", "feet", ["foots", "feets"]] },
      { to: "teeth", say: "一顆 tooth，很多顆 teeth。", row: ["tooth", "teeth", "more than one tooth", "Brush your ___ every morning.", "teeth", ["tooths", "teeths"]] },
      { to: "mice", say: "一隻 mouse，很多隻 mice。", row: ["mouse", "mice", "more than one mouse", "The cat chased three little ___.", "mice", ["mouses", "mices"]] },
    ],
  },
  "vowel-ablaut": {
    story: "同一個字換一個母音，就變成相關的新字：唱歌是 sing，唱出來的歌是 song。",
    mouth: ["i", "o"],
    mouthSay: "說 i，嘴巴扁扁的。說 o，嘴巴張得圓圓的。從 sing 到 song，嘴巴從扁變圓。",
    pairs: [
      { to: "song", say: "sing 是唱，唱出來的是 song，歌。" },
      { to: "seat", say: "sit 是坐，坐的地方是 seat，座位。" },
      { to: "road", say: "ride 是騎，騎車走的是 road，路。" },
    ],
  },
};

export const kidPic = (to: string) => `pattern-${to.toLowerCase().replace(/[^a-z]+/g, "-")}`;

for (const [id, { pairs, ...rule }] of Object.entries(KID)) {
  const pattern = PATTERNS.find((p) => p.id === id)!;
  pattern.kid = rule;
  for (const { to, say, row } of pairs) {
    let e = pattern.examples.find((x) => x.to === to);
    if (!e) {
      e = rows([row!])[0]!;
      pattern.examples.push(e);
    }
    e.kid = { pic: kidPic(to), say };
  }
}

/** Level 1 (picture) pairs and level 2 (IELTS) examples of a pattern. */
export const kidPairs = (p: Pattern) => p.examples.filter((e) => e.kid);
export const levelTwo = (p: Pattern) => p.examples.filter((e) => !e.kid);

Object.assign(PATTERN_ZH, {
  centipede: "蜈蚣", Pisces: "雙魚座", tricycle: "三輪車", triangle: "三角形", tripod: "三腳架", cent: "分（一百分是一元）", captain: "隊長、船長",
  duet: "二重唱", ignore: "不理會", grain: "穀物；顆粒", flower: "花", fraction: "分數；一部分", nova: "新星", verb: "動詞", ventilator: "通風扇",
  feet: "腳（複數）", teeth: "牙齒（複數）", mice: "老鼠（複數）",
});

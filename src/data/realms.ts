/**
 * Built-in card-game content (docs/CARD_BOSS_SYSTEM.md). Every sentence here is
 * original, written for Polyglot Lab; no third-party text. Words are ordinary
 * dictionary words. Balance numbers live here, not in UI code.
 */

export interface ThemeWord {
  /** Stable slug; the vocabulary id is `theme-<themeId>-<key>`. */
  key: string;
  word: string;
  /** Inflections accepted as the same word when typed. */
  forms?: string[];
  partOfSpeech: string;
  meaning: string;
  /** A short English definition (original wording), the cue English-only questions use. */
  definition: string;
  /** Training sentence (the boss uses different ones, so the boss is a new context). */
  example: string;
  exampleTranslation: string;
}

export type QuestionType = "context_selection" | "active_recall" | "contextual_application";

export interface BossQuestion {
  id: string;
  /** ThemeWord key of the answer. */
  answer: string;
  type: QuestionType;
  /** English sentence with ______ for the blank. */
  prompt: string;
  /** English-definition cue shown in recall questions (English in English, no Chinese go-between). */
  gloss?: string;
  /** Other words that are also right (typed questions). */
  accepted?: string[];
  /** Theme word keys that clearly don't fit (selection questions). */
  distractors?: string[];
}

export interface BossPhase {
  type: QuestionType;
  /** Questions drawn per battle. */
  count: number;
  damage: number;
}

export interface BossDef {
  id: string;
  name: string;
  nameZh: string;
  themeId: string;
  regionId: string;
  description: string;
  descriptionEn: string;
  requiredCardCount: number;
  /** At least this many cards at `masteryLevel` or higher… */
  minimumMasteryCount: number;
  masteryLevel: number;
  /** …and this many at `skilledLevel` or higher. */
  minimumSkilledCount: number;
  skilledLevel: number;
  minimumDeckSize: number;
  recommendedDeckSize: number;
  recommendedLevel: number;
  maxHp: number;
  phases: BossPhase[];
  /** Damage multiplier when a hint was used. */
  hintFactor: number;
  rewardConfig: { clearExp: number; firstClearExp: number };
  questions: BossQuestion[];
}

export interface ThemeDef {
  id: string;
  languageCode: string;
  name: string;
  nameEn: string;
  words: ThemeWord[];
}

export interface RegionDef {
  id: string;
  name: string;
  nameEn: string;
  /** The theme in one word, shown under the name on the map. */
  subject: string;
  subjectEn: string;
  themeId?: string;
  bossId?: string;
  /** Short atmosphere line. */
  lore: string;
  loreEn: string;
  available: boolean;
}

/** New cards revealed per discovery. */
export const DISCOVERY_BATCH = 4;
/** Cards drawn into one training round. */
export const TRAINING_ROUND = 6;

const EMOTIONS: ThemeDef = {
  id: "emotions",
  languageCode: "en",
  name: "情緒與心理狀態",
  nameEn: "Emotions & states of mind",
  words: [
    { key: "anxious", word: "anxious", partOfSpeech: "adj.", meaning: "焦慮的、不安的", definition: "worried and nervous about something that might happen", example: "She felt anxious while waiting for her test results.", exampleTranslation: "等待檢查結果時，她感到很焦慮。" },
    { key: "calm", word: "calm", partOfSpeech: "adj.", meaning: "平靜的、冷靜的", definition: "peaceful and quiet, not upset or excited", example: "Take a deep breath and try to stay calm.", exampleTranslation: "深呼吸，試著保持冷靜。" },
    { key: "frustrated", word: "frustrated", partOfSpeech: "adj.", meaning: "挫折的、懊惱的", definition: "annoyed because you cannot do or change something", example: "He got frustrated when the computer crashed again.", exampleTranslation: "電腦又當機時，他很懊惱。" },
    { key: "relieved", word: "relieved", partOfSpeech: "adj.", meaning: "鬆了一口氣的", definition: "happy because a worry or problem has ended", example: "I was relieved to hear that everyone was safe.", exampleTranslation: "聽到大家都平安，我鬆了一口氣。" },
    { key: "confident", word: "confident", partOfSpeech: "adj.", meaning: "有自信的、有把握的", definition: "sure of yourself and of what you can do", example: "After weeks of practice, she felt confident about the speech.", exampleTranslation: "練習了幾週後，她對這場演講很有把握。" },
    { key: "overwhelmed", word: "overwhelmed", partOfSpeech: "adj.", meaning: "不知所措的、招架不住的", definition: "feeling there is far too much to deal with at once", example: "On my first day at work, I felt overwhelmed by all the new information.", exampleTranslation: "上班第一天，大量新資訊讓我招架不住。" },
    { key: "resilient", word: "resilient", partOfSpeech: "adj.", meaning: "有韌性的、能很快恢復的", definition: "able to recover quickly after something difficult", example: "Children are often more resilient than adults think.", exampleTranslation: "孩子往往比大人以為的更有韌性。" },
    { key: "disappointed", word: "disappointed", partOfSpeech: "adj.", meaning: "失望的", definition: "sad because something was not as good as you hoped", example: "The fans were disappointed when the concert was cancelled.", exampleTranslation: "演唱會取消時，粉絲們很失望。" },
    { key: "hesitant", word: "hesitant", partOfSpeech: "adj.", meaning: "猶豫的、遲疑的", definition: "slow to act or speak because you feel unsure", example: "She was hesitant to ask a question in front of the class.", exampleTranslation: "她不太敢在全班面前發問。" },
    { key: "determined", word: "determined", partOfSpeech: "adj.", meaning: "下定決心的、堅決的", definition: "having firmly decided to do something, whatever happens", example: "He was determined to finish the marathon.", exampleTranslation: "他下定決心要跑完馬拉松。" },
    { key: "exhausted", word: "exhausted", partOfSpeech: "adj.", meaning: "精疲力盡的", definition: "extremely tired, with no energy left", example: "After the long hike, we were completely exhausted.", exampleTranslation: "長途健行之後，我們完全累壞了。" },
    { key: "reassured", word: "reassured", partOfSpeech: "adj.", meaning: "放心的、安心的", definition: "less worried because someone or something has comforted you", example: "I felt reassured after talking to the doctor.", exampleTranslation: "跟醫生談過之後，我放心多了。" },
    { key: "grateful", word: "grateful", partOfSpeech: "adj.", meaning: "感激的", definition: "feeling thankful for something someone did for you", example: "I'm really grateful for your help this week.", exampleTranslation: "這週謝謝你的幫忙，我真的很感激。" },
    { key: "embarrassed", word: "embarrassed", partOfSpeech: "adj.", meaning: "尷尬的、難為情的", definition: "feeling awkward or ashamed in front of other people", example: "He was embarrassed when he called his teacher 'Mum'.", exampleTranslation: "他不小心叫老師「媽媽」時很尷尬。" },
  ],
};

const q = (answer: string, type: QuestionType, prompt: string, extra: Partial<BossQuestion> = {}): BossQuestion => ({
  id: `fg-${answer}-${type === "context_selection" ? "s" : type === "active_recall" ? "r" : "a"}`,
  answer,
  type,
  prompt,
  ...extra,
});

const FORGOTTEN_GUARDIAN: BossDef = {
  id: "forgotten-guardian",
  name: "The Forgotten Guardian",
  nameZh: "遺忘守衛",
  themeId: "emotions",
  regionId: "forgotten-cavern",
  description: "洞窟深處的石像守衛吞下了旅人遺忘的情緒詞。每說對一個詞，它胸口的燈就暗一分。",
  descriptionEn: "Deep in the cavern, a stone guardian has swallowed the feeling words travellers forgot. Each word you say right dims the lamp in its chest.",
  requiredCardCount: 12,
  minimumMasteryCount: 8,
  masteryLevel: 2,
  minimumSkilledCount: 4,
  skilledLevel: 3,
  minimumDeckSize: 8,
  recommendedDeckSize: 8,
  recommendedLevel: 3,
  maxHp: 100,
  phases: [
    { type: "context_selection", count: 4, damage: 10 },
    { type: "active_recall", count: 3, damage: 15 },
    { type: "contextual_application", count: 3, damage: 20 },
  ],
  hintFactor: 0.5,
  rewardConfig: { clearExp: 10, firstClearExp: 10 },
  questions: [
    // Phase 1: recognise which feeling fits the situation.
    q("anxious", "context_selection", "The night before the interview, he couldn't sleep because he kept imagining everything that might go wrong. He felt ______.", { distractors: ["relieved", "grateful", "calm"] }),
    q("calm", "context_selection", "Even when the fire alarm rang, the teacher stayed ______ and led everyone outside slowly.", { distractors: ["exhausted", "embarrassed", "grateful"] }),
    q("frustrated", "context_selection", "I've been trying to open this jar for ten minutes and it still won't move. I'm so ______!", { distractors: ["relieved", "calm", "grateful"] }),
    q("relieved", "context_selection", "After several failed attempts, she finally solved the problem and felt ______.", { distractors: ["anxious", "hesitant", "embarrassed"] }),
    q("confident", "context_selection", "He had studied every chapter twice, so he walked into the exam feeling ______.", { distractors: ["frustrated", "embarrassed", "disappointed"] }),
    q("overwhelmed", "context_selection", "Three deadlines, fifty unread emails and a sick child at home: Tom felt completely ______.", { distractors: ["calm", "grateful", "confident"] }),
    q("resilient", "context_selection", "She lost her job, moved cities and started again within a month. She's incredibly ______.", { distractors: ["hesitant", "embarrassed", "anxious"] }),
    q("disappointed", "context_selection", "He expected to win first prize, but he came fifth. He was clearly ______.", { distractors: ["relieved", "calm", "grateful"] }),
    q("hesitant", "context_selection", "He stood at the edge of the pool for a long time, not sure whether to jump. He was ______.", { distractors: ["exhausted", "grateful", "relieved"] }),
    q("determined", "context_selection", "Nothing could stop her. She was ______ to pass the exam this time.", { distractors: ["hesitant", "exhausted", "embarrassed"] }),
    q("exhausted", "context_selection", "She worked a twelve-hour shift and then walked home in the rain. When she arrived, she was ______.", { distractors: ["confident", "grateful", "hesitant"] }),
    q("reassured", "context_selection", "The pilot explained that the noise was completely normal, and the passengers felt ______.", { distractors: ["frustrated", "disappointed", "embarrassed"] }),
    q("grateful", "context_selection", "A stranger found my wallet and returned it with all the money inside. I was so ______ to her.", { distractors: ["frustrated", "hesitant", "anxious"] }),
    q("embarrassed", "context_selection", "She tripped on the stairs in front of the whole school, and her face turned red. She felt ______.", { distractors: ["confident", "calm", "determined"] }),

    // Phase 2: recall the word from an English definition.
    q("anxious", "active_recall", "Many travellers feel ______ before a long flight.", { gloss: "worried and nervous about something that might happen", accepted: ["nervous"] }),
    q("calm", "active_recall", "The sea was ______ this morning, without a single wave.", { gloss: "peaceful and quiet, not upset or excited" }),
    q("frustrated", "active_recall", "Learners often feel ______ when they can't express their ideas.", { gloss: "annoyed because you cannot do or change something" }),
    q("relieved", "active_recall", "We were ______ when the missing dog finally came home.", { gloss: "happy because a worry or problem has ended" }),
    q("confident", "active_recall", "You don't need to be perfect to sound ______ in English.", { gloss: "sure of yourself and of what you can do" }),
    q("overwhelmed", "active_recall", "Don't try to learn everything at once, or you'll feel ______.", { gloss: "feeling there is far too much to deal with at once" }),
    q("resilient", "active_recall", "A ______ learner keeps going after a bad day.", { gloss: "able to recover quickly after something difficult" }),
    q("disappointed", "active_recall", "I was ______ that my best friend forgot my birthday.", { gloss: "sad because something was not as good as you hoped" }),
    q("hesitant", "active_recall", "Many people are ______ to speak a new language in public.", { gloss: "slow to act or speak because you feel unsure" }),
    q("determined", "active_recall", "I'm ______ to practise English every day this year.", { gloss: "having firmly decided to do something, whatever happens" }),
    q("exhausted", "active_recall", "The players were ______ after two hours of extra time.", { gloss: "extremely tired, with no energy left" }),
    q("reassured", "active_recall", "Hearing your voice on the phone made me feel ______.", { gloss: "less worried because someone or something has comforted you" }),
    q("grateful", "active_recall", "We are ______ to everyone who supported us.", { gloss: "feeling thankful for something someone did for you", accepted: ["thankful"] }),
    q("embarrassed", "active_recall", "Don't feel ______ about making mistakes when you speak.", { gloss: "feeling awkward or ashamed in front of other people" }),

    // Phase 3: a new situation, no cue — infer the feeling and write it.
    q("anxious", "contextual_application", "I kept checking my phone, worried that bad news could arrive at any minute. I felt ______.", { accepted: ["nervous", "worried"] }),
    q("calm", "contextual_application", "Everyone around her was shouting, but she spoke slowly and quietly and kept her voice ______.", { accepted: ["steady"] }),
    q("frustrated", "contextual_application", "However many times she practised, she made the same mistake, and she wanted to throw the book across the room. She was ______.", { accepted: ["annoyed"] }),
    q("relieved", "contextual_application", "The doctor said the result was normal, and all the worry finally left my body. I felt so ______.", {}),
    q("confident", "contextual_application", "She looked the interviewer in the eye, smiled and answered every question clearly. She seemed very ______.", { accepted: ["self-confident"] }),
    q("overwhelmed", "contextual_application", "There were so many choices on the menu and so many people waiting behind me that I couldn't decide anything. I felt ______.", {}),
    q("resilient", "contextual_application", "The storm destroyed the little bakery, but the owners rebuilt it and reopened stronger than before. They proved to be very ______.", {}),
    q("disappointed", "contextual_application", "The hotel looked beautiful online, but the room was small, dark and noisy. We were really ______.", {}),
    q("hesitant", "contextual_application", "When I asked if she wanted to join the trip, she paused, looked away and said, \"Maybe… I'm not sure.\" She seemed ______.", { accepted: ["unsure", "uncertain"] }),
    q("determined", "contextual_application", "Even after failing the driving test twice, he booked a third test that same afternoon. He was clearly ______ to get his licence.", {}),
    q("exhausted", "contextual_application", "After three nights of little sleep and two exams, Mia could barely keep her eyes open. She was completely ______.", { accepted: ["tired", "worn out"] }),
    q("reassured", "contextual_application", "I was worried about my mum's surgery, but the nurse explained every step and promised to call me. Her words left me ______.", { accepted: ["relieved", "comforted"] }),
    q("grateful", "contextual_application", "When our neighbour cooked dinner for us every night after the baby was born, we felt deeply ______.", { accepted: ["thankful"] }),
    q("embarrassed", "contextual_application", "I waved back at someone across the street, then realised they were waving at the person behind me. I felt so ______.", {}),
  ],
};

export const THEMES: ThemeDef[] = [EMOTIONS];
export const BOSSES: BossDef[] = [FORGOTTEN_GUARDIAN];

export const REGIONS: RegionDef[] = [
  { id: "forgotten-cavern", name: "遺忘洞窟", nameEn: "The Forgotten Cavern", subject: "新手", subjectEn: "Tutorial", themeId: "emotions", bossId: "forgotten-guardian", lore: "霧氣裡漂著被遺忘的情緒詞。把它們找回來，守衛才會讓路。", loreEn: "Forgotten feeling words drift in the mist. Bring them back and the guardian will let you pass.", available: true },
];

/* ------------------------------- the seven sins ------------------------------ */

/**
 * Kai's seven-sin world (docs/SEVEN_SINS.md): each sin is a vocabulary
 * collection, a region and, later, a boss. Order, characters and elements are
 * this project's own game setting, not a claim about any tradition. Words come
 * from the learner's own imported list, so no word list ships with the site.
 */
export interface SinDef {
  id: "pride" | "envy" | "wrath" | "sloth" | "greed" | "gluttony" | "lust";
  nameZh: string;
  nameEn: string;
  character: string;
  element: string;
  elementEn: string;
  /** Accent colour for the sin's medallion and frame. */
  color: string;
  topics: string;
  topicsEn: string;
}

export const SINS: SinDef[] = [
  { id: "pride", nameZh: "傲慢", nameEn: "Pride", character: "Lucifer", element: "光", elementEn: "Light", color: "#f2dc9b", topics: "自信、權威、判斷、論證", topicsEn: "confidence, authority, judgement, argument" },
  { id: "envy", nameZh: "嫉妒", nameEn: "Envy", character: "Leviathan", element: "水", elementEn: "Water", color: "#7fb6e0", topics: "比較、慾望、情緒、競爭", topicsEn: "comparison, desire, emotion, competition" },
  { id: "wrath", nameZh: "憤怒", nameEn: "Wrath", character: "Samael", element: "火", elementEn: "Fire", color: "#e8876a", topics: "衝突、批評、反抗、強烈情緒", topicsEn: "conflict, criticism, resistance, strong feelings" },
  { id: "sloth", nameZh: "怠惰", nameEn: "Sloth", character: "Belphegor", element: "土", elementEn: "Earth", color: "#b9a27a", topics: "惰性、效率、行動、習慣", topicsEn: "inertia, efficiency, action, habits" },
  { id: "greed", nameZh: "貪婪", nameEn: "Greed", character: "Mammon", element: "金屬", elementEn: "Metal", color: "#c9cfd6", topics: "財富、交易、資源、利益", topicsEn: "wealth, trade, resources, profit" },
  { id: "gluttony", nameZh: "暴食", nameEn: "Gluttony", character: "Beelzebub", element: "冰", elementEn: "Ice", color: "#a8e3ef", topics: "過量、食慾、消耗、滿足", topicsEn: "excess, appetite, consumption, satisfaction" },
  { id: "lust", nameZh: "色慾", nameEn: "Lust", character: "Asmodeus", element: "木", elementEn: "Wood", color: "#9fd39a", topics: "吸引力、感官、魅力、人際關係", topicsEn: "attraction, the senses, charm, relationships" },
];

export const sinById = (id: string) => SINS.find((x) => x.id === id);
/** The sin named by a sheet's character or sin column (Lucifer, pride, 傲慢 …). */
export const sinByName = (name: string) => {
  const n = name.trim().toLowerCase();
  return SINS.find((x) => [x.id, x.nameEn.toLowerCase(), x.nameZh, x.character.toLowerCase()].includes(n));
};

/** Re-test cards per round, and the suggested number per day (about five minutes). */
export const PLACEMENT_ROUND = 10;
export const PLACEMENT_DAILY = 20;
/** The sin boss gate from Kai's spec (§6.2), shown as progress until the sin bosses open. */
export const SIN_GATE = { collect: 10, level: 3, atLevel: 5 };


export const themeById = (id: string) => THEMES.find((t) => t.id === id);
export const bossById = (id: string) => BOSSES.find((b) => b.id === id);
export const themeCardId = (themeId: string, key: string) => `theme-${themeId}-${key}`;

/**
 * The Grammar Hall: English grammar for the English realm, B1–B2, chosen for what helps everyday writing
 * and IELTS Writing most. Each grammar point is a card with its own Lv.1–7 Leitner record, replayed from
 * the answers on record exactly like the Japanese workshop's grammar cards.
 * Every sentence here was written for Polyglot Lab. Questions are English only (English is learned in
 * English); the Chinese title and rule appear in the lesson, outside a question.
 */

export const EG_PREFIX = "eg:";
export const isEnglishGrammarId = (id: string) => id.startsWith(EG_PREFIX);

export type EgChapterId = "time" | "nouns" | "clauses" | "verbs" | "linking";

export interface EgChapter {
  id: EgChapterId;
  name: string;
  nameEn: string;
  lore: string;
  loreEn: string;
}

/**
 * choose: pick the option that fits the gap (a first check, never promotes);
 * type: type what fits the gap (application: the point used in a sentence);
 * fix: the highlighted part is wrong, type the correction (recall of the rule).
 */
export type EgItemKind = "choose" | "type" | "fix";

export interface EgItem {
  id: string;
  kind: EgItemKind;
  /** choose/type: a sentence with "___" for the gap; fix: the sentence with the mistake. */
  prompt: string;
  /** fix: the wrong words, exactly as they appear in the prompt. */
  wrong?: string;
  options?: string[];
  answer: string;
  /** Other answers that count as right (contractions, equally correct words). Compared case-insensitively. */
  accepted?: string[];
  /** Why, in English, shown after the answer. */
  explain: string;
}

export interface EgPoint {
  id: string;
  chapter: EgChapterId;
  title: string;
  titleEn: string;
  rule: string;
  ruleEn: string;
  example: string;
  items: EgItem[];
}

/** Shown as an option for "no article". */
export const NO_ARTICLE = "(no article)";

export const EG_CHAPTERS: EgChapter[] = [
  { id: "time", name: "時態之塔", nameEn: "The Tower of Time", lore: "同一件事，放在不同時間點，動詞就換一種樣子。", loreEn: "The same event at a different time takes a different verb form." },
  { id: "nouns", name: "冠詞迴廊", nameEn: "The Article Gallery", lore: "a、the，還是什麼都不加？看聽的人知不知道你在說哪一個。", loreEn: "a, the, or nothing? It depends on whether the listener knows which one you mean." },
  { id: "clauses", name: "子句之橋", nameEn: "The Bridge of Clauses", lore: "把兩個想法接成一句：說明是誰、是哪個，或如果……就……。", loreEn: "Join two ideas into one sentence: who, which one, or what happens if." },
  { id: "verbs", name: "動詞熔爐", nameEn: "The Verb Furnace", lore: "動詞後面接 -ing 還是 to？誰做的不重要時用被動，猜測時用情態動詞。", loreEn: "-ing or to after a verb, the passive when the doer doesn't matter, and modals for guesses." },
  { id: "linking", name: "連結之門", nameEn: "The Linking Gate", lore: "寫作最常用的轉折與因果連接詞，每個後面接的東西都不一樣。", loreEn: "The contrast and cause words writing uses most, and what each one is followed by." },
];

const P = (p: Omit<EgPoint, "id" | "items"> & { id: string; items: Omit<EgItem, "id">[] }): EgPoint => ({
  ...p,
  id: EG_PREFIX + p.id,
  items: p.items.map((it, i) => ({ ...it, id: `${p.id}-${i + 1}` })),
});

export const EG_POINTS: EgPoint[] = [
  /* ------------------------------- The Tower of Time ------------------------------- */
  P({
    id: "past-vs-perfect",
    chapter: "time",
    title: "過去式 vs 現在完成式",
    titleEn: "Past simple or present perfect",
    rule: "有明確結束的時間（yesterday、in 2019、last week）用過去式；談經驗或「現在的結果」、沒有結束時間時，用 have/has + 過去分詞。",
    ruleEn: "Use the past simple with a finished time (yesterday, in 2019, last week). Use the present perfect (have/has + past participle) for experience or a result now, with no finished time.",
    example: "I saw that film last week. / I've seen that film twice.",
    items: [
      { kind: "choose", prompt: "I ___ this film last weekend.", options: ["saw", "have seen", "see", "have saw"], answer: "saw", explain: "\"Last weekend\" is a finished time, so the past simple: saw." },
      { kind: "type", prompt: "She ___ (lose) her keys, so she can't open the door.", answer: "has lost", accepted: ["'s lost"], explain: "The result matters now (she can't open the door), so the present perfect: has lost." },
      { kind: "type", prompt: "We ___ (visit) Kyoto in 2019.", answer: "visited", explain: "\"In 2019\" is a finished time, so the past simple: visited." },
      { kind: "fix", prompt: "I have finished my homework an hour ago.", wrong: "have finished", answer: "finished", explain: "\"An hour ago\" is a finished time: use the past simple, not the present perfect." },
    ],
  }),
  P({
    id: "perfect-continuous",
    chapter: "time",
    title: "現在完成進行式與 for／since",
    titleEn: "Present perfect continuous with for and since",
    rule: "have/has been + -ing 表示從過去開始、到現在還在進行的動作。for 接一段時間，since 接起點。",
    ruleEn: "have/has been + -ing shows an activity that started in the past and is still going on. Use for + a length of time, since + a starting point.",
    example: "I've been learning Japanese for six months.",
    items: [
      { kind: "choose", prompt: "They have been waiting ___ nine o'clock.", options: ["since", "for", "from", "during"], answer: "since", explain: "Nine o'clock is a starting point, so since." },
      { kind: "type", prompt: "I ___ (learn) Japanese for six months.", answer: "have been learning", accepted: ["'ve been learning"], explain: "Started in the past and still going on: have been learning." },
      { kind: "type", prompt: "It has been raining ___ three hours.", answer: "for", explain: "Three hours is a length of time, so for." },
      { kind: "fix", prompt: "He is working here since 2022.", wrong: "is working", answer: "has been working", accepted: ["has worked", "'s been working"], explain: "With since, an activity still going on takes the present perfect (continuous), not the present continuous." },
    ],
  }),
  P({
    id: "past-perfect",
    chapter: "time",
    title: "過去完成式：更早的過去",
    titleEn: "Past perfect for the earlier past",
    rule: "兩件過去的事，先發生的那件用 had + 過去分詞。",
    ruleEn: "When two things happened in the past, use had + past participle for the one that happened first.",
    example: "When we arrived, the train had already left.",
    items: [
      { kind: "choose", prompt: "When we arrived at the platform, the train ___.", options: ["had already left", "has already left", "already leaves", "was already leave"], answer: "had already left", explain: "The train left before we arrived: the earlier past takes the past perfect." },
      { kind: "type", prompt: "She was nervous because she ___ (never / speak) in public before.", answer: "had never spoken", explain: "Before that moment in the past: had never spoken." },
      { kind: "type", prompt: "By the time the guests came, I ___ (cook) dinner.", answer: "had cooked", accepted: ["had already cooked", "'d cooked"], explain: "The cooking was finished before the guests came: had cooked." },
      { kind: "fix", prompt: "I didn't recognise him because he has grown a beard.", wrong: "has grown", answer: "had grown", accepted: ["'d grown"], explain: "The beard grew before the moment in the past: had grown, not has grown." },
    ],
  }),
  P({
    id: "future-forms",
    chapter: "time",
    title: "will、be going to、現在進行式",
    titleEn: "will, going to or the present continuous",
    rule: "已經決定的計畫、或從眼前跡象做的預測用 be going to；說話當下才決定、主動提議用 will；已經安排好時間地點的事用現在進行式。",
    ruleEn: "Use going to for plans and for predictions from what you can see now; will for decisions made while speaking and for offers; the present continuous for fixed arrangements.",
    example: "Look at those clouds. It's going to rain.",
    items: [
      { kind: "choose", prompt: "Look at those dark clouds. It ___ rain.", options: ["is going to", "will", "rains", "is raining"], answer: "is going to", explain: "A prediction from what you can see now: going to." },
      { kind: "type", prompt: "The phone is ringing. I ___ (answer) it!", answer: "will answer", accepted: ["'ll answer"], explain: "A decision made at the moment of speaking: will answer (I'll answer)." },
      { kind: "type", prompt: "I ___ (meet) my teacher at three tomorrow; it's in my calendar.", answer: "am meeting", accepted: ["'m meeting", "am going to meet", "'m going to meet"], explain: "A fixed arrangement with a time: the present continuous, am meeting." },
      { kind: "fix", prompt: "I will visit my grandmother this weekend; I've already bought the train ticket.", wrong: "will visit", answer: "am going to visit", accepted: ["am visiting", "'m going to visit", "'m visiting"], explain: "The plan was made before (the ticket is bought): going to or the present continuous, not will." },
    ],
  }),

  /* ------------------------------ The Article Gallery ------------------------------ */
  P({
    id: "a-the",
    chapter: "nouns",
    title: "a／an 還是 the",
    titleEn: "a/an or the",
    rule: "第一次提到、或是眾多中的一個用 a/an；聽的人知道是哪一個（前面提過、或只有一個）用 the。a/an 看的是開頭的「音」。",
    ruleEn: "Use a/an for one thing mentioned for the first time or one of many; use the when the listener knows which one (mentioned before, or there is only one). a or an depends on the first sound.",
    example: "I saw an owl. The owl was looking at me.",
    items: [
      { kind: "choose", prompt: "I saw an owl last night. ___ owl was sitting on our fence.", options: ["The", "An", "A", NO_ARTICLE], answer: "The", explain: "The owl was mentioned before, so the listener knows which one: the." },
      { kind: "type", prompt: "Can you close ___ door, please? It's cold in here.", answer: "the", explain: "Both people know which door (the one in this room): the." },
      { kind: "type", prompt: "Her aunt is ___ engineer at a small company.", answer: "an", explain: "One of many engineers, and \"engineer\" starts with a vowel sound: an." },
      { kind: "fix", prompt: "My little brother wants to be a astronaut.", wrong: "a astronaut", answer: "an astronaut", explain: "\"Astronaut\" starts with a vowel sound, so an." },
    ],
  }),
  P({
    id: "zero-article",
    chapter: "nouns",
    title: "泛指時不加冠詞",
    titleEn: "No article for things in general",
    rule: "泛指一般的事物時，複數名詞和不可數名詞前面不加冠詞：Dogs are loyal. Music helps me relax.",
    ruleEn: "When you talk about things in general, plural and uncountable nouns take no article: Dogs are loyal. Music helps me relax.",
    example: "Honesty is important in friendship.",
    items: [
      { kind: "choose", prompt: "___ honesty is important in friendship.", options: [NO_ARTICLE, "The", "A", "An"], answer: NO_ARTICLE, explain: "Honesty in general, and it is uncountable: no article." },
      { kind: "type", prompt: "Type the noun, with an article only if one is needed: ___ (water) boils at 100°C.", answer: "water", explain: "Water in general: no article." },
      { kind: "type", prompt: "Type the noun, with an article only if one is needed: I don't drink ___ (coffee) at night; it keeps me awake.", answer: "coffee", explain: "Coffee in general: no article." },
      { kind: "fix", prompt: "Children need the sleep to grow well.", wrong: "the sleep", answer: "sleep", explain: "Sleep in general is uncountable and takes no article." },
    ],
  }),
  P({
    id: "quantifiers",
    chapter: "nouns",
    title: "much／many、a few／a little",
    titleEn: "much, many, a few, a little",
    rule: "可數複數用 many、a few；不可數用 much、a little。a few／a little 是「有一些」，few／little 是「太少」。",
    ruleEn: "Use many and a few with countable plurals, much and a little with uncountable nouns. A few and a little mean some; few and little mean not enough.",
    example: "There were only a few people, so we had a little time to talk.",
    items: [
      { kind: "choose", prompt: "How ___ time do we have before the bus leaves?", options: ["much", "many", "few", "a few"], answer: "much", explain: "Time is uncountable here: how much." },
      { kind: "type", prompt: "There were only ___ (a few / a little) people at the station.", answer: "a few", explain: "People is a countable plural: a few." },
      { kind: "type", prompt: "Could I have ___ (a few / a little) milk in my tea?", answer: "a little", explain: "Milk is uncountable: a little." },
      { kind: "fix", prompt: "I don't have much friends in this city yet.", wrong: "much", answer: "many", explain: "Friends is a countable plural: many, not much." },
    ],
  }),

  /* ----------------------------- The Bridge of Clauses ----------------------------- */
  P({
    id: "relative-defining",
    chapter: "clauses",
    title: "限定關係子句：who／which／that／whose",
    titleEn: "Defining relative clauses",
    rule: "限定子句說明「是哪一個」：人用 who，物用 which，兩者都可用 that；表示「誰的」用 whose。不加逗號。",
    ruleEn: "A defining clause says which person or thing you mean: who for people, which for things, that for either, whose for possession. No commas.",
    example: "The woman who lives next door is a nurse.",
    items: [
      { kind: "choose", prompt: "The woman ___ lives next door is a nurse.", options: ["who", "which", "whose", "where"], answer: "who", explain: "A person: who." },
      { kind: "type", prompt: "This is the book ___ changed my mind about history.", answer: "that", accepted: ["which"], explain: "A thing, in a defining clause: that or which." },
      { kind: "type", prompt: "I have a friend ___ brother plays the violin.", answer: "whose", explain: "The brother belongs to the friend: whose." },
      { kind: "fix", prompt: "The bike who I bought last year is already broken.", wrong: "who", answer: "that", accepted: ["which"], explain: "A bike is a thing: that or which, not who." },
    ],
  }),
  P({
    id: "relative-nondefining",
    chapter: "clauses",
    title: "非限定關係子句：逗號、不用 that",
    titleEn: "Non-defining relative clauses",
    rule: "非限定子句只是補充資訊，前後加逗號；人用 who、物用 which，不能用 that。",
    ruleEn: "A non-defining clause adds extra information between commas. Use who or which, never that.",
    example: "My sister, who lives in Osaka, is visiting us.",
    items: [
      { kind: "choose", prompt: "My sister, ___ lives in Osaka, is visiting us next week.", options: ["who", "that", "which", "what"], answer: "who", explain: "Extra information about a person, between commas: who (never that)." },
      { kind: "type", prompt: "The Thames, ___ flows through London, is about 350 km long.", answer: "which", explain: "Extra information about a thing, between commas: which." },
      { kind: "type", prompt: "Mr Lee, ___ taught me maths, has just retired.", answer: "who", explain: "Extra information about a person, between commas: who." },
      { kind: "fix", prompt: "Our old car, that we sold last month, was twenty years old.", wrong: "that", answer: "which", explain: "Between commas, that is not used: which." },
    ],
  }),
  P({
    id: "conditional-real",
    chapter: "clauses",
    title: "真實條件句（零、第一條件句）",
    titleEn: "Real conditionals",
    rule: "可能發生的事：if + 現在式，主句用 will + 動詞；永遠成立的事兩邊都用現在式。if 子句裡不用 will。",
    ruleEn: "For a real possibility: if + present, will + verb. For something always true: present in both parts. Never use will in the if-clause.",
    example: "If it rains tomorrow, we'll stay at home.",
    items: [
      { kind: "choose", prompt: "If it ___ tomorrow, we'll stay at home.", options: ["rains", "will rain", "rained", "would rain"], answer: "rains", explain: "The if-clause takes the present, even about the future: rains." },
      { kind: "type", prompt: "If you heat ice, it ___ (melt).", answer: "melts", explain: "Always true: present in both parts, melts." },
      { kind: "type", prompt: "If she ___ (study) tonight, she will pass the test.", answer: "studies", explain: "The if-clause takes the present: studies." },
      { kind: "fix", prompt: "If you will need help, call me.", wrong: "will need", answer: "need", explain: "No will in the if-clause: if you need." },
    ],
  }),
  P({
    id: "conditional-unreal",
    chapter: "clauses",
    title: "假設條件句（第二、第三條件句）",
    titleEn: "Unreal conditionals",
    rule: "想像的現在或未來：if + 過去式，主句 would + 動詞。想像的過去：if + had + 過去分詞，主句 would have + 過去分詞。",
    ruleEn: "For an imaginary present or future: if + past, would + verb. For an imaginary past: if + had + past participle, would have + past participle.",
    example: "If I had more time, I would learn to paint.",
    items: [
      { kind: "choose", prompt: "If I ___ a bird, I would fly over the sea.", options: ["were", "am", "will be", "had been"], answer: "were", explain: "Imaginary present: if + past (were)." },
      { kind: "type", prompt: "If I had more free time, I ___ (learn) to paint.", answer: "would learn", accepted: ["'d learn"], explain: "Imaginary present, the result: would learn." },
      { kind: "type", prompt: "If we ___ (leave) earlier, we wouldn't have missed the bus.", answer: "had left", accepted: ["'d left"], explain: "Imaginary past: if + had + past participle, had left." },
      { kind: "fix", prompt: "If I would know her number, I would call her.", wrong: "would know", answer: "knew", explain: "No would in the if-clause: if + past, knew." },
    ],
  }),

  /* ------------------------------- The Verb Furnace ------------------------------- */
  P({
    id: "gerund-infinitive",
    chapter: "verbs",
    title: "動名詞還是不定詞",
    titleEn: "-ing or to + verb",
    rule: "有些動詞後接 -ing（enjoy、avoid、finish、mind），有些接 to + 動詞（decide、hope、plan、want）。介系詞後面一律接 -ing。",
    ruleEn: "Some verbs take -ing (enjoy, avoid, finish, mind); others take to + verb (decide, hope, plan, want). After a preposition, always -ing.",
    example: "I enjoy walking, so I decided to walk to work.",
    items: [
      { kind: "choose", prompt: "I enjoy ___ in the rain.", options: ["walking", "to walk", "walk", "walked"], answer: "walking", explain: "Enjoy is followed by -ing: walking." },
      { kind: "type", prompt: "They decided ___ (take) the early train.", answer: "to take", explain: "Decide is followed by to + verb: to take." },
      { kind: "type", prompt: "She is interested in ___ (learn) Korean.", answer: "learning", explain: "After a preposition (in), always -ing: learning." },
      { kind: "fix", prompt: "Would you mind to open the window?", wrong: "to open", answer: "opening", explain: "Mind is followed by -ing: opening." },
    ],
  }),
  P({
    id: "passive",
    chapter: "verbs",
    title: "被動語態",
    titleEn: "The passive",
    rule: "動作比「誰做的」更重要時用被動：be + 過去分詞。只有在有用時才加 by + 人。",
    ruleEn: "Use the passive (be + past participle) when the action matters more than who did it. Add by + the doer only when it is useful.",
    example: "This bridge was built in 1890.",
    items: [
      { kind: "choose", prompt: "This bridge ___ in 1890.", options: ["was built", "built", "is building", "has built"], answer: "was built", explain: "The bridge didn't build anything; it was built: past passive." },
      { kind: "type", prompt: "English ___ (speak) in many countries.", answer: "is spoken", explain: "Present passive: is spoken." },
      { kind: "type", prompt: "The results ___ (announce) tomorrow morning.", answer: "will be announced", accepted: ["are going to be announced"], explain: "Future passive: will be announced." },
      { kind: "fix", prompt: "The letters were deliver this morning.", wrong: "were deliver", answer: "were delivered", explain: "The passive needs the past participle: were delivered." },
    ],
  }),
  P({
    id: "modals-deduction",
    chapter: "verbs",
    title: "推測用的情態動詞",
    titleEn: "Modals for guessing",
    rule: "must ＝確定是真的；might／may／could ＝有可能；can't ＝確定不是真的。",
    ruleEn: "must = I'm sure it's true; might, may or could = it's possible; can't = I'm sure it isn't true.",
    example: "She's been working all day. She must be tired.",
    items: [
      { kind: "choose", prompt: "She's been working all day. She ___ be tired.", options: ["must", "can't", "mustn't", "should"], answer: "must", explain: "You're sure from the evidence: must." },
      { kind: "type", prompt: "That ___ (can / can't) be Tom; he's in Canada this week.", answer: "can't", accepted: ["cannot", "can not"], explain: "You're sure it isn't true: can't." },
      { kind: "type", prompt: "Take an umbrella. It ___ (might / must) rain later, but I'm not sure.", answer: "might", explain: "Only possible, not sure: might." },
      { kind: "fix", prompt: "He can't be at home: the lights are on and his car is outside.", wrong: "can't", answer: "must", explain: "The evidence says he is there, so you're sure it's true: must." },
    ],
  }),

  /* -------------------------------- The Linking Gate -------------------------------- */
  P({
    id: "contrast",
    chapter: "linking",
    title: "轉折：although／despite／however",
    titleEn: "Contrast: although, despite, however",
    rule: "although 後面接完整子句；despite／in spite of 後面接名詞或 -ing；however 放在新句子開頭，後面加逗號。",
    ruleEn: "although + a clause; despite or in spite of + a noun or -ing; however starts a new sentence and is followed by a comma.",
    example: "Although it rained, we went out. Despite the rain, we went out.",
    items: [
      { kind: "choose", prompt: "___ the rain, the match went ahead.", options: ["Despite", "Although", "However", "Even"], answer: "Despite", explain: "Followed by a noun (the rain): despite." },
      { kind: "type", prompt: "___ (Although / Despite) she was tired, she finished the essay.", answer: "although", explain: "Followed by a clause (she was tired): although." },
      { kind: "type", prompt: "The plan was cheap. ___, it took far too long. (However / Although)", answer: "however", explain: "Starting a new sentence, before a comma: however." },
      { kind: "fix", prompt: "Despite he was ill, he went to work.", wrong: "Despite", answer: "although", accepted: ["even though", "though"], explain: "Followed by a clause (he was ill): although, not despite." },
    ],
  }),
  P({
    id: "cause-result",
    chapter: "linking",
    title: "因果：because／because of／so／therefore",
    titleEn: "Cause and result",
    rule: "because 接子句；because of／due to 接名詞；so 連接兩個子句表示結果；therefore 放在表示結果的新句子開頭，通常加逗號。",
    ruleEn: "because + a clause; because of or due to + a noun; so joins two clauses (the result); therefore starts a result sentence, usually with a comma.",
    example: "The flight was delayed because of the storm, so we waited.",
    items: [
      { kind: "choose", prompt: "The flight was delayed ___ the storm.", options: ["because of", "because", "so", "therefore"], answer: "because of", explain: "Followed by a noun (the storm): because of." },
      { kind: "type", prompt: "I was hungry, ___ I made a sandwich. (so / because)", answer: "so", explain: "The second part is the result: so." },
      { kind: "type", prompt: "Prices rose sharply. ___, many people bought less. (Therefore / Because)", answer: "therefore", explain: "A new sentence giving the result, before a comma: therefore." },
      { kind: "fix", prompt: "We stayed inside because of it was very cold.", wrong: "because of", answer: "because", explain: "Followed by a clause (it was very cold): because, not because of." },
    ],
  }),
];

export const egPoint = (id: string) => EG_POINTS.find((p) => p.id === id || p.id === EG_PREFIX + id);
export const egItem = (itemId: string) => {
  for (const p of EG_POINTS) {
    const it = p.items.find((x) => x.id === itemId);
    if (it) return { point: p, item: it };
  }
  return undefined;
};
export const EG_ROUND = 6;

/**
 * The Schema Workshop's image schemas (Kai, 2026-12-08: "learning is compression and recall"). A small word
 * like "together" or "up" carries one physical picture; most phrases built on it extend that picture. Learn
 * the picture once and new phrases become guessable instead of memorised. Each schema is a core picture, a
 * one-line rule, and 6–8 everyday phrases, each with an English definition, an example that contains the
 * phrase exactly (the training questions cut it out of the sentence), and a note on how the picture maps
 * to the meaning.
 *
 * Written for Polyglot Lab. Everything a quiz shows is English; `zh` is for the card book only.
 */

export interface SchemaPhrase {
  key: string;
  phrase: string;
  definition: string;
  example: string;
  /** How the schema's picture turns into this meaning. */
  link: string;
  zh: string;
}

export interface Schema {
  id: string;
  /** The particle itself: TOGETHER, UP… */
  word: string;
  /** The picture, in one line. */
  picture: string;
  rule: string;
  zh: { picture: string; rule: string };
  /** The first two phrases are the worked examples; the rest are guessed from the picture. */
  phrases: SchemaPhrase[];
}

export const SCHEMA_PREFIX = "schema-";
export const schemaTheme = (s: Schema) => `${SCHEMA_PREFIX}${s.id}`;
export const schemaCardId = (s: Schema, p: SchemaPhrase) => `${SCHEMA_PREFIX}${s.id}-${p.key}`;
/** Phrases shown as worked examples before any guessing. */
export const WORKED = 2;
/** New phrases per session: cognitive load stays low. */
export const NEW_PER_SESSION = 4;

const P = (key: string, phrase: string, definition: string, example: string, link: string, zh: string): SchemaPhrase => ({ key, phrase, definition, example, link, zh });

export const SCHEMAS: Schema[] = [
  {
    id: "together",
    word: "TOGETHER",
    picture: "Separate pieces move in and join into one whole.",
    rule: "Things that were apart become one thing.",
    zh: { picture: "分散的零件靠攏，拼成一個整體。", rule: "原本分開的東西，變成一個。" },
    phrases: [
      P("put", "put together", "to make something by joining parts or collecting things", "Can you put together a list of what we need for the trip?", "Items placed side by side until they form one list, one meal, one set of slides.", "組裝；整理出（清單、簡報）"),
      P("get", "get together", "to meet socially", "Let's get together for lunch on Friday.", "People who are apart arrive in one place, one group.", "聚會、見面"),
      P("pull", "pull together", "to work hard as a group to deal with a problem", "Everyone had to pull together after the storm.", "Many people pull in the same direction, so the group acts as one.", "齊心協力"),
      P("piece", "piece together", "to understand something by connecting small bits of information", "The detective tried to piece together what happened that night.", "Facts are puzzle pieces; join them and the whole picture appears.", "拼湊出（真相）"),
      P("two", "put two and two together", "to guess the truth from the things you notice", "When she saw the balloons and the cake, she put two and two together.", "Two small clues joined make one clear answer.", "推斷出來、想通了"),
      P("bring", "bring together", "to make people or things meet or join", "The festival will bring together artists from twenty countries.", "Someone carries the separate parts into one place.", "使聚集、結合"),
      P("yourself", "put yourself together", "to become calm and tidy again after being upset", "Take a minute to put yourself together before the meeting.", "When you are upset you feel in pieces; this joins you back into one.", "振作、整理好自己"),
      P("look", "look put together", "to look neat, well dressed and organised", "You always look put together, even on Monday mornings.", "Every part of how you look fits into one tidy whole.", "看起來整齊得體"),
    ],
  },
  {
    id: "up",
    word: "UP",
    picture: "Something rises toward the top: higher, more, and finally full.",
    rule: "Up means more, or all the way to the end.",
    zh: { picture: "往上升到頂：更多、更高，最後滿了。", rule: "UP＝更多，或一路做到完。" },
    phrases: [
      P("turn", "turn up", "to make a sound or heat stronger", "Can you turn up the heater? It's freezing in here.", "Turning the dial moves the level higher: more sound, more heat.", "調高（音量、溫度）"),
      P("clean", "clean up", "to make a place completely clean and tidy", "Let's clean up before the guests arrive.", "Cleaning all the way to the end, until nothing is left to do.", "打掃乾淨"),
      P("use", "use up", "to use all of something so none is left", "Please don't use up all the hot water.", "Using it to the very end: the amount is finished.", "用完"),
      P("speak", "speak up", "to talk louder, or to say what you think", "Please speak up, we can't hear you at the back.", "Your voice goes up: louder, and more noticed.", "大聲點說；說出意見"),
      P("show", "show up", "to arrive or appear somewhere", "He didn't show up until ten o'clock.", "Coming up into view, where people can see you.", "出現、到場"),
      P("come", "come up with", "to think of an idea or a plan", "We need to come up with a name for our team.", "An idea rises up from the back of your mind to the surface.", "想出（點子）"),
      P("cheer", "cheer up", "to become happier, or to make someone happier", "This song always helps me cheer up.", "Happy is up, sad is down: your mood rises.", "振作、高興起來"),
      P("give", "give up", "to stop trying to do something", "Don't give up, you're nearly there.", "Up as finished: you end the effort completely.", "放棄"),
    ],
  },
  {
    id: "out",
    word: "OUT",
    picture: "Something leaves the inside of a box and is now outside.",
    rule: "Out means it appears, it becomes known, or it is gone.",
    zh: { picture: "東西從盒子裡出來，到了外面。", rule: "OUT＝冒出來、被知道，或沒了。" },
    phrases: [
      P("find", "find out", "to discover a fact or information", "I need to find out when the last train leaves.", "The fact was hidden inside; now it is out where you can see it.", "查出、發現"),
      P("run", "run out of", "to have none of something left", "Our printer is about to run out of ink.", "The ink keeps leaving the box until the box is empty.", "用光"),
      P("figure", "figure out", "to understand or solve something after thinking", "I can't figure out how this app works.", "The answer is locked inside the problem; thinking brings it out.", "弄懂、想出解法"),
      P("stand", "stand out", "to be very easy to notice", "Her bright yellow coat made her stand out in the crowd.", "One thing sticks out beyond the rest, so eyes go to it.", "顯眼、突出"),
      P("work", "work out", "to calculate or find the answer to something", "Can you work out how much we each owe?", "Working on the numbers until the answer comes out.", "算出、解決"),
      P("sort", "sort out", "to deal with a problem or organise something", "I'll sort out the tickets tonight.", "Sorting the mess until the problem is out of the way.", "處理好、整理好"),
      P("point", "point out", "to tell someone about something they had not noticed", "She was kind enough to point out my mistake.", "Your finger brings the hidden thing out into view.", "指出"),
      P("leave", "leave out", "to not include something or someone", "Don't leave out the small details.", "It stays outside the box: not part of what is inside.", "遺漏、不包括"),
    ],
  },
  {
    id: "off",
    word: "OFF",
    picture: "Something was touching a surface or connected, and now it comes away.",
    rule: "Off breaks the contact: it leaves, it starts away, or it stops.",
    zh: { picture: "原本貼著、連著，現在脫離了。", rule: "OFF＝斷開：離開、出發，或停止。" },
    phrases: [
      P("turn", "turn off", "to stop a machine or light by using a switch", "Please turn off the lights when you leave.", "The power is cut away from the machine, so it stops.", "關掉（電器）"),
      P("take", "take off", "(of a plane) to leave the ground and start flying", "The plane will take off in ten minutes.", "The wheels come away from the ground.", "起飛"),
      P("call", "call off", "to cancel an event that was planned", "They had to call off the match because of the rain.", "The event is cut away from the calendar.", "取消"),
      P("set", "set off", "to start a journey", "We set off at sunrise to beat the traffic.", "You move away from your starting point.", "出發"),
      P("put", "put off", "to delay doing something until later", "Stop trying to put off your homework.", "The task is pushed away from now, to some later time.", "拖延、延後"),
      P("drop", "drop off", "to take someone or something to a place and leave them there", "I'll drop off the kids at school on my way to work.", "The passenger comes away from the car at the door.", "順路放下（人、東西）"),
      P("show", "show off", "to try to make people notice how good you are", "He likes to show off his new skateboard tricks.", "You set yourself apart from the others so everyone looks at you.", "炫耀"),
      P("pay", "pay off", "(of hard work) to bring good results later", "All that practice will pay off on the day of the test.", "The result finally comes away from the effort, like a prize breaking loose.", "有回報、值得"),
    ],
  },
  {
    id: "down",
    word: "DOWN",
    picture: "Something moves downward and settles on the ground.",
    rule: "Down means less, fixed in place, or stopped.",
    zh: { picture: "往下移動，落到地面。", rule: "DOWN＝變少、固定下來，或停住。" },
    phrases: [
      P("write", "write down", "to write something on paper so you keep it", "Write down the address so you don't forget it.", "The words go down onto the paper and stay fixed there.", "寫下來"),
      P("calm", "calm down", "to become less excited, angry or upset", "Take a deep breath and calm down.", "Your feelings come down to a lower level.", "冷靜下來"),
      P("slow", "slow down", "to go or do something more slowly", "Slow down, the road is icy.", "Speed goes down: less of it.", "放慢"),
      P("turn", "turn down", "to say no to an offer or request", "She decided to turn down the job offer.", "The offer is pushed down, out of play.", "拒絕"),
      P("break", "break down", "(of a machine or car) to stop working", "Our old car might break down on the way.", "The machine falls down and stops, like a runner who collapses.", "故障、拋錨"),
      P("cut", "cut down on", "to use or do less of something", "I'm trying to cut down on sugar.", "Cutting the amount down to a smaller size.", "減少（攝取、使用）"),
      P("let", "let down", "to disappoint someone who trusted you", "I don't want to let down the people who believe in me.", "They were held up by your promise; you let them drop.", "讓人失望"),
      P("settle", "settle down", "to start living a calm life in one place", "After years of travel, he wants to settle down in a small town.", "Like dust that finally sinks and stays in one place.", "安定下來"),
    ],
  },
  {
    id: "over",
    word: "OVER",
    picture: "Something travels in an arc, up and across, from one side to the other.",
    rule: "Over goes across, covers the whole thing, or moves from one side to the other.",
    zh: { picture: "畫一道弧線，從這一邊越過去到另一邊。", rule: "OVER＝越過、整個看過，或從一方到另一方。" },
    phrases: [
      P("hand", "hand over", "to give something to someone, often because they ask for it", "Please hand over your tickets at the gate.", "The ticket travels across from your hand to theirs.", "交出、移交"),
      P("turn", "turn over", "to move something so the other side faces up", "Turn over the card to see the answer.", "The card rolls in an arc to its other side.", "翻過來"),
      P("go", "go over", "to check something carefully from start to end", "Let's go over the answers together.", "Your eyes travel across the whole thing, covering every part.", "仔細檢查、複習"),
      P("look", "look over", "to examine something quickly", "Could you look over my email before I send it?", "A quick look that passes across the whole page.", "看一遍、過目"),
      P("think", "think over", "to consider something carefully before deciding", "Take the weekend to think over our offer.", "Your mind moves around the whole idea, all sides of it.", "仔細考慮"),
      P("get", "get over", "to recover from an illness or a bad experience", "It took her weeks to get over the flu.", "The illness is a wall; you climb over it to the other side.", "（從病痛、難過中）恢復"),
      P("take", "take over", "to take control of something from someone else", "A new manager will take over next month.", "Control passes across from one person to another.", "接管"),
      P("come", "come over", "to visit someone at their home", "Why don't you come over for dinner on Saturday?", "You travel across the distance from your place to theirs.", "過來（家裡）坐坐"),
    ],
  },
  {
    id: "through",
    word: "THROUGH",
    picture: "Something goes in one side, travels all the way inside, and comes out the other side.",
    rule: "Through goes from start to finish, even when the middle is hard.",
    zh: { picture: "從一頭進去，一路穿過裡面，從另一頭出來。", rule: "THROUGH＝從頭到尾，就算中間很難。" },
    phrases: [
      P("read", "read through", "to read something from the beginning to the end", "Read through the instructions before you start.", "Your eyes enter at the first line and leave at the last.", "從頭讀到尾"),
      P("go", "go through", "to experience something difficult", "She had to go through a lot to get where she is.", "A hard time is a tunnel; you walk all the way through it.", "經歷（困難）"),
      P("get", "get through", "to manage to finish or survive something difficult", "We'll get through this week together.", "Reaching the far end of the tunnel and coming out.", "撐過、完成"),
      P("see", "see through", "to understand that something is not true", "Her mum could see through her excuse.", "The excuse is like glass: you look through it to the truth behind.", "看穿"),
      P("talk", "talk through", "to explain or discuss something step by step", "Let's talk through the plan once more.", "Talking from the first step to the last, nothing skipped.", "逐步說明、討論"),
      P("follow", "follow through", "to finish something you have started or promised", "It's easy to make a plan; it's harder to follow through.", "Keep moving until you come out at the end.", "貫徹到底"),
      P("fall", "fall through", "(of a plan) to fail to happen", "Our holiday plans might fall through if the flights are cancelled.", "The plan drops through a hole instead of reaching the far side.", "（計畫）落空"),
      P("pull", "pull through", "to recover from a serious illness or a very hard time", "The vet says the puppy will pull through.", "Pulled all the way through the danger and out the other side.", "（從重病、難關中）挺過來"),
    ],
  },
  {
    id: "on",
    word: "ON",
    picture: "Something touches a surface and stays there.",
    rule: "On means attached, switched on, or continuing.",
    zh: { picture: "東西貼在表面上，持續貼著。", rule: "ON＝附著、開著，或持續下去。" },
    phrases: [
      P("turn", "turn on", "to start a machine or light by using a switch", "Can you turn on the radio?", "The power connects to the machine, so it starts.", "打開（電器）"),
      P("try", "try on", "to put on clothes to see if they fit", "Can I try on these shoes in a bigger size?", "The clothes go onto your body for a moment.", "試穿"),
      P("carry", "carry on", "to continue doing something", "Carry on, I'm listening.", "Staying on the same road, moving forward.", "繼續"),
      P("hold", "hold on", "to wait for a short time", "Hold on, I'll get my coat.", "Keep your hand on the rail: stay where you are a moment.", "等一下"),
      P("keep", "keep on", "to continue doing something again and again", "If you keep on practising, it gets easier.", "Your effort stays on, without a break.", "一直、持續做"),
      P("count", "count on", "to trust someone to help you", "You can count on me for anything.", "Your weight rests on that person, like on a strong floor.", "依靠、指望"),
      P("move", "move on", "to go to the next thing or stop thinking about the past", "Let's move on to the next question.", "Continuing along the road to the next stop.", "繼續往下、放下過去"),
      P("catch", "catch on", "to become popular", "The new game quickly began to catch on at school.", "The idea sticks onto more and more people.", "流行起來"),
    ],
  },
];

export const schemaById = (id: string | null | undefined) => SCHEMAS.find((s) => s.id === id);

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** The schema phrase this text is, if it is one: the word mailbox files it under its schema. */
export function findSchemaPhrase(text: string): { schema: Schema; phrase: SchemaPhrase } | undefined {
  const t = norm(text);
  for (const schema of SCHEMAS) for (const phrase of schema.phrases) if (norm(phrase.phrase) === t) return { schema, phrase };
  return undefined;
}

/** The schema a phrase that isn't listed probably uses: its particle as one of its words. */
export function guessSchema(text: string): Schema | undefined {
  const words = norm(text).split(" ");
  if (words.length < 2) return undefined;
  return SCHEMAS.find((s) => words.slice(1).includes(s.id));
}

/**
 * Three wrong meanings for guessing a phrase from its picture. Same verb, other particle first ("turn up"
 * against "turn off", "turn down"): only the picture tells them apart.
 */
export function predictOptions(schema: Schema, phrase: SchemaPhrase, random: () => number = Math.random): string[] {
  const verb = phrase.phrase.split(" ")[0];
  const others = SCHEMAS.filter((s) => s.id !== schema.id).flatMap((s) => s.phrases);
  const shuffle = <T,>(xs: T[]) => xs.map((x) => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const same = shuffle(others.filter((p) => p.phrase.split(" ")[0] === verb));
  const rest = shuffle(others.filter((p) => p.phrase.split(" ")[0] !== verb));
  const wrong: string[] = [];
  for (const p of [...same, ...rest]) {
    if (wrong.length === 3) break;
    if (p.definition !== phrase.definition && !wrong.includes(p.definition)) wrong.push(p.definition);
  }
  return shuffle([phrase.definition, ...wrong]);
}

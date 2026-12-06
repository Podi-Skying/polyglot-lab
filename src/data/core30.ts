/**
 * The Core 30: the ten space words (prepositions) and twenty all-purpose verbs that carry most of
 * everyday English. Kai asked (2026-12-06) to rebuild English teaching on how native speakers see
 * these words: as pictures of space and movement, not as translations. Every word has one core
 * picture, a ladder from the concrete use to the abstract ones (the same picture stretched), the
 * chunks people actually say, and the traps learners fall into.
 *
 * The approach follows cognitive linguistics: a preposition or light verb has one central image
 * (an "image schema") and its other meanings extend from it (Lakoff 1987; Tyler & Evans, The
 * Semantics of English Prepositions, 2003; Lindstromberg, English Prepositions Explained, 2010).
 * Teaching the image first helps learners use the extended meanings (Boers & Lindstromberg 2008).
 *
 * All sentences are original. Quiz items list their own wrong options, chosen so only one answer
 * is natural; tests check that every answer and option is consistent.
 */

export type CoreKind = "space" | "verb";

export interface Rung {
  en: string;
  zh: string;
}

/** A gap sentence: "___" is the blank; `a` is the only natural answer, `d` the wrong options. */
export interface Gap {
  s: string;
  a: string;
  d: string[];
}

/** A trap: pick the natural sentence, or what a fixed phrase means. */
export type Trap =
  | { kind: "natural"; bad: string; good: string; why: string; zh: string }
  | { kind: "meaning"; s: string; a: string; d: string[]; why: string; zh: string };

export interface CoreWord {
  id: string;
  kind: CoreKind;
  /** The core picture in one line, in English (used in quizzes) and Chinese (the card). */
  core: string;
  coreZh: string;
  /** From the concrete use to the abstract ones: the same picture, stretched. */
  ladder: Rung[];
  chunks: string[];
  traps: Trap[];
  gaps: Gap[];
  /** Words it's easily mixed up with: they come up together in practice. */
  pair: string[];
  /** A one-line contrast with its pair, for the card. */
  contrast?: Rung;
}

const r = (en: string, zh: string): Rung => ({ en, zh });
const g = (s: string, a: string, d: string[]): Gap => ({ s, a, d });
const nat = (bad: string, good: string, why: string, zh: string): Trap => ({ kind: "natural", bad, good, why, zh });
const mean = (s: string, a: string, d: string[], why: string, zh: string): Trap => ({ kind: "meaning", s, a, d, why, zh });

export const CORE30: CoreWord[] = [
  // ——— Space words ———
  {
    id: "in",
    kind: "space",
    core: "Inside a space with edges: a box, a room, a city, a month.",
    coreZh: "在有邊界的空間「裡面」：盒子、房間、城市、月份都是容器。",
    ladder: [r("The keys are in the box.", "鑰匙在盒子裡。"), r("She lives in Hobart.", "城市也是一個有邊界的空間。"), r("I'll see you in July.", "月份是一段「時間容器」。"), r("He's in big trouble.", "狀態也是容器：人掉進麻煩裡。")],
    chunks: ["in time", "in a hurry", "in charge of", "in the end"],
    traps: [nat("I'll call you in Monday.", "I'll call you on Monday.", "Months and years are containers (in July); a single day sits on the calendar (on Monday).", "月份、年份是容器用 in；某一天是貼在日曆上的一格，用 on。")],
    gaps: [g("There's some milk left ___ the bottle.", "in", ["on", "at", "to"]), g("I was born ___ 1998.", "in", ["on", "at", "to"]), g("She's ___ the shower right now.", "in", ["on", "at", "to"]), g("He's ___ big trouble.", "in", ["on", "at", "to"])],
    pair: ["on", "at"],
    contrast: r("in = inside the edges · at = one point on the map · on = touching a surface", "in 在邊界裡 · at 地圖上的一個點 · on 貼著表面"),
  },
  {
    id: "on",
    kind: "space",
    core: "Touching a surface and held up by it: on the table, on the wall, on Monday.",
    coreZh: "「接觸表面」並靠它支撐：桌面、牆面、日曆上的某一天。",
    ladder: [r("Your cup is on the table.", "杯子貼著桌面。"), r("There's a map on the wall.", "不一定在上方，貼著牆面也是 on。"), r("See you on Friday.", "某一天是日曆上的一格。"), r("It depends on the weather.", "靠在某個東西上：取決於天氣。")],
    chunks: ["on time", "on my way", "on the phone", "depend on"],
    traps: [
      mean("The waiter says: \"The dessert is on the house.\"", "It's free: the restaurant pays.", ["It's served on the roof.", "It costs extra.", "You eat it at home."], "\"On the house\" means the restaurant pays for it: the cost rests on the house.", "on the house＝店家請客（費用壓在店家身上），不是屋頂。"),
      nat("I'll get on the taxi.", "I'll get in the taxi.", "Use on for vehicles you can stand and walk around in (on the bus, on the plane); in for cars and taxis.", "能站著走動的交通工具用 on（公車、飛機）；轎車、計程車要彎腰鑽進去，用 in。"),
    ],
    gaps: [g("Your phone is ___ the table.", "on", ["in", "at", "to"]), g("My birthday is ___ Saturday.", "on", ["in", "at", "to"]), g("Sorry, I'm ___ the phone.", "on", ["in", "at", "to"]), g("It depends ___ the weather.", "on", ["in", "at", "to"])],
    pair: ["in", "at"],
  },
  {
    id: "at",
    kind: "space",
    core: "One point on the map: zoom out until the place is a single dot. at the station, at 7 pm.",
    coreZh: "地圖上的「一個點」：把地點縮成一個點，不管裡面長怎樣。at the station、at 7 pm。",
    ladder: [r("Meet me at the station.", "車站是地圖上的一個點。"), r("The film starts at 7.", "時鐘上的一個點。"), r("She's at work.", "在「工作」這個活動的地點。"), r("He's good at chess.", "瞄準一個點：擅長某件事。")],
    chunks: ["at the moment", "at first", "at least", "good at"],
    traps: [nat("I'm good in English.", "I'm good at English.", "A skill is a target you aim at: good at English, good at cooking.", "能力是一個瞄準點：good at，不是 good in。")],
    gaps: [g("The meeting is ___ 3 o'clock.", "at", ["in", "on", "to"]), g("I'll wait for you ___ the bus stop.", "at", ["in", "on", "to"]), g("She's really good ___ maths.", "at", ["in", "on", "to"]), g("Don't laugh ___ me!", "at", ["in", "on", "to"])],
    pair: ["in", "on"],
    contrast: r("at the cinema = there for the film · in the cinema = inside the building", "at the cinema 去看電影這個點 · in the cinema 在建築物裡面"),
  },
  {
    id: "to",
    kind: "space",
    core: "An arrow that reaches its end point: go to the beach, give it to her, 9 to 5.",
    coreZh: "「抵達終點的箭頭」：從這裡指向目標，而且碰到它。",
    ladder: [r("Let's go to the beach.", "人往海灘移動並抵達。"), r("Give it to her.", "東西沿著箭頭到她手上。"), r("We're open from 9 to 5.", "時間的終點。"), r("It's up to you.", "決定權的箭頭指向你：由你決定。")],
    chunks: ["go to bed", "talk to", "listen to", "up to you"],
    traps: [
      nat("I'll go to home now.", "I'll go home now.", "Home already means 'to my home', like here and there: go home, go there.", "home 本身就是方向（像 here、there），不加 to。"),
      nat("We arrived to Hobart late.", "We arrived in Hobart late.", "Arrive is about being there, not the arrow: arrive in a city, arrive at a building.", "arrive 強調「已經在那裡」：城市用 in，地點用 at，不用 to。"),
    ],
    gaps: [g("I walk ___ work every day.", "to", ["at", "in", "for"]), g("Please send the email ___ the manager.", "to", ["at", "in", "on"]), g("She explained the rule ___ me.", "to", ["at", "in", "on"]), g("Turn ___ page 20.", "to", ["at", "in", "on"])],
    pair: ["for", "from"],
    contrast: r("to = the arrow reaches the target · for = facing the target", "to 箭頭碰到目標 · for 面向目標"),
  },
  {
    id: "from",
    kind: "space",
    core: "An arrow leaving its starting point: from Taiwan, from 9 am, a message from Kai.",
    coreZh: "「從起點出發的箭頭」：出身、起點、來源。",
    ladder: [r("I'm from Taiwan.", "我的起點是台灣。"), r("I got a message from my boss.", "訊息從老闆那裡出發。"), r("The café is open from 7.", "時間的起點。"), r("Cheese is made from milk.", "原料是起點，變成了別的東西。")],
    chunks: ["from now on", "from time to time", "far from", "different from"],
    traps: [nat("From now, I'll study every day.", "From now on, I'll study every day.", "'From now on' is one chunk: start now and keep going (on = continue).", "from now on 是一個組塊：從現在開始並持續（on＝繼續）。")],
    gaps: [g("I got a letter ___ my grandmother.", "from", ["at", "in", "on"]), g("The flight ___ Sydney lands at 6.", "from", ["at", "on", "with"]), g("Cheese is made ___ milk.", "from", ["at", "on", "to"]), g("Where are you ___?", "from", ["on", "for", "with"])],
    pair: ["to", "for"],
  },
  {
    id: "for",
    kind: "space",
    core: "Facing a target ahead: the person who gets it, the goal you head for, the time it covers.",
    coreZh: "「面向前方的目標」（古英文 for＝前方）：給誰、朝哪去、持續多久、支持誰。",
    ladder: [r("This is for you.", "禮物面向你：給你的。"), r("We left for the airport at 6.", "出發時面向機場（還沒到）。"), r("I've lived here for two years.", "動作覆蓋一段時間。"), r("I'm for Plan B.", "站在 Plan B 前面支持它。")],
    chunks: ["for example", "for now", "look for", "wait for"],
    traps: [
      nat("I've lived here since two years.", "I've lived here for two years.", "for + a length of time (for two years); since + a starting point (since 2024).", "for 加一段時間長度；since 加起點（since 2024）。"),
      nat("We left to the airport at 6.", "We left for the airport at 6.", "Leave is about starting out, so you face the goal: leave for. 'To' needs a verb that arrives, like go or drive.", "leave 是出發，只是面向目標：leave for；要用 to 得配 go、drive 這種會抵達的動詞。"),
    ],
    gaps: [g("I'm waiting ___ the bus.", "for", ["to", "at", "from"]), g("She bought a cake ___ her mum.", "for", ["to", "at", "on"]), g("We've been here ___ an hour.", "for", ["since", "at", "from"]), g("Thanks ___ your help.", "for", ["to", "at", "with"])],
    pair: ["to", "from"],
  },
  {
    id: "with",
    kind: "space",
    core: "Together, side by side: with a friend, with a knife (the tool goes along), with a garden.",
    coreZh: "「並肩同行」：人、工具、附帶的東西一起出現。",
    ladder: [r("I went with my sister.", "兩個人並肩。"), r("Cut it with a knife.", "工具跟著手一起動。"), r("A house with a big garden.", "房子附帶花園。"), r("I agree with you.", "站在同一邊。")],
    chunks: ["deal with", "agree with", "with pleasure", "what's wrong with"],
    traps: [nat("She married with a doctor.", "She married a doctor.", "Marry takes the person directly; no 'with'.", "marry 直接接人，不加 with。")],
    gaps: [g("Do you want to come ___ us?", "with", ["at", "on", "in"]), g("Eat your soup ___ a spoon.", "with", ["by", "on", "in"]), g("I live ___ two flatmates.", "with", ["at", "on", "for"]), g("A flat white ___ oat milk, please.", "with", ["in", "on", "at"])],
    pair: ["about"],
  },
  {
    id: "about",
    kind: "space",
    core: "Around a centre: circle a topic, walk around a place, around a number.",
    coreZh: "「繞著中心轉」：繞著話題、繞著某個數字（大約）。",
    ladder: [r("Tell me about your trip.", "話題放中間，繞著它講。"), r("There were about 20 guests.", "在 20 附近，不是剛好。"), r("What about Friday?", "把星期五放到中間來討論。"), r("I'm worried about the test.", "心思一直繞著考試轉。")],
    chunks: ["what about", "how about", "worry about", "think about"],
    traps: [
      nat("Let's discuss about the plan.", "Let's discuss the plan.", "Discuss already means 'talk about', so the circle is built in.", "discuss 本身就是「討論…」，不再加 about。"),
      mean("\"The film is about to start.\"", "It will start very soon.", ["It's a film about starting.", "It started an hour ago.", "It might not start."], "Be about to = right next to the start, circling it.", "be about to＝就在起點旁邊：馬上就要開始。"),
    ],
    gaps: [g("What's the book ___?", "about", ["of", "at", "with"]), g("It costs ___ twenty dollars.", "about", ["at", "with", "on"]), g("Don't worry ___ it.", "about", ["at", "with", "on"]), g("How ___ a coffee?", "about", ["for", "with", "to"])],
    pair: ["with"],
  },
  {
    id: "between",
    kind: "space",
    core: "In the space with one thing on each side: between two chairs, between 2 and 3.",
    coreZh: "「兩邊之間的空間」：左右各有一個東西。",
    ladder: [r("The bank is between the café and the post office.", "左邊咖啡店、右邊郵局。"), r("Call me between 2 and 3.", "時間的兩個端點。"), r("What's the difference between in and at?", "兩個東西之間的距離。"), r("This is between you and me.", "秘密只在兩人之間。")],
    chunks: ["between you and me", "in between", "choose between", "between jobs"],
    traps: [
      nat("Choose between tea or coffee.", "Choose between tea and coffee.", "Between needs two sides joined by 'and'.", "between 要有兩邊，用 and 連接，不用 or。"),
      nat("Keep it between you and I.", "Keep it between you and me.", "After a space word, use me, him, them: between you and me.", "介系詞後面用受格：between you and me。"),
    ],
    gaps: [g("The shop is ___ the bank and the pharmacy.", "between", ["with", "at", "in"]), g("Come any time ___ 9 and 11.", "between", ["from", "at", "in"]), g("Sit ___ Tom and Ana.", "between", ["with", "at", "on"])],
    pair: ["about", "under"],
  },
  {
    id: "under",
    kind: "space",
    core: "Lower than something, often covered by it: under the table, under 18, under pressure.",
    coreZh: "「在某物下方、被它蓋住」：桌子下、18 歲以下、壓力底下。",
    ladder: [r("The cat is under the bed.", "床蓋在貓上面。"), r("Kids under 12 eat free.", "低於某個數字。"), r("The road is under construction.", "被施工過程覆蓋著。"), r("She works under a lot of pressure.", "壓力壓在她上面。")],
    chunks: ["under control", "under 18", "under pressure", "under the weather"],
    traps: [mean("\"I'm feeling a bit under the weather.\"", "I'm feeling a little sick.", ["I'm standing in the rain.", "I love this weather.", "I'm checking the forecast."], "Under the weather = a little unwell, as if the bad weather is pressing on you.", "under the weather＝有點不舒服。")],
    gaps: [g("Put your hand ___ the tap.", "under", ["on", "at", "in"]), g("Don't worry, it's all ___ control.", "under", ["on", "at", "with"]), g("You can't buy alcohol if you're ___ 18.", "under", ["in", "at", "on"]), g("The keys were ___ the cushion.", "under", ["at", "to", "for"])],
    pair: ["on", "between"],
  },

  // ——— All-purpose verbs ———
  {
    id: "go",
    kind: "verb",
    core: "Move away from where you are now, toward somewhere else (there).",
    coreZh: "「離開現在的位置，往別處去」（往 there）。",
    ladder: [r("I go to the gym on Mondays.", "離開這裡去健身房。"), r("The milk has gone off.", "離開好的狀態：牛奶壞了。"), r("How did the exam go?", "事情怎麼一路往前走。"), r("Go for it!", "朝目標衝過去。")],
    chunks: ["go for it", "go on", "go out", "how's it going"],
    traps: [mean("\"The milk has gone off.\"", "The milk has gone bad.", ["Someone took the milk.", "The milk is turned off.", "The milk is finished."], "Go off = move away from good: food goes off.", "go off（食物）＝壞掉了。")],
    gaps: [g("Let's ___ to the beach this weekend.", "go", ["make", "do", "put"]), g("How's it ___?", "going", ["doing", "making", "taking"]), g("The lights suddenly ___ out.", "went", ["made", "did", "put"])],
    pair: ["come"],
    contrast: r("go = away from here · come = toward the speaker", "go 離開這裡 · come 朝說話的人過去"),
  },
  {
    id: "come",
    kind: "verb",
    core: "Move toward the speaker, or toward the place everyone is talking about (here).",
    coreZh: "「朝說話的人或焦點移動」：就算你是離開自己的位置，只要朝對方去，就是 come。",
    ladder: [r("Come here!", "朝說話的人移動。"), r("\"Dinner's ready!\" \"I'm coming!\"", "朝叫你的人過去，所以是 coming。"), r("Your main comes with chips.", "跟著一起到你面前。"), r("The news came as a surprise.", "消息朝我們而來。")],
    chunks: ["come on", "come back", "come up with", "come with"],
    traps: [nat("\"Dinner's ready!\" \"I'm going!\"", "\"Dinner's ready!\" \"I'm coming!\"", "You move toward the person who called you, so it's come.", "朝叫你的人過去，要說 I'm coming，不是 going。")],
    gaps: [g("Can you ___ over to my place tonight?", "come", ["make", "take", "put"]), g("The main ___ with salad.", "comes", ["makes", "takes", "puts"]), g("She ___ up with a great idea.", "came", ["made", "got", "put"])],
    pair: ["go"],
  },
  {
    id: "get",
    kind: "verb",
    core: "Move into a new state or into having something: get a coffee, get cold, get home.",
    coreZh: "「進入新的狀態，或變成擁有」：拿到、變得、抵達、聽懂。",
    ladder: [r("Can I get a flat white?", "變成擁有一杯咖啡。"), r("It's getting cold.", "進入「冷」的狀態。"), r("We got home at 10.", "進入家這個地點。"), r("I don't get it.", "那個意思沒進到我腦袋：聽不懂。")],
    chunks: ["get up", "get used to", "get on with", "get it"],
    traps: [mean("\"Sorry, I don't get it.\"", "I don't understand.", ["I didn't receive it.", "I don't want it.", "I can't reach it."], "Get it = the idea gets into your head.", "get it＝聽懂了（意思進到腦袋裡）。")],
    gaps: [g("It's ___ dark. Let's head home.", "getting", ["making", "taking", "having"]), g("What time did you ___ home last night?", "get", ["make", "take", "put"]), g("I'll ___ you a drink from the bar.", "get", ["take", "put", "keep"])],
    pair: ["have", "take"],
  },
  {
    id: "make",
    kind: "verb",
    core: "Bring something new into existence: put parts together so a new thing appears.",
    coreZh: "「創造出原本不存在的東西」：做出、造成、讓某人變成…。",
    ladder: [r("I made a sandwich.", "材料組合成新的三明治。"), r("Don't make a noise.", "噪音原本不存在。"), r("You make me happy.", "在別人身上造出新狀態。"), r("I made a mistake.", "錯誤也是「造出來」的東西。")],
    chunks: ["make sense", "make sure", "make a decision", "make it"],
    traps: [nat("I did a big mistake.", "I made a big mistake.", "A mistake is a new thing you create, so make. Do is for carrying out an activity (do homework).", "錯誤是「做出來」的新東西用 make；do 是執行活動（do homework）。")],
    gaps: [g("Can you ___ me a cup of tea?", "make", ["do", "keep", "put"]), g("That doesn't ___ sense.", "make", ["do", "have", "take"]), g("Please ___ sure the door is locked.", "make", ["do", "get", "take"])],
    pair: ["do"],
    contrast: r("make = a new thing appears · do = carry out the activity", "make 做出新東西 · do 執行一件事"),
  },
  {
    id: "take",
    kind: "verb",
    core: "Reach out, hold it, and carry it with you: take a cup, take the bus, take time.",
    coreZh: "「伸手拿住、帶著走、承接」：拿、搭乘、花時間、承擔。",
    ladder: [r("Take an umbrella.", "拿著帶走。"), r("I take the bus to work.", "讓公車載著你。"), r("It takes 20 minutes.", "路程吃掉你 20 分鐘。"), r("I'll take responsibility.", "把責任接過來扛著。")],
    chunks: ["take a break", "take your time", "take care", "take place"],
    traps: [nat("It spends 20 minutes to get there.", "It takes 20 minutes to get there.", "A trip takes (holds) your time: it takes 20 minutes. People spend time; trips take it.", "路程「佔用」時間用 take；spend 的主詞是人。")],
    gaps: [g("It ___ about an hour by car.", "takes", ["makes", "gets", "puts"]), g("Let's ___ a short break.", "take", ["do", "put", "keep"]), g("Don't forget to ___ your medicine.", "take", ["make", "do", "give"])],
    pair: ["get", "give"],
  },
  {
    id: "have",
    kind: "verb",
    core: "Something is in your space: you own it, eat it, or are going through it.",
    coreZh: "「東西在你的範圍裡」：擁有、吃喝、經歷。",
    ladder: [r("I have two brothers.", "在我的範圍裡。"), r("Let's have lunch.", "食物進到你的範圍。"), r("I have a headache.", "正在經歷。"), r("Have a good weekend!", "祝你經歷美好的週末。")],
    chunks: ["have a look", "have a go", "have fun", "have to"],
    traps: [
      nat("There have many people here.", "There are many people here.", "To say something exists, English uses there is / there are, not have.", "中文「有」表示存在時，英文要用 there is / there are。"),
      nat("I'm having a car.", "I have a car.", "Owning is a state, not an action in progress. Use having only for actions: I'm having lunch.", "擁有是狀態，不用進行式；吃飯這種動作才用 having。"),
    ],
    gaps: [g("Let's ___ dinner at that new place.", "have", ["do", "put", "keep"]), g("I ___ a terrible headache right now.", "have", ["do", "make", "keep"]), g("___ a good weekend!", "Have", ["Make", "Do", "Get"])],
    pair: ["get"],
  },
  {
    id: "do",
    kind: "verb",
    core: "Carry out an action or a task: the activity itself, not a new object.",
    coreZh: "「執行一件事」：重點是活動本身，不是做出新東西。",
    ladder: [r("I do my homework after dinner.", "執行作業這件事。"), r("What do you do?", "你平常執行什麼工作：你做哪一行？"), r("Can you do me a favour?", "幫我執行一件事。"), r("That'll do.", "執行到這樣就夠了。")],
    chunks: ["do the dishes", "do your best", "do me a favour", "that'll do"],
    traps: [mean("Someone asks you: \"What do you do?\"", "What's your job?", ["What are you doing right now?", "How are you?", "What do you like?"], "What do you do? asks about your job: the work you carry out every day.", "What do you do?＝你做什麼工作？")],
    gaps: [g("Who's going to ___ the dishes tonight?", "do", ["make", "have", "keep"]), g("Just ___ your best.", "do", ["make", "have", "take"]), g("What do you ___ for a living?", "do", ["make", "have", "get"])],
    pair: ["make"],
  },
  {
    id: "give",
    kind: "verb",
    core: "Something moves from you to someone else.",
    coreZh: "「東西從你這裡移到別人那裡」。",
    ladder: [r("She gave me a book.", "書從她手上到我手上。"), r("Give me a call.", "把一通電話送過來。"), r("Give it a try.", "給它一次嘗試。"), r("Don't give up!", "不要把努力交出去：不要放棄。")],
    chunks: ["give up", "give me a hand", "give it a go", "give way"],
    traps: [mean("A road sign says: \"GIVE WAY\".", "Let other cars go first.", ["Turn around here.", "This road is closed.", "Drive faster."], "Give way = give the road to the other cars first.", "GIVE WAY（讓）＝把路先讓給別的車。")],
    gaps: [g("Can you ___ me the salt, please?", "give", ["take", "put", "make"]), g("___ me a call when you land.", "Give", ["Make", "Take", "Do"]), g("Never ___ up!", "give", ["make", "do", "put"])],
    pair: ["take"],
  },
  {
    id: "put",
    kind: "verb",
    core: "Move something to a place and leave it there.",
    coreZh: "「把 A 移到 B 位置並放著」：放、關進、伸到、排在。",
    ladder: [r("Put the book on the table.", "從原處移到桌上。"), r("Put your hand under the tap.", "把手移到水龍頭下：不用找「伸」這個字。"), r("They put him in jail.", "把人移進監獄：不用硬背「關押」。"), r("Put safety first.", "在心中的排序裡移到最前面。")],
    chunks: ["put on", "put away", "put off", "put up with"],
    traps: [
      nat("I put the cup to the table.", "I put the cup on the table.", "Put needs the final place (on, in, under), not an arrow.", "put 要說出最後放的位置（on、in、under），不用箭頭 to。"),
      mean("\"Don't put it off.\"", "Don't delay it.", ["Don't turn it off.", "Don't take it off.", "Don't throw it away."], "Put off = move it to a later place in time.", "put off＝把它移到更後面的時間：拖延。"),
    ],
    gaps: [g("Where did you ___ my keys?", "put", ["make", "do", "give"]), g("___ your phone away, please.", "Put", ["Make", "Do", "Get"]), g("Can you ___ the milk in the fridge?", "put", ["make", "do", "give"])],
    pair: ["take", "keep"],
  },
  {
    id: "keep",
    kind: "verb",
    core: "Hold something in the same place or the same state, and don't let it change.",
    coreZh: "「保持在原處或原狀，不讓它改變」。",
    ladder: [r("Keep the change.", "零錢留在你那邊。"), r("Keep the door closed.", "門保持關著。"), r("Keep going!", "保持同一個動作：繼續。"), r("Keep calm.", "保持冷靜的狀態。")],
    chunks: ["keep going", "keep in touch", "keep an eye on", "keep the change"],
    traps: [nat("Keep go, you're nearly there!", "Keep going, you're nearly there!", "Keep + -ing: keep going, keep trying.", "keep 後面接 -ing：keep going。")],
    gaps: [g("___ the change.", "Keep", ["Make", "Do", "Feel"]), g("Please ___ quiet in the library.", "keep", ["make", "do", "put"]), g("Let's ___ in touch!", "keep", ["make", "do", "take"])],
    pair: ["put"],
  },
  {
    id: "want",
    kind: "verb",
    core: "A pull from you toward something you don't have yet.",
    coreZh: "「從你拉向還沒擁有的東西」：想要。",
    ladder: [r("I want a coffee.", "拉向一杯咖啡。"), r("Do you want to come?", "想要做某件事。"), r("I want you to be happy.", "want＋人＋to：希望某人怎樣。"), r("You'll want to book early.", "澳洲常用：最好早點訂。")],
    chunks: ["want to", "if you want", "want someone to", "do you want..."],
    traps: [nat("I want that you come.", "I want you to come.", "Want + person + to: I want you to come.", "want＋人＋to＋動詞，不用 want that。")],
    gaps: [g("Do you ___ some more tea?", "want", ["make", "do", "put"]), g("I ___ you to meet my parents.", "want", ["make", "give", "keep"])],
    pair: ["need"],
    contrast: r("want = you'd like it · need = without it, things don't work", "want 想要 · need 缺了就不行"),
  },
  {
    id: "need",
    kind: "verb",
    core: "Something is missing and you must have it: without it, things don't work.",
    coreZh: "「缺了一塊，非有不可」：沒有它就運作不了。",
    ladder: [r("I need a pen.", "缺一支筆。"), r("You need to sleep more.", "必須做某事。"), r("I need you to help me.", "need＋人＋to。"), r("No need to thank me.", "不缺這個：不用謝。")],
    chunks: ["need to", "need a hand", "no need", "all you need is"],
    traps: [
      nat("I need you help me.", "I need you to help me.", "Need + person + to: I need you to help me.", "need＋人＋to＋動詞。"),
      mean("\"You don't need to come.\"", "It isn't necessary, but you can.", ["You must not come.", "You have to come.", "You came already."], "Don't need to = not necessary. It doesn't forbid it.", "don't need to＝不必，不是「不准」。"),
    ],
    gaps: [g("Plants ___ water to grow.", "need", ["make", "give", "put"]), g("There's no ___ to hurry.", "need", ["want", "use", "work"])],
    pair: ["want"],
  },
  {
    id: "know",
    kind: "verb",
    core: "Information is already in your head and stays there: a state, not an action.",
    coreZh: "「資訊已經在腦袋裡」：是狀態，不是動作。",
    ladder: [r("I know her.", "她已經在我的記憶裡。"), r("Do you know where the station is?", "腦袋裡有沒有這個資訊。"), r("I know how to drive.", "方法存在腦中。"), r("Let me know.", "讓我腦袋裡有這個資訊：告訴我。")],
    chunks: ["let me know", "you know", "as far as I know", "I know what you mean"],
    traps: [nat("I'm knowing the answer.", "I know the answer.", "Knowing is a state, so no -ing form here.", "know 是狀態，不用進行式。")],
    gaps: [g("Let me ___ if you need anything.", "know", ["find", "think", "feel"]), g("Do you ___ how to get to Salamanca?", "know", ["think", "feel", "look"]), g("I don't ___ him very well.", "know", ["think", "feel", "say"])],
    pair: ["think"],
  },
  {
    id: "think",
    kind: "verb",
    core: "Your mind is working: forming an opinion, or turning an idea over.",
    coreZh: "「腦袋在運轉」：形成看法、反覆思考。",
    ladder: [r("I think it's a good idea.", "形成看法。"), r("I'm thinking about my trip.", "正在腦中轉這件事。"), r("Think of a number.", "把一個數字叫進腦中。"), r("I don't think so.", "否定放在 think 上。")],
    chunks: ["I think so", "think about", "think of", "think twice"],
    traps: [nat("I think it's not a good idea.", "I don't think it's a good idea.", "English puts the 'not' on think: I don't think...", "英文習慣把否定放在 think：I don't think…。")],
    gaps: [g("What do you ___ of my new haircut?", "think", ["know", "feel", "look"]), g("I ___ so.", "think", ["feel", "find", "look"]), g("Let me ___ about it.", "think", ["feel", "find", "say"])],
    pair: ["know", "feel"],
  },
  {
    id: "feel",
    kind: "verb",
    core: "Sense something from the inside: your body, your emotions, or a touch.",
    coreZh: "「從內部感受」：身體、情緒、觸感。",
    ladder: [r("I feel tired.", "身體裡的感覺。"), r("This jumper feels soft.", "摸起來的感覺。"), r("I feel like a pizza.", "內心想要。"), r("I feel we should wait.", "比 think 柔和的看法。")],
    chunks: ["feel like", "feel free", "feel better", "how do you feel about"],
    traps: [
      nat("I feel boring today.", "I feel bored today.", "-ed is how you feel inside (bored); -ing is what causes it (a boring film).", "-ed 是你內心的感受；-ing 是讓人有這種感受的東西。"),
      mean("\"Feel free to ask.\"", "Please ask, it's welcome.", ["Asking is free of charge.", "Don't ask now.", "Ask a free person."], "Feel free = you don't need permission.", "feel free＝請隨意，不用客氣。"),
    ],
    gaps: [g("I ___ like a pizza tonight.", "feel", ["think", "know", "find"]), g("How are you ___ today?", "feeling", ["thinking", "knowing", "finding"]), g("___ free to ask questions.", "Feel", ["Think", "Get", "Make"])],
    pair: ["think", "look"],
  },
  {
    id: "find",
    kind: "verb",
    core: "After searching, it comes into view and is yours. It is also how something seems once you have tried it.",
    coreZh: "「找的結果」：東西出現在眼前；也指試過之後覺得怎樣。",
    ladder: [r("I found my keys!", "找到了，出現了。"), r("Did you find a job?", "搜尋的結果。"), r("I find this app really useful.", "用過之後覺得。"), r("Let's find out.", "把資訊找出來。")],
    chunks: ["find out", "find it hard", "find a way", "find time"],
    traps: [nat("I'm finding my keys.", "I'm looking for my keys.", "Look for is the search; find is the moment you have it.", "look for 是在找的過程；find 是找到的那一刻。")],
    gaps: [g("I can't ___ my phone anywhere!", "find", ["look", "keep", "use"]), g("Did you ___ out what happened?", "find", ["look", "think", "know"]), g("I ___ English spelling quite hard.", "find", ["look", "feel", "keep"])],
    pair: ["look"],
    contrast: r("look for = searching · find = you've got it", "look for 找的過程 · find 找到"),
  },
  {
    id: "look",
    kind: "verb",
    core: "Point your eyes at something; or how something seems from the outside.",
    coreZh: "「把視線指向某處」；或從外面看起來如何。",
    ladder: [r("Look at that bird!", "視線指向那隻鳥。"), r("I'm looking for the toilets.", "視線在搜尋。"), r("You look tired.", "從外表看起來。"), r("I look forward to it.", "視線指向未來：期待。")],
    chunks: ["look for", "look after", "look forward to", "have a look"],
    traps: [nat("I look forward to see you.", "I look forward to seeing you.", "Here 'to' is a space word pointing at a thing, so use -ing.", "這裡的 to 是介系詞，後面接 -ing。")],
    gaps: [g("Can you ___ after my cat this weekend?", "look", ["take", "keep", "put"]), g("___ at this photo!", "Look", ["Find", "Feel", "Keep"]), g("That jacket ___ great on you.", "looks", ["finds", "makes", "keeps"])],
    pair: ["find", "feel"],
  },
  {
    id: "use",
    kind: "verb",
    core: "Take a tool or thing and apply it to do a job.",
    coreZh: "「拿工具來完成一件事」：使用、用完、過去的習慣。",
    ladder: [r("Can I use your pen?", "拿筆來寫。"), r("Use the stairs, not the lift.", "拿樓梯當工具。"), r("We used up all the milk.", "用到一點不剩。"), r("I used to live in Taipei.", "過去的習慣，現在不是了。")],
    chunks: ["use up", "used to", "make use of", "it's no use"],
    traps: [nat("I use to live in Taipei.", "I used to live in Taipei.", "For a past habit it's always used to.", "過去的習慣固定說 used to。")],
    gaps: [g("Can I ___ your bathroom?", "use", ["take", "get", "make"]), g("I ___ to play the piano as a kid.", "used", ["made", "kept", "went"]), g("We've ___ up all the coffee.", "used", ["made", "kept", "put"])],
    pair: ["take"],
  },
  {
    id: "work",
    kind: "verb",
    core: "Energy goes in and the thing runs and gets a result: people at a job, machines, plans.",
    coreZh: "「投入能量，運轉並產生結果」：人工作、機器運作、計畫行得通。",
    ladder: [r("I work at a café.", "人投入能量。"), r("The lift doesn't work.", "機器沒在運轉。"), r("Does Friday work for you?", "這個安排行得通嗎？"), r("Let's work it out.", "運轉到得出答案。")],
    chunks: ["work out", "work on", "at work", "it works"],
    traps: [mean("\"Does 3 pm work for you?\"", "Is 3 pm OK for you?", ["Do you work at 3 pm?", "Is your shift at 3 pm?", "Can you finish by 3 pm?"], "Work for you = the plan runs fine for you.", "work for you＝這個安排你方便嗎？")],
    gaps: [g("My phone isn't ___.", "working", ["doing", "making", "using"]), g("Does Tuesday ___ for you?", "work", ["make", "take", "use"]), g("I'm ___ on a new project.", "working", ["doing", "making", "taking"])],
    pair: ["do"],
  },
  {
    id: "say",
    kind: "verb",
    core: "Words come out of your mouth: say is about the words themselves.",
    coreZh: "「話從嘴裡出來」：重點在說出的內容。",
    ladder: [r("She said hello.", "說出的字。"), r("What did he say?", "他說了什麼內容。"), r("The sign says 'No parking'.", "標誌也會「說」。"), r("Say we meet at 7?", "假設一下。")],
    chunks: ["say sorry", "say hello to", "I'd say", "that is to say"],
    traps: [nat("He said me that he was late.", "He told me that he was late.", "Say goes with the words; tell goes with the person: say that..., tell me that...", "say 接內容；tell 接人：tell me。")],
    gaps: [g("How do you ___ 'thank you' in Japanese?", "say", ["tell", "speak", "talk"]), g("The sign ___ 'Give way'.", "says", ["tells", "speaks", "talks"]), g("Don't forget to ___ sorry.", "say", ["tell", "speak", "make"])],
    pair: ["think"],
  },
];

export const coreById = (id: string) => CORE30.find((w) => w.id === id);

/** Irregular forms of the verbs, so a sentence can highlight "came" for come. */
const FORMS: Record<string, string[]> = { go: ["went", "gone"], come: ["came"], get: ["got"], make: ["made"], take: ["took", "taken"], have: ["has", "had"], do: ["does", "did", "done"], give: ["gave", "given"], keep: ["kept"], know: ["knew", "known"], think: ["thought"], feel: ["felt"], find: ["found"], say: ["said"] };

/** A pattern that finds the word in a sentence, in any of its forms. */
export function wordPattern(w: CoreWord): RegExp {
  const forms = [...(FORMS[w.id] ?? []), w.kind === "verb" ? `${w.id}(?:s|es|ed|d|ing|ting)?` : w.id];
  return new RegExp(`\\b(${forms.join("|")})\\b`, "i");
}

/** The picture alone, without its examples (they would give the word away in a quiz). */
export const corePicture = (w: CoreWord) => w.core.split(/:\s/)[0].replace(/\.$/, "");

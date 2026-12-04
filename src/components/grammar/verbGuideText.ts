"use client";

import { useI18n } from "@/i18n";

/**
 * The Verb Building Blocks guide, in the interface language. This is teaching text, outside any question;
 * the checks themselves are English and Japanese (lib/japanese/verbGuide.ts).
 */
const TEXT = {
  "zh-Hant": {
    title: "動詞積木指南",
    lore: "日文動詞像一組很有規律的積木：認得零件、記住幾條組裝規則，就能自己拼出「吃了」「不喝」「要游泳」。一節一節來，每節最後有一題小關卡。",
    hubBody: "從零開始學日文動詞：七節積木課，{done}/{total} 節通過",
    hubDone: "七節都通過了，可以到動詞鍛造爐練習",
    back: "回到日語工房",
    progress: "{done} / {total} 節通過",
    readingKana: "假名",
    readingRomaji: "羅馬字",
    listen: "朗讀",
    prev: "上一節",
    next: "下一節",
    toForge: "到動詞鍛造爐練習",
    checkTitle: "小關卡",
    passed: "這節通過了",
    sectionNames: ["う段音的密碼", "字根＋字尾", "兩大家族", "兩個不規則動詞", "小偵探：-iru / -eru", "動詞在句尾", "通關考驗"],
    // 1
    s1: {
      p1: "動詞是表示「動作」的詞：走路、喝水、游泳、吃飯。日文字典裡的動詞（叫做辭書形、原形）有一個共同點：最後一個音一定落在五十音的「う段」。",
      p2: "う段就是每一行的第三格：う く ぐ す つ ぬ ぶ む る。看到一個詞用這些音結尾，它很可能就是動詞。",
      tableVerb: "動詞",
      tableMeaning: "意思",
      tableLast: "最後一個音",
      tip: "小提醒：名詞也可能剛好用う段音結尾（例如 くつ 鞋子），所以這是「線索」，不是保證。",
    },
    // 2
    s2: {
      p1: "動詞可以拆成兩塊積木：前面的「字根」說是什麼動作，後面的「字尾」說時間和禮貌程度。",
      stem: "字根：什麼動作",
      ending: "字尾：時間、肯定否定、禮貌",
      p2: "對老師、長輩、陌生人用「禮貌體」（ます 系列）；對朋友、家人可以用「普通體」。只要換掉字尾，意思就跟著變：",
      form: "說法",
      meaning: "意思",
      forms: ["禮貌・現在／未來", "禮貌・過去", "禮貌・否定", "普通・現在（辭書形）", "普通・否定"],
      meanings: ["（客氣地）要吃、會吃", "（客氣地）吃了", "（客氣地）不吃", "要吃、會吃", "不吃"],
      tip: "發音小技巧：ます 的 す 常常念得很輕，聽起來像 mas；ました 像 mash-ta。",
    },
    // 3
    s3: {
      p1: "接字尾之前，要先知道動詞屬於哪個家族。日文動詞主要分成兩大家族：",
      ichidanTitle: "一段動詞：拿掉る，直接接",
      ichidanRule: "字根永遠不變。以 る 結尾，而且 る 前面是 い段 或 え段的音（た「べ」る、「み」る）。",
      godanTitle: "五段動詞：最後一個音沿著那一行滑動",
      godanRule: "最後一個音會在 あ い う え お 五格之間移動，去配合不同的字尾。不是用 る 結尾的動詞，全部都是五段動詞；用 あ・う・お段 + る 結尾的也是。",
      slideNote: "以 歩く 和 飲む 為例，看最後一個音怎麼在同一行滑動：",
      rowNames: ["あ段", "い段", "う段", "え段", "お段"],
      rowUse: ["+ ない（否定）", "+ ます（禮貌）", "辭書形", "（之後學：命令、可能）", "+ う（之後學：意向「一起～吧」）"],
      key: "組裝暗號：接 ます 滑到 い段；接 ない 滑到 あ段。",
      special: "特例：う 結尾的動詞接 ない 時滑到 わ，不是 あ（買う → 買わない）。",
    },
    // 4
    s4: {
      p1: "幾乎所有動詞都照兩大家族的規則走，只有兩個常用動詞不守規矩。數量少、天天用，直接把它們記起來就好。",
      suru: "する（做）",
      kuru: "来る（來）",
      wrong: "不能照五段變成",
      tip: "来る 的漢字不變，讀音會變：来ます 念 きます，来ない 念 こない。打開上方的「假名」就看得到。",
    },
    // 5
    s5: {
      p1: "難題：一段動詞都是 -iru / -eru 結尾，但有些五段動詞也長這樣。着る（穿）和 切る（切）念起來一模一樣，怎麼分？",
      p2: "小偵探技巧：五段動詞接其他字時常用 い段音，所以會聽到「り」。找一個生活中常見、用到這個漢字的詞，聽聽看中間有沒有 り：",
      caseA: "案件 A",
      caseB: "案件 B",
      noRi: "沒有 り → 一段",
      ri: "有 り → 五段",
      tip: "這是幫助記憶的線索，不是每個字都找得到例子。真的不確定時，就查字典上的「五段／一段」標記。",
    },
    // 6
    s6: {
      p1: "會變化動詞之後，把它放進句子。日文句子最重要的規則：動詞放在最後面。",
      topic: "主題（～は）",
      middle: "補充資訊（帶著助詞，順序可以換）",
      verb: "動詞（固定在最後）",
      particles: "中間每一塊都貼著助詞標籤：を 是動作的對象，に 是目的地或接收的人，の 把兩個名詞連起來（のりこの本 = 典子的書）。",
      p2: "因為每塊都有標籤，中間兩塊對調，意思不會變。試試看：把句子排好，動詞要放在最後。",
      meaning: "太郎把典子的書給了老師。",
      check: "檢查",
      reset: "重排",
      right: "對了！中間兩塊換位置也一樣對。",
      wrong: "再試一次：は 開頭，動詞放最後。",
    },
    // 7
    s7: {
      p1: "最後複習一次三大家族，然後挑戰三題通關考驗。",
      family: "家族",
      how: "怎麼認",
      masu: "接 ます",
      example: "例子",
      rows: [
        ["一段", "-iru / -eru 結尾（る 前面是 い段或え段）", "拿掉 る + ます"],
        ["五段", "不是 る 結尾，或 あ・う・お段 + る", "最後一個音滑到 い段 + ます"],
        ["不規則", "する、来る", "直接記：します、来ます"],
      ],
      done: "恭喜通關！接下來到動詞鍛造爐，自己把字根和字尾拼起來。",
    },
  },
  en: {
    title: "Verb Building Blocks",
    lore: "Japanese verbs work like a very regular set of building blocks: learn the pieces and a few rules for joining them, and you can build \"ate\", \"won't drink\" and \"will swim\" yourself. One section at a time; each ends with a small check.",
    hubBody: "Japanese verbs from zero: seven block lessons, {done}/{total} passed",
    hubDone: "All seven passed: practise in the Verb Forge",
    back: "Back to the workshop",
    progress: "{done} / {total} sections passed",
    readingKana: "Kana",
    readingRomaji: "Romaji",
    listen: "Listen",
    prev: "Previous",
    next: "Next",
    toForge: "Practise in the Verb Forge",
    checkTitle: "Check",
    passed: "Section passed",
    sectionNames: ["The う-row code", "Stem + ending", "Two families", "Two irregular verbs", "Detective: -iru / -eru", "The verb comes last", "Final challenge"],
    s1: {
      p1: "A verb is a word for an action: walk, drink, swim, eat. In the dictionary (the dictionary form) every Japanese verb shares one feature: its last sound is on the う row of the kana chart.",
      p2: "The う row is the third cell of each line: う く ぐ す つ ぬ ぶ む る. A word ending in one of these is very likely a verb.",
      tableVerb: "Verb",
      tableMeaning: "Meaning",
      tableLast: "Last sound",
      tip: "Note: some nouns end in a う-row sound too (くつ, shoes), so it is a clue, not a guarantee.",
    },
    s2: {
      p1: "A verb splits into two blocks: the stem says which action, the ending says the time and how polite you are.",
      stem: "Stem: which action",
      ending: "Ending: time, yes/no, politeness",
      p2: "Use the polite style (the ます family) with teachers, elders and strangers; the plain style with friends and family. Change only the ending and the meaning changes:",
      form: "Form",
      meaning: "Meaning",
      forms: ["Polite, present/future", "Polite, past", "Polite, negative", "Plain, present (dictionary form)", "Plain, negative"],
      meanings: ["will eat, eats (politely)", "ate (politely)", "won't eat (politely)", "will eat, eats", "won't eat"],
      tip: "Pronunciation: the す of ます is often almost silent, like mas; ました sounds like mash-ta.",
    },
    s3: {
      p1: "Before adding an ending, know the verb's family. Japanese verbs come in two big families:",
      ichidanTitle: "Ichidan: drop る, add the ending",
      ichidanRule: "The stem never changes. It ends in る, and the sound before る is on the い or え row (た-べ-る, み-る).",
      godanTitle: "Godan: the last sound slides along its line",
      godanRule: "The last sound moves between the あ い う え お cells to fit each ending. Every verb that does not end in る is godan; so are verbs ending in an あ, う or お-row sound + る.",
      slideNote: "With 歩く and 飲む, see the last sound slide along its line:",
      rowNames: ["あ row", "い row", "う row", "え row", "お row"],
      rowUse: ["+ ない (negative)", "+ ます (polite)", "dictionary form", "(later: commands, can-do)", "+ う (later: \"let's\")"],
      key: "The code: before ます slide to the い row; before ない slide to the あ row.",
      special: "One twist: verbs ending in う use わ before ない, not あ (買う → 買わない).",
    },
    s4: {
      p1: "Almost every verb follows one of the two families. Two very common verbs don't. There are only two and you use them every day, so learn their forms as they are.",
      suru: "する (do)",
      kuru: "来る (come)",
      wrong: "Not like godan:",
      tip: "来る keeps its kanji but changes its reading: 来ます is きます, 来ない is こない. Turn on Kana above to see it.",
    },
    s5: {
      p1: "The puzzle: every ichidan verb ends in -iru or -eru, but some godan verbs do too. 着る (wear) and 切る (cut) sound exactly the same. How do you tell them apart?",
      p2: "Detective trick: godan verbs join other words with their い-row sound, so you hear り. Find an everyday word with the same kanji and listen for り in the middle:",
      caseA: "Case A",
      caseB: "Case B",
      noRi: "no り → ichidan",
      ri: "り → godan",
      tip: "It is a memory aid, not a rule: not every verb has such a word. When unsure, the dictionary marks each verb godan or ichidan.",
    },
    s6: {
      p1: "Once you can change a verb, put it in a sentence. The most important rule of a Japanese sentence: the verb goes last.",
      topic: "Topic (～は)",
      middle: "Details (with particles; any order)",
      verb: "Verb (always last)",
      particles: "Each middle piece wears a particle label: を marks what the action is done to, に the place or the person it goes to, の joins two nouns (のりこの本 = Noriko's book).",
      p2: "Because every piece is labelled, the two middle pieces can swap without changing the meaning. Try it: put the sentence in order, verb last.",
      meaning: "Taro gave Noriko's book to the teacher.",
      check: "Check",
      reset: "Start again",
      right: "Right! The two middle pieces work in either order.",
      wrong: "Try again: start with は, end with the verb.",
    },
    s7: {
      p1: "One last look at the three families, then three questions to finish.",
      family: "Family",
      how: "How to spot it",
      masu: "With ます",
      example: "Example",
      rows: [
        ["Ichidan", "ends in -iru / -eru (い or え row before る)", "drop る + ます"],
        ["Godan", "doesn't end in る, or あ/う/お row + る", "last sound to the い row + ます"],
        ["Irregular", "する, 来る", "learn as is: します, 来ます"],
      ],
      done: "You've finished! Next, build verbs yourself in the Verb Forge: pick the stem and the ending.",
    },
  },
} as const;

export function useVerbGuideText() {
  const { locale } = useI18n();
  return TEXT[locale === "en" ? "en" : "zh-Hant"];
}

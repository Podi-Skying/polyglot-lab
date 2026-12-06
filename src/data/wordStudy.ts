/**
 * Word study for the built-in words: how each word is built (prefix, root, suffix) and the words it
 * usually goes with (collocations).
 *
 * Written for Polyglot Lab. The word parts follow the standard etymologies (checked against
 * Wiktionary's etymology sections, CC BY-SA); the collocations are common combinations checked for
 * frequency against corpus data (Google Books n-grams via the Datamuse API). Meanings are kept short
 * and learner-friendly: a root's meaning is the meaning that helps you remember the word, not a full
 * history.
 */

export type MorphKind = "prefix" | "root" | "suffix" | "base";

/** A word part and what it means: [kind, English, Traditional Chinese]. */
export const MORPHEMES: Record<string, [MorphKind, string, string]> = {
  // prefixes
  "amb-": ["prefix", "around", "周圍"],
  "ana-": ["prefix", "up, completely", "向上、徹底"],
  "ad-": ["prefix", "to, toward", "朝向"],
  "auto-": ["prefix", "self", "自己"],
  "bene-": ["prefix", "well, good", "好"],
  "com-": ["prefix", "together, fully", "一起、完全"],
  "contra-": ["prefix", "against", "相反、對抗"],
  "de-": ["prefix", "down, away, completely", "向下、去除、完全"],
  "dis-": ["prefix", "apart, not", "分開、不"],
  "ex-": ["prefix", "out", "向外"],
  "en-": ["prefix", "in, into", "進入"],
  "eco-": ["prefix", "house, home", "家"],
  "in-": ["prefix", "in, into", "進入"],
  "in-not": ["prefix", "not", "不"],
  "inter-": ["prefix", "between", "在……之間"],
  "meta-": ["prefix", "after, along", "之後、沿著"],
  "ob-": ["prefix", "toward, against", "朝向、對抗"],
  "over-": ["prefix", "above, too much", "上方、過度"],
  "per-": ["prefix", "through, for each", "穿過、每"],
  "peri-": ["prefix", "around", "周圍"],
  "pro-": ["prefix", "forward, forth", "向前"],
  "re-": ["prefix", "again, back", "再、回"],
  "sub-": ["prefix", "under, from below", "在下、從下"],
  "super-": ["prefix", "above, over", "在上、超過"],
  "under-": ["prefix", "under, beneath", "在下"],
  // roots
  act: ["root", "do", "做"],
  mat: ["root", "acting by itself", "自己動"],
  aestim: ["root", "value", "評價"],
  anx: ["root", "tight, choking", "緊、窒息"],
  appoint: ["base", "appoint, arrange", "安排、指派"],
  author: ["root", "maker, originator", "創造者"],
  barrass: ["root", "bar, block", "阻擋"],
  cent: ["root", "hundred", "百"],
  cept: ["root", "take, grasp", "拿、抓住"],
  cess: ["root", "go", "走"],
  come: ["base", "come", "來"],
  cre: ["root", "make, grow", "創造、生長"],
  crastin: ["root", "tomorrow", "明天"],
  critic: ["root", "judge", "判斷"],
  cur: ["root", "run", "跑"],
  dat: ["root", "given", "給予"],
  dic: ["root", "say, point out", "說、指出"],
  divid: ["root", "divide", "分開"],
  equal: ["base", "equal", "相等"],
  es: ["root", "eat", "吃"],
  fac: ["root", "make, do", "做、製造"],
  fend: ["root", "strike", "打擊"],
  fid: ["root", "trust", "信任"],
  fin: ["root", "end, limit", "結束、界限"],
  flict: ["root", "strike", "打擊"],
  forest: ["base", "forest", "森林"],
  form: ["root", "shape", "形狀"],
  frustr: ["root", "in vain", "徒勞"],
  funct: ["root", "perform", "執行"],
  global: ["base", "global", "全球的"],
  grat: ["root", "thankful, pleasing", "感謝、討喜"],
  habil: ["root", "able, fit", "能夠、合適"],
  haust: ["root", "draw out, drain", "汲出、耗盡"],
  hes: ["root", "stick", "黏住"],
  hod: ["root", "way, road", "道路"],
  ident: ["root", "same", "相同"],
  it: ["root", "go", "走"],
  just: ["root", "right, law", "正當、法"],
  lat: ["root", "carry, bring", "帶來"],
  leg: ["root", "law", "法律"],
  liev: ["root", "lift", "舉起"],
  lys: ["root", "loosen", "鬆開"],
  maj: ["root", "great", "大"],
  mine: ["base", "dig", "挖掘"],
  miss: ["root", "send", "送出"],
  mun: ["root", "shared duty", "共同的責任"],
  new: ["base", "new", "新的"],
  nomy: ["root", "law, managing", "法則、管理"],
  nutri: ["root", "feed", "餵養"],
  par: ["root", "equal", "相等"],
  pathy: ["root", "feeling", "感受"],
  peal: ["root", "call, speak to", "呼喚"],
  pel: ["root", "drive, push", "驅使、推"],
  pet: ["root", "seek, strive", "追求"],
  ple: ["root", "fill", "填滿"],
  polic: ["root", "city, state", "城邦、國家"],
  pollut: ["root", "make dirty", "弄髒"],
  port: ["root", "carry", "攜帶"],
  pover: ["root", "poor", "貧窮"],
  pret: ["root", "go-between, price", "中間人、價格"],
  prin: ["root", "first", "第一"],
  proach: ["root", "near", "靠近"],
  quire: ["root", "seek, ask", "尋求"],
  rive: ["root", "stream", "溪流"],
  rout: ["root", "road, way", "道路"],
  search: ["base", "search", "搜尋"],
  sect: ["root", "cut", "切"],
  sed: ["root", "sit", "坐"],
  sess: ["root", "sit", "坐"],
  sign: ["root", "mark", "記號"],
  sil: ["root", "jump", "跳"],
  simil: ["root", "like, same", "相似"],
  sist: ["root", "stand", "站立"],
  speci: ["root", "kind, look", "種類、外觀"],
  spect: ["root", "look", "看"],
  spond: ["root", "promise", "承諾"],
  stabl: ["root", "firm, steady", "穩固"],
  stitut: ["root", "set up, stand", "設立"],
  struct: ["root", "build", "建造"],
  sum: ["root", "take", "拿取"],
  sure: ["base", "safe, certain", "安全、確定"],
  tain: ["root", "hold", "握住"],
  termin: ["root", "end, limit", "終點、界限"],
  ter: ["root", "frighten", "嚇"],
  test: ["root", "witness", "見證"],
  text: ["root", "weave", "編織"],
  theor: ["root", "look at, view", "觀看"],
  tour: ["root", "turn, circle", "轉、繞"],
  tract: ["root", "pull, draw", "拉"],
  tribut: ["root", "give, share out", "給予、分配"],
  vail: ["root", "be worth, be strong", "有價值、有力"],
  var: ["root", "different, changing", "不同、變化"],
  vers: ["root", "turn", "轉"],
  vest: ["root", "clothe", "穿衣"],
  vid: ["root", "see", "看"],
  viron: ["root", "around, circle", "環繞"],
  vit: ["root", "avoid", "避開"],
  volv: ["root", "roll", "滾、捲"],
  whelm: ["root", "cover, turn over", "覆蓋、翻倒"],
  // suffixes
  "-able": ["suffix", "can be done", "可以……的"],
  "-al": ["suffix", "related to (adjective)", "與……有關的（形容詞）"],
  "-ance": ["suffix", "state, action (noun)", "狀態、行為（名詞）"],
  "-ant": ["suffix", "doing, being (adjective)", "正在……的（形容詞）"],
  "-ar": ["suffix", "like, related to (adjective)", "像……的（形容詞）"],
  "-ate": ["suffix", "make, do (verb)", "使、做（動詞）"],
  "-ation": ["suffix", "the act of (noun)", "……的行為（名詞）"],
  "-ed": [
    "suffix",
    "having been made to feel (adjective)",
    "被弄得……的（形容詞）",
  ],
  "-ent": ["suffix", "doing, being (adjective)", "正在……的（形容詞）"],
  "-entary": ["suffix", "related to (adjective)", "與……有關的（形容詞）"],
  "-er": ["suffix", "a person who (noun)", "做……的人（名詞）"],
  "-ful": ["suffix", "full of", "充滿……的"],
  "-ic": ["suffix", "related to (adjective)", "與……有關的（形容詞）"],
  "-ify": ["suffix", "make (verb)", "使成為（動詞）"],
  "-ine": ["suffix", "related to", "與……有關的"],
  "-ing": ["suffix", "causing, -ing (adjective)", "令人……的（形容詞）"],
  "-ion": ["suffix", "act, result (noun)", "行為、結果（名詞）"],
  "-ior": ["suffix", "more (comparing)", "更……（比較）"],
  "-ise": ["suffix", "make, become (verb)", "使成為（動詞）"],
  "-ish": ["suffix", "make, do (verb)", "使、做（動詞）"],
  "-ism": ["suffix", "activity, system (noun)", "活動、主義（名詞）"],
  "-ity": ["suffix", "state, quality (noun)", "性質、狀態（名詞）"],
  "-ive": ["suffix", "tending to (adjective)", "有……傾向的（形容詞）"],
  "-le": ["suffix", "thing (noun)", "事物（名詞）"],
  "-ment": ["suffix", "act, result (noun)", "行為、結果（名詞）"],
  "-or": ["suffix", "a person or thing that (noun)", "做……的人或物（名詞）"],
  "-ous": ["suffix", "full of (adjective)", "充滿……的（形容詞）"],
  "-s": ["suffix", "plural", "複數"],
  "-ty": ["suffix", "state (noun)", "狀態（名詞）"],
  "-ula": ["suffix", "small", "小"],
  "-ure": ["suffix", "act, result (noun)", "行為、結果（名詞）"],
  "-y": ["suffix", "state, act (noun or verb)", "狀態、行為"],
};

/**
 * One word's study entry.
 * - `parts`: the word split into parts, in order. "as=ad-" shows "as-" but means the prefix "ad-"
 *   (prefixes change their last letter to fit the next sound).
 * - `col`: collocations, the combinations a fluent speaker uses.
 * - `note`: a short story of the word when it doesn't split into parts.
 */
export interface WordStudyEntry {
  parts?: string[];
  col: string[];
  note?: [en: string, zh: string];
}

const W = (
  parts: string,
  col: string,
  note?: [string, string],
): WordStudyEntry => ({
  ...(parts ? { parts: parts.split(" ") } : {}),
  col: col.split(" | "),
  ...(note ? { note } : {}),
});

export const WORD_STUDY: Record<string, WordStudyEntry> = {
  // AWL and IELTS topic words
  ambition: W(
    "amb- it -ion",
    "achieve an ambition | a lifelong ambition | have ambitions to | political ambition",
  ),
  analyse: W(
    "ana- lys",
    "analyse data | analyse the results | analyse carefully | analyse why",
  ),
  appealing: W(
    "ap=ad- peal -ing",
    "appealing to | an appealing idea | visually appealing",
  ),
  approach: W(
    "ap=ad- proach",
    "take an approach | a different approach | approach to a problem | a new approach",
  ),
  area: W(
    "",
    "a rural area | a residential area | in the area | an area of study",
    [
      "From Latin area, an open piece of ground.",
      "源自拉丁文 area，一塊空地。",
    ],
  ),
  assess: W(
    "as=ad- sess",
    "assess the impact | assess risk | assess progress | carefully assess",
  ),
  assume: W(
    "as=ad- sum",
    "assume that | assume responsibility | it is widely assumed | assume a role",
  ),
  authority: W(
    "author -ity",
    "have the authority to | local authorities | authority over | in authority",
  ),
  automation: W(
    "auto- mat -ion",
    "industrial automation | increased automation | the automation of | home automation",
  ),
  available: W(
    "a=ad- vail -able",
    "available to | readily available | available online | make available",
  ),
  benefit: W(
    "bene- fit=fac",
    "benefit from | the benefits of | health benefits | for the benefit of",
  ),
  community: W(
    "com- mun -ity",
    "the local community | a sense of community | community service | the international community",
  ),
  compelling: W(
    "com- pel -ing",
    "compelling evidence | a compelling argument | a compelling reason",
  ),
  competitive: W(
    "com- pet -ive",
    "highly competitive | a competitive market | competitive advantage | a competitive price",
  ),
  concept: W(
    "con=com- cept",
    "a basic concept | the concept of | grasp the concept | a new concept",
  ),
  conflict: W(
    "con=com- flict",
    "conflict between | armed conflict | come into conflict with | resolve a conflict",
  ),
  consist: W(
    "con=com- sist",
    "consist of | consist mainly of | consist entirely of",
  ),
  constitute: W(
    "con=com- stitut",
    "constitute a threat | constitute a major part of | constitute a risk",
  ),
  consumer: W(
    "con=com- sum -er",
    "consumer goods | consumer demand | consumer spending | consumer protection",
  ),
  context: W(
    "con=com- text",
    "in the context of | out of context | historical context | social context",
  ),
  contract: W(
    "con=com- tract",
    "sign a contract | break a contract | under contract | an employment contract",
  ),
  controversial: W(
    "contro=contra- vers -ial=-al",
    "highly controversial | a controversial issue | a controversial decision | remain controversial",
  ),
  create: W(
    "cre -ate",
    "create jobs | create opportunities | create a problem | create a sense of",
  ),
  criticise: W(
    "critic -ise",
    "criticise someone for | widely criticised | strongly criticise | heavily criticised",
  ),
  data: W(
    "dat -a=-s",
    "collect data | data analysis | the data shows | personal data",
  ),
  define: W(
    "de- fin",
    "clearly define | define as | hard to define | a defined role",
  ),
  deforestation: W(
    "de- forest -ation",
    "tropical deforestation | the rate of deforestation | cause deforestation | combat deforestation",
  ),
  derive: W("de- rive", "derive from | be derived from | derive pleasure from"),
  deter: W("de- ter", "deter someone from | deter crime | act as a deterrent"),
  disparity: W(
    "dis- par -ity",
    "disparity between | income disparity | a wide disparity | a growing disparity",
  ),
  distribute: W(
    "dis- tribut",
    "distribute to | distribute evenly | widely distributed | distribute food",
  ),
  diverse: W(
    "di=dis- vers",
    "a diverse range of | culturally diverse | highly diverse | a diverse group",
  ),
  economy: W(
    "eco- nomy",
    "the global economy | a strong economy | boost the economy | the economy grows",
  ),
  efficient: W(
    "ef=ex- fic=fac -ient=-ent",
    "energy-efficient | highly efficient | efficient use of | more efficient",
  ),
  emissions: W(
    "e=ex- miss -ion -s",
    "carbon emissions | reduce emissions | greenhouse gas emissions | emissions targets",
  ),
  empathy: W(
    "em=en- pathy",
    "show empathy | empathy for | a lack of empathy | feel empathy",
  ),
  environment: W(
    "en- viron -ment",
    "protect the environment | harm the environment | the natural environment | a working environment",
  ),
  establish: W(
    "establ=stabl -ish",
    "establish a business | establish that | well-established | establish a relationship",
  ),
  estimate: W(
    "estim=aestim -ate",
    "a rough estimate | estimate the cost | it is estimated that | an estimate of",
  ),
  evident: W(
    "e=ex- vid -ent",
    "it is evident that | clearly evident | become evident | evident in",
  ),
  export: W(
    "ex- port",
    "export goods to | a major export | the export market | export earnings",
  ),
  factor: W(
    "fact=fac -or",
    "a key factor | a major factor | a factor in | a contributing factor",
  ),
  finance: W(
    "fin -ance",
    "finance a project | public finance | personal finance | the finance minister",
  ),
  formula: W(
    "form -ula",
    "a formula for | a winning formula | a mathematical formula",
  ),
  function: W(
    "funct -ion",
    "perform a function | function as | normal function | function properly",
  ),
  globalisation: W(
    "global -ise -ation",
    "economic globalisation | the effects of globalisation | the process of globalisation",
  ),
  identify: W(
    "ident -ify",
    "identify the cause | identify with | identify as | be identified",
  ),
  implement: W(
    "im=in- ple -ment",
    "implement a policy | implement changes | implement a plan | fully implemented",
  ),
  income: W(
    "in- come",
    "a low income | household income | a source of income | income tax",
  ),
  indicate: W(
    "in- dic -ate",
    "indicate that | clearly indicate | results indicate | research indicates",
  ),
  individual: W(
    "in=in-not divid -ual=-al",
    "each individual | individual needs | individual rights | an individual approach",
  ),
  inequality: W(
    "in=in-not equal -ity",
    "income inequality | social inequality | gender inequality | reduce inequality",
  ),
  inevitable: W(
    "in=in-not e=ex- vit -able",
    "almost inevitable | it is inevitable that | the inevitable result | seem inevitable",
  ),
  interact: W(
    "inter- act",
    "interact with | interact socially | interact closely",
  ),
  interpret: W(
    "inter- pret",
    "interpret as | interpret data | interpret the results | interpret a dream",
  ),
  investment: W(
    "in- vest -ment",
    "make an investment | investment in | foreign investment | a return on investment",
  ),
  involve: W(
    "in- volv",
    "involve someone in | be involved in | involve risk | directly involved",
  ),
  issue: W(
    "",
    "a key issue | raise an issue | deal with an issue | an issue of",
    [
      "From Old French issue, “a way out”, from Latin exire, to go out.",
      "源自古法文 issue「出口」，拉丁文 exire「走出去」。",
    ],
  ),
  justify: W(
    "just -ify",
    "justify a decision | justify the cost | hard to justify | fully justified",
  ),
  labour: W(
    "",
    "the labour market | manual labour | cheap labour | a labour shortage",
    ["From Latin labor, hard work.", "源自拉丁文 labor「辛苦的工作」。"],
  ),
  legal: W(
    "leg -al",
    "take legal action | legal advice | the legal system | a legal requirement",
  ),
  legislate: W(
    "legis=leg late=lat",
    "legislate against | legislate for | legislate to protect",
  ),
  major: W(
    "maj -or=-ior",
    "play a major role | a major problem | a major cause | major changes",
  ),
  method: W(
    "meth=meta- hod",
    "a teaching method | a method of | use a method | the scientific method",
  ),
  nutrition: W(
    "nutri -tion=-ion",
    "good nutrition | poor nutrition | nutrition and health | a nutrition label",
  ),
  obesity: W(
    "ob- es -ity",
    "childhood obesity | rising obesity | obesity rates | tackle obesity",
  ),
  occur: W(
    "oc=ob- cur",
    "occur in | occur to someone | naturally occurring | frequently occur",
  ),
  offender: W(
    "of=ob- fend -er",
    "a young offender | a first-time offender | a repeat offender | punish offenders",
  ),
  percent: W(
    "per- cent",
    "50 percent of | a ten percent increase | percent of the population",
  ),
  period: W(
    "peri- od=hod",
    "over a period of | for a short period | a trial period | a time period",
  ),
  perspective: W(
    "per- spect -ive",
    "from a different perspective | from my perspective | put into perspective | a historical perspective",
  ),
  policy: W(
    "polic -y",
    "government policy | a policy on | implement a policy | foreign policy",
  ),
  pollution: W(
    "pollut -ion",
    "air pollution | water pollution | reduce pollution | cause pollution",
  ),
  poverty: W(
    "pover -ty",
    "live in poverty | extreme poverty | the poverty line | reduce poverty",
  ),
  prestige: W(
    "",
    "social prestige | gain prestige | lose prestige | a symbol of prestige",
    [
      "From Latin praestigiae, conjuring tricks: something that dazzles people.",
      "源自拉丁文 praestigiae「戲法」：讓人目眩的東西。",
    ],
  ),
  principle: W(
    "prin cip=cept -le",
    "in principle | a basic principle | on principle | a matter of principle",
  ),
  proceed: W("pro- ceed=cess", "proceed to | proceed with | proceed carefully"),
  process: W(
    "pro- cess",
    "in the process of | the process of | the decision-making process | speed up the process",
  ),
  procrastinate: W(
    "pro- crastin -ate",
    "tend to procrastinate | stop procrastinating | procrastinate on",
  ),
  protest: W(
    "pro- test",
    "protest against | a peaceful protest | in protest | a protest march",
  ),
  rehabilitation: W(
    "re- habil -itation=-ation",
    "rehabilitation of offenders | a rehabilitation centre | physical rehabilitation",
  ),
  renewable: W(
    "re- new -able",
    "renewable energy | renewable resources | renewable sources",
  ),
  require: W(
    "re- quire",
    "require someone to | be required to | required by law | as required",
  ),
  research: W(
    "re- search",
    "do research on | carry out research | research shows | research suggests",
  ),
  respond: W(
    "re- spond",
    "respond to | respond quickly | respond positively | respond well to",
  ),
  role: W("", "play a role in | a key role | a role model | a central role", [
    "From French rôle, the roll of paper with an actor's lines.",
    "源自法文 rôle，寫著演員台詞的紙卷。",
  ]),
  routine: W(
    "rout -ine",
    "a daily routine | a morning routine | a routine check | stick to a routine",
  ),
  section: W(
    "sect -ion",
    "a section of | the next section | in this section | a cross-section",
  ),
  sector: W(
    "sect -or",
    "the public sector | the private sector | the service sector | the tourism sector",
  ),
  sedentary: W(
    "sed -entary",
    "a sedentary lifestyle | a sedentary job | sedentary behaviour",
  ),
  significant: W(
    "sign i fic=fac -ant",
    "a significant impact | a significant increase | statistically significant | a significant role",
  ),
  similar: W(
    "simil -ar",
    "similar to | very similar | similar in size | strikingly similar",
  ),
  source: W(
    "",
    "a source of | the main source | an energy source | a reliable source",
    [
      "From Old French sourse, a spring of water, from Latin surgere, to rise.",
      "源自古法文 sourse「泉源」，拉丁文 surgere「升起」。",
    ],
  ),
  specific: W(
    "speci fic=fac -ic",
    "specific to | more specific | a specific example | a specific purpose",
  ),
  structure: W(
    "struct -ure",
    "the structure of | social structure | sentence structure | a clear structure",
  ),
  superior: W("super- -ior", "superior to | far superior | superior quality"),
  sustainable: W(
    "sus=sub- tain -able",
    "sustainable development | sustainable energy | environmentally sustainable | sustainable growth",
  ),
  theory: W(
    "theor -y",
    "in theory | the theory of | develop a theory | test a theory",
  ),
  tourism: W(
    "tour -ism",
    "mass tourism | the tourism industry | eco-tourism | promote tourism",
  ),
  undermine: W(
    "under- mine",
    "undermine confidence | undermine efforts | seriously undermine | undermine the authority of",
  ),
  vary: W(
    "var -y",
    "vary from … to … | vary in | vary widely | vary considerably",
  ),
  waste: W("", "a waste of time | waste money | food waste | reduce waste", [
    "From Latin vastus, empty, deserted.",
    "源自拉丁文 vastus「空的、荒廢的」。",
  ]),
  // emotions
  anxious: W(
    "anx -ious=-ous",
    "anxious about | feel anxious | anxious to do | anxious that",
  ),
  calm: W("", "stay calm | keep calm | calm down | remain calm", [
    "From Greek kauma, the heat of midday, when everything rests.",
    "源自希臘文 kauma「正午的炎熱」：那時一切都靜下來休息。",
  ]),
  confident: W(
    "con=com- fid -ent",
    "confident about | confident that | feel confident | quietly confident",
  ),
  determined: W(
    "de- termin -ed",
    "determined to do | a determined effort | more determined than ever",
  ),
  disappointed: W(
    "dis- appoint -ed",
    "disappointed with | disappointed by | deeply disappointed | disappointed that",
  ),
  embarrassed: W(
    "em=en- barrass -ed",
    "embarrassed about | feel embarrassed | too embarrassed to",
  ),
  exhausted: W(
    "ex- haust -ed",
    "feel exhausted | completely exhausted | physically exhausted | mentally exhausted",
  ),
  frustrated: W(
    "frustr -ate -ed",
    "frustrated with | frustrated by | feel frustrated | become frustrated",
  ),
  grateful: W(
    "grate=grat -ful",
    "grateful for | grateful to someone | deeply grateful | eternally grateful",
  ),
  hesitant: W(
    "hesit=hes -ant",
    "hesitant to do | hesitant about | a little hesitant",
  ),
  overwhelmed: W(
    "over- whelm -ed",
    "overwhelmed by | overwhelmed with | feel overwhelmed | completely overwhelmed",
  ),
  reassured: W(
    "re- as=ad- sure -ed",
    "feel reassured | reassured by | reassured to hear",
  ),
  relieved: W(
    "re- liev -ed",
    "relieved to hear | relieved that | feel relieved | greatly relieved",
  ),
  resilient: W(
    "re- sil -ient=-ent",
    "resilient to | remarkably resilient | emotionally resilient | become more resilient",
  ),
};

/** A part as shown ("as-") and the morpheme it stands for ("ad-"), with its meaning when known. */
export interface ShownPart {
  text: string;
  kind: MorphKind;
  en?: string;
  zh?: string;
}

/** Split an entry's parts into what to show. Unknown pieces (a linking letter such as the "i" in sign-i-fic) are shown plain. */
export function shownParts(parts: string[]): ShownPart[] {
  return parts.map((p) => {
    const [shown, key = shown] = p.split("=");
    const m = MORPHEMES[key];
    const kind: MorphKind =
      m?.[0] ??
      (shown.endsWith("-")
        ? "prefix"
        : shown.startsWith("-")
          ? "suffix"
          : "root");
    const text =
      kind === "prefix" && !shown.endsWith("-")
        ? `${shown}-`
        : kind === "suffix" && !shown.startsWith("-")
          ? `-${shown}`
          : shown;
    return { text, kind, en: m?.[1], zh: m?.[2] };
  });
}

/** The study entry for a word (or its base form), if there is one. */
export function wordStudyOf(word: string): WordStudyEntry | undefined {
  const w = word.trim().toLowerCase();
  return (
    WORD_STUDY[w] ??
    WORD_STUDY[w.replace(/(ies)$/, "y")] ??
    WORD_STUDY[w.replace(/s$/, "")]
  );
}

/**
 * The Discovery word pool: IELTS words first, in priority order.
 *
 * Tier 1 is the first sublist of the Academic Word List (the 60 most frequent academic word
 * families, widely used for IELTS reading and writing). Tier 2 is topic vocabulary that IELTS
 * Writing Task 2 keeps coming back to: environment, technology, education, health, society, crime.
 * The words are ordinary dictionary words; every meaning, definition and sentence here is original,
 * written for Polyglot Lab.
 *
 * Each word belongs to one of the seven sin islands, by the island's topics, so what you discover
 * at base becomes something to conquer on an island.
 */
import type { SinDef, ThemeWord } from "./realms";

export interface PoolWord extends ThemeWord {
  sin: SinDef["id"];
  tier: 1 | 2;
}

type Row = [key: string, pos: string, meaning: string, definition: string, example: string, translation: string, forms?: string[]];

const rows = (sin: SinDef["id"], tier: 1 | 2, list: Row[]): PoolWord[] =>
  list.map(([key, partOfSpeech, meaning, definition, example, exampleTranslation, forms]) => ({ key, word: key, partOfSpeech, meaning, definition, example, exampleTranslation, forms, sin, tier }));

/* ------------------------------ tier 1: AWL sublist 1 ------------------------------ */

const T1: PoolWord[] = [
  ...rows("pride", 1, [
    ["analyse", "v.", "分析", "to study something closely, part by part, to understand it", "The report analyses why sales fell last year.", "這份報告分析了去年銷售下滑的原因。", ["analyses", "analysed", "analysing", "analyze", "analyzed"]],
    ["assess", "v.", "評估、評量", "to judge how good, large or important something is", "Teachers assess each student's progress every term.", "老師每學期評量每位學生的進步。", ["assesses", "assessed", "assessing"]],
    ["assume", "v.", "假定、認為", "to believe something is true without checking it", "Don't assume the shop is open on Sunday.", "別以為那家店星期天有開。", ["assumes", "assumed", "assuming"]],
    ["authority", "n.", "權威、職權", "the power to make decisions or give orders", "Only the manager has the authority to approve refunds.", "只有經理有權核准退款。", ["authorities"]],
    ["concept", "n.", "概念", "a general idea about what something is or how it works", "The concept of time is hard to explain to young children.", "時間這個概念很難向小孩解釋。", ["concepts"]],
    ["define", "v.", "下定義、界定", "to say exactly what a word or idea means", "It is hard to define success in a single sentence.", "很難用一句話界定什麼是成功。", ["defines", "defined", "defining"]],
    ["evident", "adj.", "明顯的", "easy to see or understand; clear", "Her love of music was evident from a young age.", "她從小就明顯熱愛音樂。"],
    ["interpret", "v.", "詮釋、解讀", "to explain or decide what something means", "People interpret the same painting in very different ways.", "同一幅畫，大家的解讀可以很不一樣。", ["interprets", "interpreted", "interpreting"]],
    ["principle", "n.", "原則、原理", "a basic rule or belief that guides how you act", "He refused the money as a matter of principle.", "他基於原則拒絕了那筆錢。", ["principles"]],
    ["theory", "n.", "理論、學說", "a set of ideas that tries to explain why something happens", "Scientists tested the theory with a simple experiment.", "科學家用一個簡單的實驗驗證這個理論。", ["theories"]],
    ["significant", "adj.", "重大的、顯著的", "large or important enough to have an effect", "There has been a significant drop in crime this year.", "今年犯罪率明顯下降。"],
    ["identify", "v.", "找出、辨認", "to recognise and name someone or something", "The app can identify a bird from its song.", "這個應用程式能從鳥叫聲辨認出是哪種鳥。", ["identifies", "identified", "identifying"]],
  ]),
  ...rows("envy", 1, [
    ["similar", "adj.", "相似的", "almost the same as something else, but not exactly", "My sister and I have similar tastes in films.", "我和姊姊喜歡的電影類型很像。"],
    ["vary", "v.", "變化、不同", "to be different in different cases or change over time", "Prices vary from shop to shop.", "每家店的價格都不一樣。", ["varies", "varied", "varying"]],
    ["estimate", "v.", "估計", "to guess a number or amount using what you know", "We estimate that the trip will take three hours.", "我們估計這趟路程要三個小時。", ["estimates", "estimated", "estimating"]],
    ["percent", "n.", "百分之……", "one part in every hundred", "Nearly forty percent of the students walk to school.", "將近四成的學生走路上學。", ["per cent"]],
    ["indicate", "v.", "顯示、指出", "to show that something is true or likely", "The dark clouds indicate that rain is coming.", "烏雲顯示快要下雨了。", ["indicates", "indicated", "indicating"]],
    ["major", "adj.", "主要的、重大的", "very large or important, compared with others", "Traffic is a major problem in the city centre.", "交通是市中心的一大問題。"],
    ["specific", "adj.", "特定的、具體的", "clearly and exactly about one thing, not general", "Can you give me a specific example?", "你可以給我一個具體的例子嗎？"],
    ["factor", "n.", "因素", "one of the things that causes or affects a result", "Cost was the main factor in our decision.", "價錢是我們做決定的主要因素。", ["factors"]],
  ]),
  ...rows("wrath", 1, [
    ["issue", "n.", "議題、問題", "an important subject or problem that people argue about", "Climate change is a global issue.", "氣候變遷是全球性的議題。", ["issues"]],
    ["respond", "v.", "回應、反應", "to say or do something as a reaction", "She didn't respond to my message until the next day.", "她直到隔天才回我的訊息。", ["responds", "responded", "responding"]],
    ["legal", "adj.", "合法的、法律上的", "allowed by law, or connected with the law", "Is it legal to park here at night?", "晚上在這裡停車合法嗎？"],
    ["legislate", "v.", "立法", "to make a new law about something", "The government plans to legislate against plastic bags.", "政府打算立法禁止塑膠袋。", ["legislates", "legislated", "legislating"]],
    ["policy", "n.", "政策、方針", "a plan of action agreed by a government or company", "The school has a strict policy on phones in class.", "學校對上課用手機有嚴格的規定。", ["policies"]],
    ["contract", "n.", "合約", "a written legal agreement between people or companies", "He signed a two-year contract with the club.", "他和球隊簽了兩年的合約。", ["contracts"]],
  ]),
  ...rows("sloth", 1, [
    ["process", "n.", "過程、程序", "a series of actions done to reach a result", "Learning a language is a slow process.", "學語言是個緩慢的過程。", ["processes"]],
    ["method", "n.", "方法", "a planned way of carrying out a task", "This method of cooking keeps the vegetables crisp.", "這種烹調方式能讓蔬菜保持爽脆。", ["methods"]],
    ["function", "n.", "功能、作用", "the job or purpose that something has", "The main function of the heart is to pump blood.", "心臟的主要功能是輸送血液。", ["functions"]],
    ["proceed", "v.", "繼續進行", "to continue or go on to the next stage", "After the break, the meeting proceeded as planned.", "休息過後，會議照計畫繼續進行。", ["proceeds", "proceeded", "proceeding"]],
    ["occur", "v.", "發生", "to happen, often without being planned", "Most accidents occur close to home.", "大多數意外都發生在住家附近。", ["occurs", "occurred", "occurring"]],
    ["require", "v.", "需要、要求", "to need something, or to make it necessary", "This job requires good communication skills.", "這份工作需要良好的溝通能力。", ["requires", "required", "requiring"]],
    ["establish", "v.", "建立、創立", "to start something that is meant to last", "The company was established in 1998.", "這家公司創立於 1998 年。", ["establishes", "established", "establishing"]],
    ["structure", "n.", "結構", "the way the parts of something are arranged", "A good essay has a clear structure.", "好的文章結構清楚。", ["structures"]],
    ["formula", "n.", "公式、方程式", "a fixed set of signs or steps used to work something out", "Use this formula to find the area of a circle.", "用這個公式算出圓的面積。", ["formulas", "formulae"]],
    ["period", "n.", "期間、時期", "a length of time", "The museum is closed for a short period each winter.", "博物館每年冬天會短暫休館一段時間。", ["periods"]],
  ]),
  ...rows("greed", 1, [
    ["economy", "n.", "經濟", "the system of money, trade and work in a country", "Tourism is important to the local economy.", "觀光業對當地經濟很重要。", ["economies"]],
    ["finance", "n.", "財務、金融", "the management of money, especially large amounts", "She studied finance at university.", "她大學念的是財務金融。", ["finances"]],
    ["income", "n.", "收入", "money you receive regularly, for example from work", "Rent takes up half of his monthly income.", "房租佔了他月收入的一半。", ["incomes"]],
    ["export", "v.", "出口", "to sell goods to another country", "The country exports coffee and rice.", "這個國家出口咖啡和稻米。", ["exports", "exported", "exporting"]],
    ["benefit", "n.", "好處、利益", "a good result or advantage you get from something", "Regular exercise has many health benefits.", "規律運動對健康有很多好處。", ["benefits"]],
    ["labour", "n.", "勞動、勞工", "work, especially hard physical work, or the people who do it", "The farm relies on seasonal labour.", "這座農場靠季節性的勞力。", ["labor"]],
    ["sector", "n.", "部門、產業", "one part of a country's economy or business", "Jobs in the technology sector are growing fast.", "科技業的工作機會成長得很快。", ["sectors"]],
    ["available", "adj.", "可取得的、有空的", "able to be used, bought or reached", "Tickets are available online.", "票可以在網路上買到。"],
    ["distribute", "v.", "分發、分配", "to give or share things out among people", "Volunteers distributed food to the families.", "志工把食物分發給各個家庭。", ["distributes", "distributed", "distributing"]],
    ["source", "n.", "來源", "the place or thing that something comes from", "The river is the town's main source of water.", "這條河是鎮上主要的水源。", ["sources"]],
  ]),
  ...rows("gluttony", 1, [
    ["consist", "v.", "由……組成", "to be made of particular parts (used with \"of\")", "The team consists of five players.", "這支隊伍由五名選手組成。", ["consists", "consisted", "consisting"]],
    ["constitute", "v.", "構成", "to form or be the parts that make up a whole", "Women constitute half of the workforce.", "女性佔了勞動人口的一半。", ["constitutes", "constituted", "constituting"]],
    ["data", "n.", "資料、數據", "facts and numbers collected to be studied", "The app collects data about how you sleep.", "這個應用程式會收集你的睡眠資料。"],
    ["research", "n.", "研究", "careful study done to find new facts", "Her research focuses on ocean plastic.", "她的研究聚焦在海洋塑膠。"],
    ["area", "n.", "地區、領域", "a part of a place, or a subject of study", "There are few shops in this area.", "這一區的商店很少。", ["areas"]],
    ["section", "n.", "部分、區段", "one of the parts something is divided into", "Read the first section of the article.", "讀這篇文章的第一個段落。", ["sections"]],
    ["environment", "n.", "環境、自然環境", "the natural world of land, air, water, plants and animals", "Cars that burn less fuel are better for the environment.", "比較省油的車對環境比較好。"],
    ["derive", "v.", "源自、取得", "to get something from a particular source", "Many English words derive from Latin.", "許多英文單字源自拉丁文。", ["derives", "derived", "deriving"]],
  ]),
  ...rows("lust", 1, [
    ["individual", "n.", "個人", "one person, considered separately from a group", "Every individual has the right to vote.", "每個人都有投票的權利。", ["individuals"]],
    ["involve", "v.", "涉及、牽涉", "to include someone or something as a necessary part", "The job involves a lot of travel.", "這份工作需要經常出差。", ["involves", "involved", "involving"]],
    ["role", "n.", "角色、作用", "the part or job someone or something has in a situation", "Parents play a key role in a child's education.", "父母在孩子的教育中扮演關鍵角色。", ["roles"]],
    ["context", "n.", "情境、上下文", "the situation or words around something that help explain it", "You can often guess a word's meaning from its context.", "你常能從上下文猜出字義。", ["contexts"]],
    ["create", "v.", "創造", "to make something new exist", "The new park will create a quiet space for families.", "新公園會為家庭創造一個安靜的空間。", ["creates", "created", "creating"]],
    ["approach", "n.", "方法、處理方式", "a way of dealing with a problem or task", "We need a fresh approach to this problem.", "我們需要用新的方式處理這個問題。", ["approaches"]],
  ]),
];

/* --------------------------- tier 2: Writing Task 2 topics -------------------------- */

const T2: PoolWord[] = [
  ...rows("pride", 2, [
    ["justify", "v.", "證明……正當、為……辯護", "to give a good reason for a decision or action", "How can they justify such high prices?", "他們要怎麼解釋這麼高的價格？", ["justifies", "justified", "justifying"]],
    ["controversial", "adj.", "有爭議的", "causing a lot of public disagreement", "Testing on animals is a controversial topic.", "動物實驗是個有爭議的議題。"],
    ["perspective", "n.", "觀點、角度", "a particular way of thinking about something", "Living abroad gave me a new perspective on my own country.", "住在國外讓我用新的角度看自己的國家。", ["perspectives"]],
    ["compelling", "adj.", "有說服力的", "so strong or interesting that you have to believe or notice it", "She made a compelling case for longer school holidays.", "她提出了很有說服力的理由支持延長學校假期。"],
    ["inevitable", "adj.", "必然的、無法避免的", "certain to happen and impossible to stop", "Some mistakes are inevitable when you learn something new.", "學新東西時，有些錯誤是難免的。"],
    ["undermine", "v.", "削弱、暗中破壞", "to slowly make something weaker or less effective", "Constant criticism can undermine a child's confidence.", "不斷的批評會慢慢削弱孩子的自信。", ["undermines", "undermined", "undermining"]],
  ]),
  ...rows("envy", 2, [
    ["inequality", "n.", "不平等", "an unfair difference between groups in money, chances or rights", "The gap between rich and poor shows growing inequality.", "貧富差距顯示不平等日益嚴重。", ["inequalities"]],
    ["disparity", "n.", "差距、懸殊", "a large and often unfair difference between two things", "There is a wide disparity in pay between the two jobs.", "這兩份工作的薪資差距很大。", ["disparities"]],
    ["competitive", "adj.", "競爭激烈的、好勝的", "involving people trying hard to be more successful than others", "Getting into medical school is very competitive.", "考進醫學院競爭非常激烈。"],
    ["ambition", "n.", "抱負、野心", "a strong wish to achieve something", "Her ambition is to open her own restaurant.", "她的抱負是開一間自己的餐廳。", ["ambitions"]],
    ["prestige", "n.", "聲望、威望", "the respect people feel for someone because of success or quality", "Some students choose a university for its prestige.", "有些學生選大學是看名聲。"],
    ["superior", "adj.", "較優越的、更好的", "better in quality than something else", "This camera produces superior pictures in low light.", "這台相機在光線不足時拍得更好。"],
  ]),
  ...rows("wrath", 2, [
    ["deter", "v.", "嚇阻、使打消念頭", "to make someone decide not to do something", "Bright lights can deter burglars.", "明亮的燈光可以嚇阻小偷。", ["deters", "deterred", "deterring"]],
    ["offender", "n.", "罪犯、違規者", "a person who has broken the law", "Young offenders may do community work instead of prison.", "年輕的犯罪者可以用社區服務代替坐牢。", ["offenders"]],
    ["rehabilitation", "n.", "更生、復健", "helping someone return to a normal life after prison, illness or injury", "The programme focuses on rehabilitation, not punishment.", "這個計畫的重點是更生，而不是懲罰。"],
    ["conflict", "n.", "衝突", "a serious disagreement or fight between people or groups", "The two neighbours were in conflict over the fence.", "兩個鄰居為了圍籬起了衝突。", ["conflicts"]],
    ["protest", "n.", "抗議", "a public act showing strong disagreement", "Thousands joined the protest against the new airport.", "數千人參加了反對新機場的抗議。", ["protests"]],
    ["criticise", "v.", "批評", "to say what you think is wrong with someone or something", "The film was criticised for being too long.", "這部電影被批評太冗長。", ["criticises", "criticised", "criticising", "criticize", "criticized"]],
  ]),
  ...rows("sloth", 2, [
    ["sedentary", "adj.", "久坐的、不愛活動的", "involving a lot of sitting and very little exercise", "Office workers often lead a sedentary lifestyle.", "上班族常常過著久坐不動的生活。"],
    ["automation", "n.", "自動化", "the use of machines and computers to do work instead of people", "Automation has replaced many factory jobs.", "自動化取代了許多工廠的工作。"],
    ["procrastinate", "v.", "拖延", "to keep delaying something you should do", "I always procrastinate when I have a big essay to write.", "每次要寫長篇報告我都會一直拖。", ["procrastinates", "procrastinated", "procrastinating"]],
    ["efficient", "adj.", "有效率的", "working well without wasting time, money or energy", "Trains are a more efficient way to move goods.", "火車是更有效率的貨運方式。"],
    ["routine", "n.", "例行公事、日常作息", "the usual order in which you do things each day", "A morning routine helps me start the day calmly.", "固定的晨間作息讓我能平靜地開始一天。", ["routines"]],
    ["implement", "v.", "實施、執行", "to put a plan or decision into action", "The city will implement the new recycling rules next year.", "市政府明年會實施新的回收規定。", ["implements", "implemented", "implementing"]],
  ]),
  ...rows("greed", 2, [
    ["sustainable", "adj.", "可持續的、永續的", "able to continue for a long time without harming nature", "We need more sustainable ways of farming.", "我們需要更永續的耕作方式。"],
    ["renewable", "adj.", "可再生的", "coming from a natural source that does not run out, like sun or wind", "The town gets most of its power from renewable energy.", "這個鎮大部分電力來自再生能源。"],
    ["globalisation", "n.", "全球化", "the way trade, ideas and culture spread and connect across the world", "Globalisation has made it easy to buy food from other countries.", "全球化讓我們很容易買到別國的食物。", ["globalization"]],
    ["consumer", "n.", "消費者", "a person who buys goods or services", "Consumers are paying more attention to where products come from.", "消費者越來越注意產品的來源。", ["consumers"]],
    ["poverty", "n.", "貧窮", "the state of having too little money for basic needs", "Education is one of the best ways out of poverty.", "教育是脫離貧窮最好的方法之一。"],
    ["investment", "n.", "投資", "money or time put into something to get a benefit later", "Learning a language is an investment in your future.", "學語言是對未來的投資。", ["investments"]],
  ]),
  ...rows("gluttony", 2, [
    ["obesity", "n.", "肥胖（症）", "the condition of being so overweight that it harms your health", "Fast food is often blamed for rising obesity.", "肥胖率上升常被歸咎於速食。"],
    ["pollution", "n.", "污染", "damage to air, water or land caused by harmful substances", "Air pollution is worst in the city during winter.", "城市的空氣污染在冬天最嚴重。"],
    ["deforestation", "n.", "森林砍伐", "the cutting down of large areas of trees", "Deforestation destroys the homes of many animals.", "砍伐森林摧毀了許多動物的棲地。"],
    ["emissions", "n.", "排放（物）", "gas or other substances sent out into the air", "The new buses produce almost no emissions.", "新公車幾乎不會排放廢氣。", ["emission"]],
    ["waste", "n.", "浪費、廢棄物", "using too much of something, or the things thrown away", "A third of the food we buy ends up as waste.", "我們買的食物有三分之一最後被丟掉。"],
    ["nutrition", "n.", "營養", "the food you need to stay healthy and grow", "Good nutrition is important for young children.", "良好的營養對幼兒很重要。"],
  ]),
  ...rows("lust", 2, [
    ["community", "n.", "社區、群體", "the people who live in one place or share an interest", "The library is the heart of our community.", "圖書館是我們社區的中心。", ["communities"]],
    ["diverse", "adj.", "多元的、各式各樣的", "including many different kinds of people or things", "London is one of the most diverse cities in the world.", "倫敦是世界上最多元的城市之一。"],
    ["interact", "v.", "互動", "to talk or work together with someone", "Children learn by interacting with each other.", "孩子透過彼此互動來學習。", ["interacts", "interacted", "interacting"]],
    ["empathy", "n.", "同理心", "the ability to understand and share another person's feelings", "Good nurses show empathy towards their patients.", "好的護理師對病人有同理心。"],
    ["appealing", "adj.", "吸引人的", "attractive or interesting", "The idea of working from home is appealing to many people.", "在家工作的想法對很多人很有吸引力。"],
    ["tourism", "n.", "觀光業、旅遊", "the business of providing services for people on holiday", "Tourism brings jobs but also crowds to the island.", "觀光業為島上帶來工作，也帶來人潮。"],
  ]),
];

/** Discovery order: tier 1, then tier 2. */
export const IELTS_POOL: PoolWord[] = [...T1, ...T2];

export const poolCardId = (key: string) => `ielts-${key}`;
export const poolWordByKey = (key: string) => IELTS_POOL.find((w) => w.key === key);

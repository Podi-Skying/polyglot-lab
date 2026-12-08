/**
 * Summary completion passages (Kai, 2026-12-08): a typed cloze needs more than one sentence, or several words
 * fit the gap ("Scientists tested the ___" takes theory, hypothesis or idea). Each passage is two to four
 * linked sentences on one topic, in the style of IELTS summary completion, with up to three gaps for words
 * from the IELTS pool. The sentences around a gap are written to point at one word.
 *
 * `answer` is the form the sentence needs ("analysed", not "analyse"). `alts` are other words that still fit
 * the passage: typed exactly, they count as right but leave the card where it is (like a synonym), so the
 * learner is never marked wrong for a good answer. All passages are original, written for Polyglot Lab.
 */

export interface ClozeGap {
  /** The IELTS pool key (ieltsPool.ts), which is also the card's word. */
  key: string;
  answer: string;
  alts?: string[];
}

export interface ClozePassage {
  id: string;
  /** The text, with {0}, {1}, {2} where the gaps go. */
  text: string;
  gaps: ClozeGap[];
}

const p = (id: string, text: string, ...gaps: ClozeGap[]): ClozePassage => ({ id, text, gaps });
const g = (key: string, answer = key, alts: string[] = []): ClozeGap => ({ key, answer, ...(alts.length ? { alts } : {}) });

export const CLOZE_PASSAGES: ClozePassage[] = [
  /* ------------------------------ Pride: judgement, argument ------------------------------ */
  p(
    "falling-objects",
    "For centuries, people simply {0} that heavy objects fall faster than light ones, without ever checking. According to a famous story, Galileo tested a different {1}: that all objects fall at the same speed unless the air slows them down. When two balls of very different weights hit the ground together, it became {2} that the old belief was wrong.",
    g("assume", "assumed", ["believed", "thought", "supposed"]),
    g("theory", "theory", ["hypothesis", "idea", "explanation"]),
    g("evident", "evident", ["clear", "obvious", "apparent"]),
  ),
  p(
    "dictionary-writers",
    "Dictionary writers have a difficult job: they must {0} every word in a few short, clear sentences. A simple object such as a chair is easy to describe, but an abstract {1} like freedom or fairness has no shape to point at. Even a good definition can cause problems, because readers from different backgrounds may {2} the same words in quite different ways.",
    g("define", "define", ["explain"]),
    g("concept", "concept", ["idea", "notion"]),
    g("interpret", "interpret", ["understand", "read"]),
  ),
  p(
    "river-plastic",
    "The research team collected water from twenty rivers and {0} every sample in the laboratory, looking for tiny pieces of plastic. Using a special microscope, they {1} more than thirty different types of plastic, most of them from food packaging. Rivers flowing out of large cities showed a {2} rise in plastic, far too large to be explained by chance.",
    g("analyse", "analysed", ["analyzed", "examined", "tested", "studied", "checked"]),
    g("identify", "identified", ["found", "detected", "discovered", "recognised", "recognized"]),
    g("significant", "significant", ["sharp", "large", "major", "marked", "dramatic", "big"]),
  ),
  p(
    "referee",
    "In a football match, only the referee has the {0} to stop the game and send a player off. Good referees follow one basic {1}: treat both teams in exactly the same way, whatever the score. After each game, experienced officials watch a recording to {2} how well the referee did.",
    g("authority", "authority", ["power", "right"]),
    g("principle", "principle", ["rule"]),
    g("assess", "assess", ["judge", "evaluate", "check", "review"]),
  ),
  p(
    "new-airport",
    "The plan to build a new airport near the city has become highly {0}, with residents split almost exactly in half. Supporters say the thousands of new jobs {1} the extra noise and the huge cost. Opponents fear that the airport will {2} years of careful work to protect the wetlands next to it.",
    g("controversial", "controversial", ["divisive", "contentious"]),
    g("justify", "justify", ["outweigh", "excuse"]),
    g("undermine", "undermine", ["destroy", "damage", "ruin", "waste", "undo"]),
  ),
  p(
    "robots-and-work",
    "Some people believe that robots taking over human jobs is {0}, and that nothing can stop it. It helps to look at the question from a historian's {1}, because new machines have changed work many times before. The evidence from the past is {2}: each time, some old jobs disappeared, but new kinds of work appeared in their place.",
    g("inevitable", "inevitable", ["unavoidable", "certain"]),
    g("perspective", "perspective", ["viewpoint", "view", "point of view", "angle"]),
    g("compelling", "compelling", ["convincing", "clear", "strong", "persuasive"]),
  ),

  /* ------------------------------ Envy: comparison, competition ------------------------------ */
  p(
    "coffee-prices",
    "The price of a cup of coffee can {0} a great deal from one country to another. Economists {1} that a cup in some northern European cities costs about four times as much as one in parts of Southeast Asia, although exact figures are hard to collect. Even within one city, coffee at the airport is often thirty {2} more expensive than in an ordinary café.",
    g("vary", "vary", ["differ", "change"]),
    g("estimate", "estimate", ["calculate", "believe", "think", "reckon"]),
    g("percent", "percent", ["per cent"]),
  ),
  p(
    "cycling-to-work",
    "Recent surveys {0} that more young people are choosing to cycle to work. Cost is a {1} reason: a bicycle is far cheaper to run than a car. Another {2} is health, since many riders say cycling keeps them fit without a gym.",
    g("indicate", "indicate", ["show", "suggest", "reveal"]),
    g("major", "major", ["main", "big", "key", "important"]),
    g("factor", "factor", ["reason"]),
  ),
  p(
    "twins",
    "The twins look so {0} that even their teachers mix them up. To tell them apart, one teacher looks for a {1} detail: a small scar above one twin's left eye. In school tests, neither twin is {2} to the other, as their marks are almost always the same.",
    g("similar", "similar", ["alike"]),
    g("specific", "specific", ["particular", "small", "tiny"]),
    g("superior", "superior"),
  ),
  p(
    "rich-and-poor",
    "Income {0} has grown in many countries, as the richest families gain far more than everyone else. In some cities there is a striking {1} in how long people live: residents of wealthy areas can expect to live more than ten years longer than those in poor areas nearby.",
    g("inequality", "inequality"),
    g("disparity", "disparity", ["difference", "gap"]),
  ),
  p(
    "music-schools",
    "Getting into the top music schools is extremely {0}, with hundreds of young players applying for every place. For many of them, a place at such a school is their greatest {1}, and they practise for hours every day to achieve it. The {2} of these schools is so high that their students are often offered work before they graduate.",
    g("competitive", "competitive", ["difficult", "hard", "tough"]),
    g("ambition", "ambition", ["dream", "goal", "aim", "wish"]),
    g("prestige", "prestige", ["reputation", "status"]),
  ),

  /* ------------------------------ Wrath: conflict, law ------------------------------ */
  p(
    "noisy-bars",
    "Noise from late-night bars has become a serious {0} in the old town, where residents complain that they cannot sleep. The city council {1} by holding a public meeting to hear from both sides. It then introduced a new {2}: bars in residential streets must close their doors and windows after ten o'clock.",
    g("issue", "issue", ["problem"]),
    g("respond", "responded", ["reacted", "replied"]),
    g("policy", "policy", ["rule", "law", "regulation"]),
  ),
  p(
    "young-workers",
    "In many countries it is {0} for fourteen-year-olds to do light work, such as delivering newspapers, for a few hours a week. Governments {1} to protect these young workers, passing laws that limit their hours and the jobs they may do. Before starting, a young worker should also sign a {2} that clearly states their pay and duties.",
    g("legal", "legal", ["allowed", "permitted", "lawful"]),
    g("legislate", "legislate", ["act"]),
    g("contract", "contract", ["agreement"]),
  ),
  p(
    "after-prison",
    "Long prison sentences are supposed to {0} people from committing crimes in the first place. But when an {1} is released without any support, they often return to crime within a year or two. Programmes of {2}, such as job training and counselling, help former prisoners build a normal life again.",
    g("deter", "deter", ["discourage", "stop", "prevent"]),
    g("offender", "offender", ["inmate", "ex-prisoner"]),
    g("rehabilitation", "rehabilitation"),
  ),
  p(
    "music-classes",
    "When the school decided to cancel its music classes, a {0} quickly grew between parents and the head teacher. Hundreds of students joined a peaceful {1} outside the gates, holding signs and singing. Local newspapers also {2} the decision, calling it short-sighted.",
    g("conflict", "conflict", ["dispute", "disagreement", "argument", "row"]),
    g("protest", "protest", ["demonstration", "march"]),
    g("criticise", "criticised", ["criticized", "attacked"]),
  ),

  /* ------------------------------ Sloth: process, habits ------------------------------ */
  p(
    "handmade-paper",
    "Making paper by hand is a slow {0} that has hardly changed in centuries. It {1} only a few simple materials: old cloth or plant fibres, plenty of water and a fine screen. Once the wet sheets have dried, the workers {2} to the final stage, pressing them flat and smooth.",
    g("process", "process", ["craft", "job", "task"]),
    g("require", "requires", ["needs", "uses"]),
    g("proceed", "proceed", ["move", "go", "continue", "pass"]),
  ),
  p(
    "right-angles",
    "Ancient builders had no calculators, but they had a clever {0} for making a perfect right angle: a rope tied with twelve equally spaced knots. Today, students learn the same idea as a {1}: a² + b² = c². Both the rope and the equation serve the same {2}, which is to check that a corner is truly square.",
    g("method", "method", ["way", "technique", "trick"]),
    g("formula", "formula", ["equation", "rule"]),
    g("function", "function", ["purpose"]),
  ),
  p(
    "earthquake-warnings",
    "Large earthquakes {0} most often along the edges of the plates that make up the Earth's surface. In Japan, scientists studied written records covering a {1} of more than a thousand years to understand where and how often they strike. These records helped the country {2} an early-warning system that still protects millions of people.",
    g("occur", "occur", ["happen"]),
    g("period", "period", ["span"]),
    g("establish", "establish", ["build", "create", "develop", "set up"]),
  ),
  p(
    "honeycomb",
    "The {0} of a honeycomb, made of thousands of six-sided cells, is remarkably {1}: the bees store the most honey while using the least possible wax. Engineers have copied this design to make strong but light panels for aircraft.",
    g("structure", "structure", ["shape", "design", "pattern"]),
    g("efficient", "efficient"),
  ),
  p(
    "office-workers",
    "Many office workers lead a {0} life, sitting at a desk for eight hours or more each day. Doctors suggest adding a short walk to your daily {1}, for example straight after lunch. The hardest part is starting: many people {2}, telling themselves they will begin next week.",
    g("sedentary", "sedentary", ["inactive"]),
    g("routine", "routine", ["schedule"]),
    g("procrastinate", "procrastinate", ["delay", "wait", "hesitate"]),
  ),
  p(
    "self-checkouts",
    "The supermarket chain plans to {0} self-service checkouts in all of its shops by next year. Many cashiers fear that this kind of {1} will cost them their jobs, although the company has promised to move them to other roles.",
    g("implement", "implement", ["introduce", "install"]),
    g("automation", "automation", ["technology"]),
  ),

  /* ------------------------------ Greed: wealth, trade, resources ------------------------------ */
  p(
    "chile",
    "Chile's {0} depends heavily on copper, which makes up a large share of everything the country sells abroad. It also {1} large amounts of fruit and wine, mostly to Asia, North America and Europe. Tourism is another growing {2}, as more visitors come to see the Andes and the glaciers of Patagonia.",
    g("economy", "economy"),
    g("export", "exports", ["sells", "ships"]),
    g("sector", "sector", ["industry", "business"]),
  ),
  p(
    "farm-work",
    "Before machines arrived, farm {0} was hard and badly paid. Many farm workers earned an {1} so small that their children had to work in the fields too. Today, the managers of large farms need a good knowledge of {2}, such as loans and budgets, as well as of crops and animals.",
    g("labour", "labour", ["labor", "work"]),
    g("income", "income"),
    g("finance", "finance", ["accounting", "money"]),
  ),
  p(
    "canals",
    "Rain is the main {0} of fresh water for most farms. In dry regions, a network of canals {1} river water across the fields, so that every farmer receives a fair share.",
    g("source", "source", ["supply"]),
    g("distribute", "distributes", ["carries", "spreads", "shares", "delivers"]),
  ),
  p(
    "online-courses",
    "Many university courses are now {0} online, free of charge, to anyone with an internet connection. Their greatest {1} is flexibility: learners can study at any time of day, wherever they live.",
    g("available", "available", ["offered", "accessible", "open"]),
    g("benefit", "benefit", ["advantage", "strength"]),
  ),
  p(
    "wind-farms",
    "Many countries want their energy supply to become more {0}, so that it can last for generations without harming nature. {1} sources such as wind and sunlight will never run out, unlike coal or oil. Building a wind farm needs a large {2} at the start, but its running costs are low.",
    g("sustainable", "sustainable", ["green"]),
    g("renewable", "Renewable", ["clean", "natural"]),
    g("investment", "investment", ["sum"]),
  ),
  p(
    "a-shirt",
    "Because of {0}, a shirt sold in London may be designed in Sweden, made from Indian cotton and sewn in Bangladesh. For the {1}, this usually means lower prices and more choice in the shops. Supporters argue that factory jobs have lifted millions of families out of {2}, although wages in many factories remain low.",
    g("globalisation", "globalisation", ["globalization"]),
    g("consumer", "consumer", ["shopper", "buyer", "customer"]),
    g("poverty", "poverty"),
  ),

  /* ------------------------------ Gluttony: consumption, environment ------------------------------ */
  p(
    "a-cake",
    "A simple sponge cake {0} of just four things: flour, sugar, eggs and butter. Together, these ingredients {1} almost the whole weight of the cake. Its sweetness is {2} from sugar cane or sugar beet, plants that grow in very different climates.",
    g("consist", "consists"),
    g("constitute", "constitute", ["form", "make"]),
    g("derive", "derived", ["obtained", "taken", "made"]),
  ),
  p(
    "arctic-ice",
    "{0} collected by satellites shows that the sea ice in the Arctic is shrinking. More {1} is needed to understand how this will affect animals such as polar bears and seals. This {2} of science is changing quickly as new tools become available.",
    g("data", "Data", ["information", "evidence"]),
    g("research", "research", ["study", "work"]),
    g("area", "area", ["field", "branch"]),
  ),
  p(
    "school-library",
    "Our school library has opened a new {0} for books about nature, on the second floor. Many of the books explain how ordinary people can protect the {1}, from saving water to planting trees.",
    g("section", "section", ["area", "shelf", "part", "corner", "room"]),
    g("environment", "environment", ["planet", "earth", "nature"]),
  ),
  p(
    "school-meals",
    "Rates of childhood {0} have risen in many countries, as children eat more sugary snacks and play outside less. Schools can help by teaching basic {1}, so that pupils understand what a balanced meal looks like. Planning meals carefully at home also cuts food {2}, because less is bought only to be thrown away.",
    g("obesity", "obesity"),
    g("nutrition", "nutrition"),
    g("waste", "waste"),
  ),
  p(
    "air-and-forests",
    "Air {0} in big cities is often worst on still winter days, when smoke and dust cannot blow away. Far from the cities, {1} in tropical regions removes forests that would normally absorb carbon dioxide. Cutting {2} from cars and factories is therefore only half the answer: protecting trees matters too.",
    g("pollution", "pollution"),
    g("deforestation", "deforestation", ["logging"]),
    g("emissions", "emissions"),
  ),

  /* ------------------------------ Lust: people, relationships ------------------------------ */
  p(
    "guessing-words",
    "When you meet a new word, the {0} around it often tells you what it means. Teachers who use this {1} ask students to guess the meaning before they open a dictionary. Some students then {2} their own example sentences to help them remember the word.",
    g("context", "context", ["sentence", "text", "words"]),
    g("approach", "approach", ["method", "way", "technique"]),
    g("create", "create", ["write", "make"]),
  ),
  p(
    "team-sports",
    "Team sports teach each {0} to think about the group, not only about themselves. Every player has a clear {1}, whether defending, attacking or keeping goal. A good coach will also {2} everyone in decisions, so that no player feels left out.",
    g("individual", "individual", ["player", "person", "member", "child"]),
    g("role", "role", ["job", "position", "part"]),
    g("involve", "involve", ["include"]),
  ),
  p(
    "summer-festival",
    "Our town has a very {0} population, with families from more than forty countries. Every summer, the local {1} celebrates this with a festival of food and music from around the world. The festival has also boosted {2}, bringing thousands of visitors to the area each year.",
    g("diverse", "diverse", ["mixed", "varied", "international", "multicultural"]),
    g("community", "community", ["council", "town"]),
    g("tourism", "tourism", ["business", "trade"]),
  ),
  p(
    "therapy-dogs",
    "Children who regularly {0} with animals often develop strong {1}, because they learn to notice how another living thing is feeling. This is one reason why visits from therapy dogs have become an {2} idea for many hospitals and schools.",
    g("interact", "interact", ["play"]),
    g("empathy", "empathy", ["compassion"]),
    g("appealing", "appealing", ["attractive", "interesting", "exciting"]),
  ),
];

export const passageForKey = (key: string) => CLOZE_PASSAGES.find((x) => x.gaps.some((gap) => gap.key === key));

/** The passage split into text and gap numbers: "a {0} b" → ["a ", 0, " b"]. */
export function passageSegments(text: string): (string | number)[] {
  return text.split(/\{(\d)\}/).map((part, i) => (i % 2 ? Number(part) : part)).filter((x) => x !== "");
}

/** The passage with every gap filled with its answer. */
export const fillPassage = (x: ClozePassage) => x.text.replace(/\{(\d)\}/g, (_, i) => x.gaps[Number(i)].answer);

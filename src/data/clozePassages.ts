/**
 * Summary completion passages (Kai, 2026-12-08): a typed cloze needs more than one sentence, or several words
 * fit the gap ("Scientists tested the ___" takes theory, hypothesis or idea). Each passage is three linked
 * sentences on one topic, in the style of IELTS summary completion, with five words from the IELTS pool
 * (or, in the last three, the emotions theme). Every pool and emotions word is in one or two passages. The sentences around a gap are written to point at one word.
 *
 * `answer` is the form the sentence needs ("analysed", not "analyse"). `alts` are other words that still fit
 * the passage: typed exactly, they count as right but leave the card where it is (like a synonym), so the
 * learner is never marked wrong for a good answer. All passages are original, written for Polyglot Lab.
 */

export interface ClozeGap {
  /** The card's word in lower case: an IELTS pool key (ieltsPool.ts) or an emotions theme word (realms.ts). */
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
    "For centuries, scholars simply {0} that heavy objects fall faster than light ones, and few thought to test this {1}. When later scientists carefully {2} the speed of falling balls, they found no {3} difference between heavy and light ones as long as the air did not slow them down. It became {4} that an idea accepted for two thousand years had been wrong.",
    g("assume", "assumed", ["believed", "thought", "supposed"]),
    g("theory", "theory", ["idea", "belief", "claim", "hypothesis"]),
    g("analyse", "analysed", ["analyzed", "measured", "studied", "examined", "timed", "recorded"]),
    g("significant", "significant", ["real", "major", "noticeable", "big", "large"]),
    g("evident", "evident", ["clear", "obvious", "apparent"]),
  ),
  p(
    "dictionary-writers",
    "Dictionary writers must {0} each word in a few clear sentences, which is far harder for an abstract {1} such as fairness than for an everyday object such as a chair. They follow one basic {2}: a definition should never use a word that is harder than the word it explains. To {3} which meanings people really use, they study millions of real sentences, because readers often {4} the same word in different ways.",
    g("define", "define", ["explain", "describe"]),
    g("concept", "concept", ["idea", "notion"]),
    g("principle", "principle", ["rule"]),
    g("identify", "identify", ["find", "discover", "establish", "decide", "see"]),
    g("interpret", "interpret", ["understand", "read", "use"]),
  ),
  p(
    "referees",
    "In professional football, the referee has the {0} to stop play and send players off, but a decision can quickly become {1} when television replays show a different picture. Video assistants now {2} difficult moments, and the referee must be able to {3} every major decision to both teams. Critics argue that these long reviews {4} the flow of the game, while supporters say that fair results matter more.",
    g("authority", "authority", ["power", "right"]),
    g("controversial", "controversial", ["disputed", "contentious"]),
    g("assess", "assess", ["check", "review", "judge", "examine", "evaluate"]),
    g("justify", "justify", ["explain", "defend"]),
    g("undermine", "undermine", ["interrupt", "ruin", "disrupt", "spoil", "break", "damage"]),
  ),
  p(
    "robots-and-work",
    "Many people feel that the loss of jobs to robots is {0}, and that nothing can be done to stop it. Looking at the question from a historical {1} gives a more hopeful picture, since new machines have changed work many times before. The evidence is {2}: each wave of technology destroyed some jobs but created a {3} number of new ones, although the benefits became {4} only after several decades.",
    g("inevitable", "inevitable", ["unavoidable", "certain"]),
    g("perspective", "perspective", ["viewpoint", "view", "angle", "point of view"]),
    g("compelling", "compelling", ["convincing", "clear", "strong", "persuasive"]),
    g("significant", "significant", ["large", "great", "huge", "considerable", "big"]),
    g("evident", "evident", ["clear", "obvious", "visible", "apparent"]),
  ),
  p(
    "river-plastic",
    "The research team collected water from twenty rivers and {0} every sample for tiny pieces of plastic. Using a special microscope, they were able to {1} more than thirty types of plastic, but they warned against {2} that all of it came from food packaging. Other scientists {3} the results differently, and one popular {4} is that much of the plastic comes from clothes washed at home.",
    g("analyse", "analysed", ["analyzed", "tested", "examined", "checked", "studied"]),
    g("identify", "identify", ["recognise", "recognize", "detect", "find", "distinguish"]),
    g("assume", "assuming", ["believing", "thinking", "concluding"]),
    g("interpret", "interpreted", ["read", "understood", "explained", "saw"]),
    g("theory", "theory", ["idea", "explanation", "view", "hypothesis", "belief"]),
  ),
  p(
    "zero-energy-homes",
    "The local {0} has introduced a new planning {1}: every new building must produce as much energy as it uses. Architects say that the {2} of a zero-energy home is no longer just a dream, and that its higher building costs are easy to {3}. Their most {4} argument is that such homes cost almost nothing to heat.",
    g("authority", "authority", ["council", "government"]),
    g("principle", "principle", ["rule", "policy", "law", "requirement"]),
    g("concept", "concept", ["idea", "notion"]),
    g("justify", "justify", ["defend", "explain", "accept"]),
    g("compelling", "compelling", ["convincing", "persuasive", "powerful", "strong"]),
  ),

  /* ------------------------------ Envy: comparison, competition ------------------------------ */
  p(
    "coffee-prices",
    "The price of a cup of coffee can {0} enormously from one country to another. Economists {1} that a cup in some northern European cities costs four times as much as one in parts of Southeast Asia, even though the beans are often {2}. Rent is the biggest {3}, and in some airports coffee costs thirty {4} more than in an ordinary café nearby.",
    g("vary", "vary", ["differ", "change"]),
    g("estimate", "estimate", ["calculate", "believe", "reckon", "think", "say"]),
    g("similar", "similar", ["identical", "alike"]),
    g("factor", "factor", ["reason", "cost", "expense", "cause"]),
    g("percent", "percent", ["per cent"]),
  ),
  p(
    "cycling-to-work",
    "Recent surveys {0} that more young people are choosing to cycle to work. Cost is a {1} reason, and health is another important {2}. However, cycling rose by forty {3} only in cities that built lanes for one {4} purpose: keeping bicycles away from cars.",
    g("indicate", "indicate", ["show", "suggest", "reveal"]),
    g("major", "major", ["main", "key", "big", "important"]),
    g("factor", "factor", ["reason", "consideration"]),
    g("percent", "percent", ["per cent"]),
    g("specific", "specific", ["single", "particular", "clear"]),
  ),
  p(
    "twins",
    "The twins look so {0} that even their teachers mix them up, so one teacher looks for a {1} detail: a small scar above one twin's eye. Their test results {2} that neither twin is {3} to the other. Their interests, however, {4} widely: one loves music, while the other prefers football.",
    g("similar", "similar", ["alike"]),
    g("specific", "specific", ["particular", "small", "tiny"]),
    g("indicate", "indicate", ["show", "suggest", "reveal"]),
    g("superior", "superior"),
    g("vary", "vary", ["differ"]),
  ),
  p(
    "rich-and-poor",
    "Income {0} has grown in many countries, as the richest families gain far more than everyone else. There is also a striking {1} in health: researchers {2} that people in wealthy areas live up to ten years longer than those in poor areas nearby. Experts agree that education is a {3} part of the solution, because it gives children from poor families a chance to fulfil their {4}.",
    g("inequality", "inequality"),
    g("disparity", "disparity", ["difference", "gap"]),
    g("estimate", "estimate", ["calculate", "believe", "reckon", "think", "say", "find"]),
    g("major", "major", ["key", "big", "vital", "important", "crucial"]),
    g("ambition", "ambitions", ["ambition", "dreams", "potential", "goals", "hopes"]),
  ),
  p(
    "music-schools",
    "Entry to the top music schools is extremely {0}, with hundreds of young players applying for every place. For many of them, a place at such a school is their greatest {1}, partly because of the {2} that comes with it. Yet teachers point out a large {3} between rich and poor applicants, since private lessons give wealthier children a clear advantage and make their playing seem {4}.",
    g("competitive", "competitive", ["difficult", "hard", "tough"]),
    g("ambition", "ambition", ["dream", "goal", "aim", "wish"]),
    g("prestige", "prestige", ["status", "reputation", "respect"]),
    g("disparity", "disparity", ["gap", "difference"]),
    g("superior", "superior", ["better", "stronger"]),
  ),

  /* ------------------------------ Wrath: conflict, law ------------------------------ */
  p(
    "noisy-bars",
    "Noise from late-night bars has become a serious {0} in the old town, and after residents held a {1} outside the town hall, the council {2} by organising a public meeting. The meeting showed a clear {3} between bar owners, who need late customers, and families, who need sleep. Afterwards, the council introduced a new {4}: bars in residential streets must close their doors and windows after ten o'clock.",
    g("issue", "issue", ["problem"]),
    g("protest", "protest", ["demonstration", "march", "rally"]),
    g("respond", "responded", ["reacted", "replied", "acted"]),
    g("conflict", "conflict", ["disagreement", "dispute", "tension", "divide"]),
    g("policy", "policy", ["rule", "law", "regulation"]),
  ),
  p(
    "young-workers",
    "In many countries it is {0} for fourteen-year-olds to do light work, such as delivering newspapers. Governments {1} to protect these young workers, and many companies also have a clear {2} on the hours they may work. Before starting, every young worker should sign a {3}, and any {4} about pay should be raised with an adult straight away.",
    g("legal", "legal", ["allowed", "permitted", "lawful"]),
    g("legislate", "legislate", ["act"]),
    g("policy", "policy", ["rule", "rules"]),
    g("contract", "contract", ["agreement"]),
    g("issue", "issue", ["problem", "question", "concern", "worry"]),
  ),
  p(
    "after-prison",
    "Long prison sentences are meant to {0} people from committing crimes, but many experts {1} them for doing little to change behaviour. When an {2} is released without support, they often return to crime within two years. Programmes of {3}, such as job training and counselling, teach former prisoners to {4} calmly to problems instead of with violence.",
    g("deter", "deter", ["discourage", "stop", "prevent"]),
    g("criticise", "criticise", ["criticize", "attack", "blame"]),
    g("offender", "offender", ["inmate", "ex-prisoner"]),
    g("rehabilitation", "rehabilitation"),
    g("respond", "respond", ["react"]),
  ),
  p(
    "music-classes",
    "When the school decided not to renew the music teachers' {0}, a bitter {1} broke out between parents and the head teacher. Hundreds of students joined a peaceful {2} outside the gates, and local newspapers {3} the decision as short-sighted. Some parents even asked the government to {4} so that every school must offer music lessons.",
    g("contract", "contracts", ["contract", "agreement", "agreements"]),
    g("conflict", "conflict", ["dispute", "argument", "row", "disagreement"]),
    g("protest", "protest", ["demonstration", "march", "rally"]),
    g("criticise", "criticised", ["criticized", "attacked", "condemned"]),
    g("legislate", "legislate", ["act"]),
  ),

  /* ------------------------------ Sloth: process, habits ------------------------------ */
  p(
    "handmade-paper",
    "Making paper by hand is a slow {0} that has hardly changed over a {1} of more than a thousand years. It {2} only a few simple materials, and the traditional {3} uses a fine screen to lift the wet fibres out of water. Once the sheets have dried, the workers {4} to the final stage, pressing them flat and smooth.",
    g("process", "process", ["craft", "job", "task"]),
    g("period", "period", ["span"]),
    g("require", "requires", ["needs", "uses"]),
    g("method", "method", ["way", "technique"]),
    g("proceed", "proceed", ["move", "go", "continue", "pass"]),
  ),
  p(
    "right-angles",
    "Ancient builders had a clever {0} for making right angles: a rope tied with twelve equally spaced knots. Today, students learn the same idea as a {1}, a² + b² = c², and the rope and the equation serve the same {2}. Builders still rely on it, because the {3} of a house is only strong if its corners are square, and a well-built house is also more {4} to heat.",
    g("method", "method", ["way", "technique", "trick"]),
    g("formula", "formula", ["equation", "rule"]),
    g("function", "function", ["purpose"]),
    g("structure", "structure", ["frame", "shape"]),
    g("efficient", "efficient", ["economical", "cheap", "easy"]),
  ),
  p(
    "earthquake-warnings",
    "Large earthquakes {0} most often along the edges of the plates that make up the Earth's surface. In Japan, scientists studied records covering a long {1} to understand the pattern, and this work helped the country {2} a nationwide early-warning system. Such systems {3} thousands of sensors, and other countries are now trying to {4} similar systems of their own.",
    g("occur", "occur", ["happen"]),
    g("period", "period", ["span", "stretch", "time"]),
    g("establish", "establish", ["build", "create", "develop", "set up", "launch"]),
    g("require", "require", ["need", "use"]),
    g("implement", "implement", ["build", "introduce", "install", "develop", "create", "set up"]),
  ),
  p(
    "office-workers",
    "Many office workers lead a {0} life, sitting at a desk for eight hours a day. Doctors suggest adding a short walk to your daily {1}, which also helps the brain {2} better in the afternoon. The hardest part is starting: many people {3} and promise to begin next week, even though a ten-minute walk is the most {4} way to feel better.",
    g("sedentary", "sedentary", ["inactive"]),
    g("routine", "routine", ["schedule"]),
    g("function", "function", ["work"]),
    g("procrastinate", "procrastinate", ["delay", "wait", "hesitate"]),
    g("efficient", "efficient", ["effective", "simple", "easy"]),
  ),
  p(
    "self-checkouts",
    "The supermarket chain plans to {0} self-service checkouts in all of its shops. Managers say that this kind of {1} makes the checkout {2} faster, although it will change the {3} of the workforce. Cashiers will be retrained, and the change is expected to {4} gradually over the next two years.",
    g("implement", "implement", ["introduce", "install"]),
    g("automation", "automation", ["technology"]),
    g("process", "process", ["experience", "system", "queue"]),
    g("structure", "structure", ["shape", "size", "make-up"]),
    g("occur", "occur", ["happen"]),
  ),

  /* ------------------------------ Greed: wealth, trade, resources ------------------------------ */
  p(
    "chile",
    "Chile's {0} depends heavily on copper, which the country {1} to factories all over the world. Copper is the main {2} of government money, so when its price falls, public spending falls too. Tourism is a growing {3}, and it provides a steady {4} for many families in the south.",
    g("economy", "economy"),
    g("export", "exports", ["sells", "ships", "sends"]),
    g("source", "source"),
    g("sector", "sector", ["industry", "business"]),
    g("income", "income", ["living", "wage"]),
  ),
  p(
    "farm-work",
    "Before machines arrived, farm {0} was hard and badly paid, and most farm workers earned an {1} so small that their children had to work too. Today, running a large farm needs a good knowledge of {2} as well as of crops. A new harvester is a huge {3}, so some villages share one machine and {4} the cost between several farms.",
    g("labour", "labour", ["labor", "work"]),
    g("income", "income"),
    g("finance", "finance", ["accounting", "money"]),
    g("investment", "investment", ["expense", "cost", "purchase"]),
    g("distribute", "distribute", ["divide", "share", "split", "spread"]),
  ),
  p(
    "a-shirt",
    "Because of {0}, a shirt sold in London may be designed in Sweden, made from Indian cotton and sewn in Bangladesh. For the {1}, the main {2} is lower prices, and cheap clothes are now {3} almost everywhere. Supporters argue that factory jobs have lifted millions of families out of {4}, although wages in many factories remain low.",
    g("globalisation", "globalisation", ["globalization"]),
    g("consumer", "consumer", ["shopper", "buyer", "customer"]),
    g("benefit", "benefit", ["advantage"]),
    g("available", "available", ["sold", "affordable"]),
    g("poverty", "poverty"),
  ),
  p(
    "wind-farms",
    "Many countries want their energy supply to become more {0}, so that it can last for generations without harming nature. {1} sources such as wind and sunlight never run out, and a wind farm is a sound {2}, since its running costs are low. Coastal towns also {3} from the new jobs, which help the local {4} to grow.",
    g("sustainable", "sustainable", ["green"]),
    g("renewable", "Renewable", ["clean", "natural"]),
    g("investment", "investment"),
    g("benefit", "benefit", ["gain", "profit"]),
    g("economy", "economy"),
  ),
  p(
    "food-bank",
    "The food bank collects food that supermarkets cannot sell, and volunteers {0} it to families in need every Saturday. Its main {1} of donations is the retail {2}, although local farms also give fresh vegetables. Demand has grown as {3} has spread, and more help is now {4} for families who cannot afford basic food.",
    g("distribute", "distribute", ["give", "deliver", "hand", "take"]),
    g("source", "source", ["supply"]),
    g("sector", "sector", ["industry", "trade"]),
    g("poverty", "poverty", ["hardship", "unemployment"]),
    g("available", "available", ["offered"]),
  ),

  /* ------------------------------ Gluttony: consumption, environment ------------------------------ */
  p(
    "a-cake",
    "A simple sponge cake {0} of just four ingredients: flour, sugar, eggs and butter. Sugar and fat together {1} most of its weight, and its sweetness is {2} from sugar cane or sugar beet. Experts in {3} warn that eating such foods every day is one cause of {4}.",
    g("consist", "consists"),
    g("constitute", "constitute", ["form", "make"]),
    g("derive", "derived", ["obtained", "taken", "made"]),
    g("nutrition", "nutrition", ["diet", "health", "food"]),
    g("obesity", "obesity"),
  ),
  p(
    "arctic-ice",
    "{0} collected by satellites shows that Arctic sea ice is shrinking, and more {1} is needed to understand what this means for animals such as polar bears. This {2} of science is changing quickly, as new tools measure the {3} in ever greater detail. Most scientists agree that cutting carbon {4} is the most important step.",
    g("data", "Data", ["information", "evidence"]),
    g("research", "research", ["study", "work"]),
    g("area", "area", ["field", "branch"]),
    g("environment", "environment", ["planet", "climate", "ice", "ocean"]),
    g("emissions", "emissions", ["pollution", "output"]),
  ),
  p(
    "school-library",
    "Our school library has opened a new {0} for books about nature. Many of them explain how ordinary people can protect the {1}, for example by cutting food {2} and reducing plastic {3}. Students can also use these books for {4} projects.",
    g("section", "section", ["area", "shelf", "corner", "room", "space"]),
    g("environment", "environment", ["planet", "earth", "nature"]),
    g("waste", "waste"),
    g("pollution", "pollution", ["use"]),
    g("research", "research", ["science", "school"]),
  ),
  p(
    "school-meals",
    "Rates of childhood {0} have risen as children eat more sugary snacks, and the latest {1} shows that the problem is worst in poor areas. Schools can help by teaching basic {2}, so that pupils understand what a balanced meal looks like. Planning meals carefully also reduces {3}, since vegetables and fruit {4} most of the food thrown away at home.",
    g("obesity", "obesity"),
    g("data", "data", ["information", "evidence", "research"]),
    g("nutrition", "nutrition", ["cooking", "health"]),
    g("waste", "waste"),
    g("constitute", "constitute", ["make", "form"]),
  ),
  p(
    "air-and-forests",
    "Air {0} in big cities is worst on still winter days, when smoke and dust cannot blow away. Far from the cities, {1} in tropical regions removes forests that absorb carbon dioxide, and in some {2} a forest the size of a football pitch is lost every few seconds. Cutting {3} from cars and factories is therefore only half the answer, because much of the problem is {4} from the loss of trees.",
    g("pollution", "pollution"),
    g("deforestation", "deforestation", ["logging"]),
    g("area", "areas", ["places", "regions", "countries"]),
    g("emissions", "emissions", ["pollution"]),
    g("derive", "derived"),
  ),

  /* ------------------------------ Lust: people, relationships ------------------------------ */
  p(
    "guessing-words",
    "When you meet a new word, the {0} around it often tells you what it means. Teachers who use this {1} ask students to guess before opening a dictionary, and each {2} learner then {3} their own example sentences. The teacher's {4} is to guide, not to give the answers.",
    g("context", "context", ["sentence", "text", "words", "situation"]),
    g("approach", "approach", ["method", "way", "technique"]),
    g("individual", "individual"),
    g("create", "creates", ["writes", "makes"]),
    g("role", "role", ["job", "task", "aim"]),
  ),
  p(
    "team-sports",
    "Team sports teach each {0} to think about the group, not only about themselves. Every player has a clear {1}, and a good coach will {2} everyone in decisions so that nobody feels left out. Children who {3} with teammates in this way often develop greater {4} for others.",
    g("individual", "individual", ["player", "person", "member", "child"]),
    g("role", "role", ["job", "position", "part"]),
    g("involve", "involve", ["include"]),
    g("interact", "interact", ["play", "work", "talk"]),
    g("empathy", "empathy", ["compassion", "respect", "care", "understanding"]),
  ),
  p(
    "summer-festival",
    "Our town has a very {0} population, with families from more than forty countries. Every summer, the local {1} celebrates this with a festival of food and music, which has also boosted {2}. Visitors find the mix of cultures especially {3}, and the organisers hope to {4} a second festival in winter.",
    g("diverse", "diverse", ["mixed", "varied", "international", "multicultural"]),
    g("community", "community", ["council", "town"]),
    g("tourism", "tourism", ["business", "trade"]),
    g("appealing", "appealing", ["attractive", "interesting", "exciting"]),
    g("create", "create", ["start", "organise", "organize", "hold", "launch", "plan", "add"]),
  ),
  p(
    "therapy-dogs",
    "Visits from therapy dogs have become an {0} idea for many hospitals, especially in the {1} of long stays, when patients often feel lonely. The {2} is simple: patients {3} with a calm dog for twenty minutes. The visits {4} no medicine at all, yet many patients say they feel less stressed afterwards.",
    g("appealing", "appealing", ["attractive", "interesting", "exciting"]),
    g("context", "context", ["case", "setting", "situation"]),
    g("approach", "approach", ["idea", "method", "plan", "concept"]),
    g("interact", "interact", ["play"]),
    g("involve", "involve", ["need", "require", "use"]),
  ),
  /* ------------------------------ The Forgotten Cavern: feelings (emotions theme) ------------------------------ */
  p(
    "first-exam",
    "The night before her first big exam, Mia felt so {0} that she could hardly sleep, and the long list of topics left her completely {1}. Her teacher's kind words the next morning left her feeling {2}, and she managed to stay {3} for the whole three hours instead of panicking. When the results arrived after a week of worrying, she was so {4} that she laughed out loud: all that fear had been for nothing.",
    g("anxious", "anxious", ["nervous", "worried", "stressed", "tense", "scared"]),
    g("overwhelmed", "overwhelmed", ["lost", "confused", "swamped", "stressed"]),
    g("reassured", "reassured", ["calmer", "better", "comforted", "encouraged", "relaxed", "confident"]),
    g("calm", "calm", ["relaxed", "focused", "composed", "cool", "steady"]),
    g("relieved", "relieved", ["happy", "glad", "pleased", "delighted", "thrilled"]),
  ),
  p(
    "driving-test",
    "Tom was deeply {0} when he failed his driving test for the second time, after months of lessons. He felt especially {1} because the examiner failed him for one small mistake that he had never once made in practice. Still, he was {2} to pass, so he booked another test and practised every evening until he was completely {3}; when he finally passed on his third try, his instructor said he was the most {4} student she had ever taught, because nothing ever kept him down for long.",
    g("disappointed", "disappointed", ["upset", "sad", "unhappy"]),
    g("frustrated", "frustrated", ["annoyed", "angry", "upset", "irritated", "cross"]),
    g("determined", "determined", ["keen", "eager", "resolved"]),
    g("exhausted", "exhausted", ["tired", "shattered", "worn out"]),
    g("resilient", "resilient", ["persistent", "tough", "strong", "determined"]),
  ),
  p(
    "new-school",
    "On his first day at a new school, Leo was {0} to speak in class because he was not sure his English was good enough. When he finally answered a question and mixed up two words, everyone laughed, and his face turned red because he felt so {1}. A classmate later helped him with his homework, and Leo was very {2} for her kindness; by the end of term he felt {3} enough to give a talk in front of the whole school, although he was still a little {4} just before he began.",
    g("hesitant", "hesitant", ["reluctant", "afraid", "scared", "shy", "nervous", "unwilling"]),
    g("embarrassed", "embarrassed", ["ashamed", "silly", "awkward", "stupid", "foolish", "humiliated"]),
    g("grateful", "grateful", ["thankful"]),
    g("confident", "confident", ["brave", "sure", "comfortable", "ready", "secure"]),
    g("anxious", "anxious", ["nervous", "worried", "tense", "scared", "afraid"]),
  ),
];

/** Every passage the word appears in (one or two). */
export const passagesForKey = (key: string) => CLOZE_PASSAGES.filter((x) => x.gaps.some((gap) => gap.key === key));

/** The passage split into text and gap numbers: "a {0} b" → ["a ", 0, " b"]. */
export function passageSegments(text: string): (string | number)[] {
  return text.split(/\{(\d)\}/).map((part, i) => (i % 2 ? Number(part) : part)).filter((x) => x !== "");
}

/** The passage with every gap filled with its answer. */
export const fillPassage = (x: ClozePassage) => x.text.replace(/\{(\d)\}/g, (_, i) => x.gaps[Number(i)].answer);

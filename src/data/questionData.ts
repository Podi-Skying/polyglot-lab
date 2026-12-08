/**
 * Content for three question types from Kai's list (docs/LEARNING_PRINCIPLES.md P10): Dialogue Completion,
 * Semantic Gradation and Hypernyms. Original, written for Polyglot Lab; the words are the emotions theme
 * and the IELTS pool. Each item is written so that one answer is clearly best; `alts` are other words a
 * learner might type that also fit (right, but the card stays where it is).
 */

export interface Dialogue {
  /** The card's word (dictionary form). The gap takes this form. */
  word: string;
  /** Two or three lines; one of them has {0} for the gap. */
  lines: [speaker: "A" | "B", text: string][];
  alts?: string[];
}

const d = (word: string, alts: string[], ...lines: [speaker: "A" | "B", text: string][]): Dialogue => ({ word, lines, ...(alts.length ? { alts } : {}) });

export const DIALOGUES: Dialogue[] = [
  /* emotions */
  d("anxious", ["nervous", "worried"], ["A", "You keep checking your phone. Is everything OK?"], ["B", "Not really. My exam results come out at noon, and I'm really {0} about them."]),
  d("calm", ["relaxed", "cool"], ["A", "The fire alarm went off in the middle of the lesson!"], ["B", "I know. Luckily our teacher stayed {0} and led everyone outside slowly."]),
  d("frustrated", ["annoyed", "irritated", "angry"], ["A", "Have you fixed the printer yet?"], ["B", "No! I've tried everything three times and it still won't work. I'm so {0}."]),
  d("relieved", ["glad", "happy", "pleased"], ["A", "Did anyone find your lost passport?"], ["B", "Yes, someone handed it in at the airport. I was so {0}: I thought I'd miss my flight."]),
  d("confident", ["ready", "prepared", "sure"], ["A", "Are you ready for your driving test tomorrow?"], ["B", "I think so. I've practised every day for a month, so I feel quite {0}."]),
  d("overwhelmed", ["lost", "confused"], ["A", "How was your first day at the new job?"], ["B", "Tiring! So many new names, rules and systems at once. I felt completely {0}."]),
  d("resilient", ["tough", "strong"], ["A", "Your little brother fell off his bike again, didn't he?"], ["B", "Yes, but he was back on it five minutes later. Kids are so {0}."]),
  d("disappointed", ["upset", "sad"], ["A", "How was the concert?"], ["B", "It was cancelled an hour before it started. We were really {0}."]),
  d("hesitant", ["shy", "nervous", "unsure", "reluctant"], ["A", "Why didn't you ask the teacher for help?"], ["B", "I was a bit {0}. I wasn't sure if it was a silly question."]),
  d("determined", ["resolved"], ["A", "You've failed the swimming test twice. Will you try again?"], ["B", "Of course! I'm {0} to pass it this time, however long it takes."]),
  d("exhausted", ["tired", "shattered"], ["A", "You look worn out. What happened?"], ["B", "We walked up a mountain for nine hours yesterday. I'm completely {0}."]),
  d("reassured", ["relaxed", "calm", "comfortable", "confident"], ["A", "Were you worried about the operation?"], ["B", "At first, yes. But after the doctor explained everything, I felt much more {0}."]),
  d("grateful", ["thankful"], ["A", "Thanks so much for helping me move house."], ["B", "No problem at all!"], ["A", "Seriously, I'm really {0}. I couldn't have done it alone."]),
  d("embarrassed", ["silly", "awkward", "stupid", "foolish"], ["A", "Why is your face so red?"], ["B", "I waved at someone I thought was my friend, but it was a complete stranger. I felt so {0}!"]),

  /* IELTS pool */
  d("assess", ["check", "judge", "evaluate"], ["A", "Why does the nurse ask so many questions?"], ["B", "She needs to {0} how serious your injury is before the doctor sees you."]),
  d("assume", ["think", "believe", "expect", "suppose"], ["A", "I'm going to the bakery now."], ["B", "It's Sunday, remember. Don't {0} it's open: check online first."]),
  d("estimate", ["guess", "say", "think", "reckon"], ["A", "How long will the repairs take?"], ["B", "It's hard to say exactly, but I'd {0} about three days."]),
  d("identify", ["recognise", "recognize", "name"], ["A", "What's that bird singing outside?"], ["B", "No idea. Let's use the app: it can {0} birds from their songs."]),
  d("interpret", ["understand", "read"], ["A", "What do you think this poem means?"], ["B", "It's hard to say. Every reader seems to {0} it in a different way."]),
  d("justify", ["explain", "defend"], ["A", "Why should the school spend so much on new computers?"], ["B", "Good question. The head teacher will need to {0} the cost to the parents."]),
  d("criticise", ["criticize", "question"], ["A", "Did your coach say anything after the match?"], ["B", "She didn't shout, but she did {0} our defending. She said we left far too much space."]),
  d("procrastinate", ["delay", "wait"], ["A", "Have you started your essay yet?"], ["B", "Not yet. I always {0}: I tidy my desk, check my phone, make a cup of tea…"]),
  d("respond", ["reply", "answer"], ["A", "Has the company answered your complaint?"], ["B", "Not yet. They said they'd {0} within five working days."]),
  d("implement", ["introduce", "start", "launch"], ["A", "So the council agreed to the new recycling plan?"], ["B", "Yes, and they'll {0} it in every district from next spring."]),
  d("interact", ["talk", "chat", "speak"], ["A", "Why do you like working in a café?"], ["B", "I love meeting people. I get to {0} with hundreds of customers a day."]),
  d("require", ["need"], ["A", "Can I take this course without any experience?"], ["B", "Yes. It doesn't {0} any experience, just a laptop and some free time."]),
  d("occur", ["happen"], ["A", "How often are there power cuts here?"], ["B", "Not often. They usually only {0} during big storms."]),
  d("indicate", ["suggest", "show", "mean"], ["A", "Is it going to rain later?"], ["B", "Those dark clouds {0} that it might."]),
  d("vary", ["differ", "change"], ["A", "How much does a haircut cost here?"], ["B", "It depends. Prices {0} a lot from one hairdresser to another."]),
  d("define", ["explain", "describe"], ["A", "What exactly makes someone a good friend?"], ["B", "Hmm, that's hard to {0} in one sentence."]),
  d("deter", ["stop", "discourage", "prevent"], ["A", "Why are there cameras by the bike racks?"], ["B", "They're there to {0} people from stealing bikes."]),
  d("undermine", ["weaken", "damage", "hurt"], ["A", "Why is the coach upset with the captain?"], ["B", "The captain keeps arguing with him in front of the team. He says it could {0} his authority."]),
  d("create", ["design", "make", "invent", "develop"], ["A", "What does your sister do?"], ["B", "She's a game designer. She helps {0} new characters for video games."]),
  d("involve", [], ["A", "I'm applying for the summer job at the zoo."], ["B", "Oh, nice! What does it {0}?"], ["A", "Mostly feeding the animals and cleaning their homes."]),
  d("distribute", ["give", "deliver", "hand"], ["A", "What do the volunteers do at the food bank?"], ["B", "They {0} food parcels to families who need them."]),
  d("export", ["sell", "ship", "send"], ["A", "What does New Zealand sell to other countries?"], ["B", "Lots of farm products. Many farms there {0} milk powder and meat all over the world."]),
  d("proceed", ["go", "move", "head", "continue"], ["A", "The guide says the museum closes in twenty minutes."], ["B", "Then let's {0} to the last room straight away."]),
];

/** Words in order of strength, weakest first, along one meaning (the `scale` question). */
export interface Gradation {
  /** The question, in plain English: "How worried?" */
  scale: string;
  words: string[];
}

export const GRADATIONS: Gradation[] = [
  { scale: "How worried?", words: ["calm", "anxious", "panicked"] },
  { scale: "How tired?", words: ["rested", "tired", "exhausted"] },
  { scale: "How unhappy about a result?", words: ["satisfied", "disappointed", "devastated"] },
  { scale: "How awkward or ashamed?", words: ["comfortable", "embarrassed", "humiliated"] },
  { scale: "How firmly decided to act?", words: ["hesitant", "willing", "determined"] },
  { scale: "How much pressure?", words: ["relaxed", "busy", "overwhelmed"] },
  { scale: "How alike?", words: ["different", "similar", "identical"] },
  { scale: "How sure to happen?", words: ["possible", "likely", "inevitable"] },
  { scale: "How convincing (an argument)?", words: ["weak", "reasonable", "compelling"] },
  { scale: "How good, compared with the other?", words: ["inferior", "equal", "superior"] },
  { scale: "How easy to see?", words: ["hidden", "unclear", "evident"] },
  { scale: "How strongly you disapprove?", words: ["question", "criticise", "condemn"] },
  { scale: "How attractive?", words: ["dull", "appealing", "irresistible"] },
  { scale: "How big (a change)?", words: ["slight", "significant", "enormous"] },
];

/** The wider group a word belongs to ("pollution" is a kind of environmental problem). */
export const HYPERNYMS: Record<string, string> = {
  offender: "person",
  consumer: "person",
  individual: "person",
  theory: "idea",
  concept: "idea",
  principle: "idea",
  method: "way of doing something",
  approach: "way of doing something",
  formula: "way of doing something",
  process: "way of doing something",
  income: "money",
  investment: "money",
  contract: "written agreement",
  policy: "plan",
  pollution: "environmental problem",
  deforestation: "environmental problem",
  emissions: "environmental problem",
  obesity: "health problem",
  poverty: "social problem",
  inequality: "social problem",
  community: "group of people",
  protest: "public action",
  conflict: "disagreement",
  period: "length of time",
  section: "part of something",
  sector: "part of something",
  tourism: "industry",
  data: "information",
  routine: "daily habit",
  role: "job or purpose",
  function: "job or purpose",
};

/** Groups too close to be wrong options for each other (a protest is also a kind of disagreement). */
export const CLOSE_GROUPS: string[][] = [["public action", "disagreement"]];

/** "a person", "an idea", "money" (uncountable groups take no article). */
export const withArticle = (group: string) => (["money", "information"].includes(group) ? group : `${/^[aeiou]/.test(group) ? "an" : "a"} ${group}`);

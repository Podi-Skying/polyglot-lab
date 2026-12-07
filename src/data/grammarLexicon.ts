/**
 * The word list the Grammar Hall's sentence patterns draw from (Kai, 2026-12-08: keep each sentence's
 * structure, swap its words for the ones being learned). A word from the learner's cards is used only if
 * it is listed here, because a slot needs to know more than the part of speech: what kind of thing a noun
 * is (a person, a place, a document…), whether it can be counted, and what a verb can be done to. Words
 * that aren't listed simply aren't used, and the sentence keeps its own word.
 *
 * Ordinary dictionary words with general tags, written for Polyglot Lab. Add words freely: a new word
 * only needs its classes (and its irregular forms, if it has any).
 */

export type NounClass =
  /** Anyone; "the ___ who lives next door". */
  | "person"
  /** Family and friends: "my ___ is visiting us". */
  | "close"
  /** A job someone can have: "she is an ___". */
  | "job"
  | "animal"
  /** A place you can be at: "at the ___". */
  | "place"
  /** A thing someone owns and uses: "the ___ I bought last year". */
  | "owned"
  /** Something you watch: "I saw this ___". */
  | "show"
  /** Something written or worked out: "she finished the ___". */
  | "doc"
  /** A way of doing something: "the ___ was cheap". */
  | "plan"
  /** An idea to explain or argue about: "they criticised the ___". */
  | "idea"
  /** A problem a society deals with: "they tackled ___". */
  | "issue"
  /** A quality of a person, uncountable: "___ is important in friendship". */
  | "quality"
  /** What children need to grow: "children need ___". */
  | "need"
  /** Something that gets in the way of an event: "despite the ___". */
  | "obstacle";

export interface LexNoun {
  w: string;
  cls: NounClass[];
  /** Uncountable: no a/an, no plural. */
  u?: boolean;
  /** Irregular or always-plural form. */
  pl?: string;
  /** Plural-only word (emissions): no singular use. */
  plOnly?: boolean;
}

export type VerbTag =
  /** Something people do without an object, for a while: "I enjoy ___ing". */
  | "act"
  /** Fine outdoors, in the rain. */
  | "outdoor"
  /** Done at a place over months: "he has been ___ing here since 2022". */
  | "here"
  /** Tiring when done all day. */
  | "tiring"
  /** Done to get ready for a test. */
  | "prep";

export interface LexVerb {
  w: string;
  /** The kinds of noun it can be done to; absent for verbs used without an object. */
  obj?: NounClass[];
  tags?: VerbTag[];
  /** Irregular past and past participle. */
  f?: [past: string, pp: string];
  /** Doubles its last consonant (stop → stopped, travel → travelled). */
  dbl?: boolean;
}

const N = (cls: NounClass[], words: string, extra: Partial<LexNoun> = {}): LexNoun[] => words.split(/,\s*/).map((w) => ({ w, cls, ...extra }));

export const LEX_NOUNS: LexNoun[] = [
  ...N(["person"], "girl, boy, stranger, visitor, customer, tourist, passenger, individual, consumer, offender, volunteer, resident"),
  { w: "woman", cls: ["person"], pl: "women" },
  { w: "man", cls: ["person"], pl: "men" },
  { w: "person", cls: ["person"], pl: "people" },
  ...N(["person", "close"], "friend, neighbour, colleague, classmate, cousin, sister, brother, aunt, uncle, grandmother, grandfather, flatmate"),
  ...N(["person", "job"], "engineer, nurse, doctor, teacher, lawyer, accountant, architect, manager, designer, editor, journalist, scientist, artist, astronaut, actor, author, officer, analyst, inspector, economist, athlete, investor, illustrator, interpreter, chef, pilot, photographer, librarian, pharmacist, electrician, plumber, vet"),
  ...N(["animal"], "owl, cat, dog, fox, wombat, possum, echidna, wallaby, kangaroo, koala, eagle, rabbit, magpie, penguin, platypus, octopus"),
  { w: "platypus", cls: ["animal"], pl: "platypuses" },
  { w: "octopus", cls: ["animal"], pl: "octopuses" },
  ...N(["place"], "station, library, park, museum, hospital, market, airport, harbour, office, beach, café, gallery, stadium, cinema, bakery, pharmacy, campus"),
  ...N(["owned"], "bike, laptop, phone, camera, umbrella, watch, car, piano, sofa, kettle, printer, fridge, van, boat, guitar, tablet"),
  ...N(["show"], "film, play, documentary, exhibition, concert, match, musical, series"),
  { w: "series", cls: ["show"], pl: "series" },
  ...N(["doc"], "report, essay, article, book, study, survey, contract, proposal, budget, schedule, summary, thesis, chapter, formula, timetable"),
  { w: "study", cls: ["doc"], pl: "studies" },
  { w: "thesis", cls: ["doc"], pl: "theses" },
  { w: "formula", cls: ["doc"], pl: "formulas" },
  { w: "data", cls: ["doc"], u: true },
  { w: "research", cls: ["doc", "issue"], u: true },
  { w: "evidence", cls: ["doc"], u: true },
  { w: "feedback", cls: ["doc"], u: true },
  ...N(["plan"], "plan, method, approach, process, policy, project, strategy, solution, system, routine"),
  ...N(["idea"], "theory, principle, concept, structure, argument, idea, model"),
  ...N(["issue"], "poverty, pollution, obesity, inequality, deforestation, unemployment, crime, waste, automation, globalisation, homelessness, traffic, noise", { u: true }),
  { w: "emissions", cls: ["issue"], plOnly: true },
  ...N(["issue"], "issue, conflict, disparity, problem, risk, shortage"),
  ...N(["quality"], "honesty, patience, empathy, ambition, kindness, courage, curiosity, confidence, resilience, creativity, discipline, loyalty, humility, generosity, integrity, respect, trust", { u: true }),
  ...N(["need"], "sleep, nutrition, exercise, love, support, attention, sunlight, encouragement, care", { u: true }),
  ...N(["obstacle"], "rain, wind, snow, heat, fog, traffic, noise, criticism", { u: true }),
  ...N(["obstacle"], "storm, protest, strike, conflict, flood, power cut"),
];

const V = (words: string, rest: Omit<LexVerb, "w"> = {}): LexVerb[] => words.split(/,\s*/).map((w) => ({ w, ...rest }));

export const LEX_VERBS: LexVerb[] = [
  // Done to documents, plans and problems.
  ...V("analyse, assess, interpret, review", { obj: ["doc", "idea"] }),
  ...V("revise, check, summarise, update, edit, translate, publish, print", { obj: ["doc"] }),
  ...V("criticise, justify, evaluate, test, reject", { obj: ["plan", "idea"] }),
  ...V("implement, approve, design, adopt", { obj: ["plan"] }),
  { w: "establish", obj: ["plan"] },
  ...V("explain, present, discuss, define, support", { obj: ["doc", "plan", "idea"] }),
  ...V("create, prepare, improve, change, complete, finish", { obj: ["doc", "plan"] }),
  { w: "write", obj: ["doc"], f: ["wrote", "written"] },
  { w: "read", obj: ["doc"], f: ["read", "read"] },
  { w: "learn", obj: [] },
  { w: "undermine", obj: ["plan"] },
  ...V("identify, investigate, research, monitor, measure, study", { obj: ["issue", "doc"] }),
  ...V("tackle, reduce, address", { obj: ["issue"] }),
  // Done to things people own.
  ...V("repair, clean, use, borrow, share, return, charge, paint", { obj: ["owned"] }),
  { w: "fix", obj: ["owned"] },
  { w: "buy", obj: ["owned", "doc"], f: ["bought", "bought"] },
  { w: "sell", obj: ["owned"], f: ["sold", "sold"] },
  { w: "lose", obj: ["owned"], f: ["lost", "lost"] },
  { w: "break", obj: ["owned"], f: ["broke", "broken"] },
  { w: "find", obj: ["owned", "doc"], f: ["found", "found"] },
  // Watched.
  { w: "see", obj: ["show", "place"], f: ["saw", "seen"] },
  { w: "watch", obj: ["show"] },
  { w: "enjoy", obj: ["show"] },
  { w: "visit", obj: ["place"] },
  // People.
  { w: "meet", obj: ["close", "job"], f: ["met", "met"] },
  { w: "call", obj: ["close", "job"] },
  { w: "help", obj: ["close"] },
  // Done without an object.
  ...V("walk, dance, play", { tags: ["act", "outdoor", "tiring"] }),
  { w: "run", tags: ["act", "outdoor", "tiring"], f: ["ran", "run"], dbl: true },
  { w: "swim", tags: ["act", "outdoor", "tiring"], f: ["swam", "swum"], dbl: true },
  { w: "cycle", tags: ["act", "outdoor", "tiring"] },
  { w: "jog", tags: ["act", "outdoor", "tiring"], dbl: true },
  { w: "work", tags: ["act", "here", "tiring"] },
  { w: "study", tags: ["act", "here", "tiring", "prep"] },
  { w: "teach", tags: ["act", "here", "tiring"], f: ["taught", "taught"] },
  { w: "volunteer", tags: ["act", "here"] },
  { w: "live", tags: ["act", "here"] },
  { w: "train", tags: ["act", "here", "tiring", "prep"] },
  { w: "practise", tags: ["act", "tiring", "prep"] },
  { w: "revise", tags: ["act", "prep"] },
  { w: "cook", tags: ["act", "tiring"] },
  { w: "travel", tags: ["act", "tiring"], dbl: true },
  { w: "garden", tags: ["act", "outdoor", "tiring"] },
  { w: "sing", tags: ["act"], f: ["sang", "sung"] },
  { w: "wait", tags: ["act"] },
  // Grammar defaults that only the original sentences use.
  { w: "take", obj: [], f: ["took", "taken"] },
  { w: "open", obj: [] },
  { w: "leave", f: ["left", "left"] },
  { w: "build", obj: [], f: ["built", "built"] },
  { w: "deliver", obj: [] },
  { w: "announce", obj: [] },
];

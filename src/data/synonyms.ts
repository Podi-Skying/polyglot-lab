/**
 * Near-synonyms a typed answer may use instead of a card's own word (Kai, 2026-12-08: "significant" for
 * "major" in "Traffic is a ___ problem" is not wrong). Only words that fit the card's own example sentence,
 * in the same part of speech, are listed; a word that is close in meaning but sounds wrong in that sentence
 * is left out. Keys and values are dictionary forms, as the typed questions ask for them.
 *
 * Covers the IELTS pool (data/ieltsPool.ts) and the English theme words (data/realms.ts). Written for
 * Polyglot Lab. A synonym answer counts as right without penalty, but doesn't move the card up a level.
 * The same list keeps synonyms out of multiple-choice wrong options.
 */
export const SYNONYMS: Record<string, string[]> = {
  // IELTS pool
  analyse: ["examine", "study", "investigate", "explore"],
  assess: ["evaluate", "judge", "review"],
  assume: ["presume", "suppose"],
  authority: ["power", "right"],
  concept: ["idea", "notion"],
  define: ["describe", "explain"],
  evident: ["clear", "obvious", "apparent", "plain"],
  interpret: ["understand", "read", "see"],
  theory: ["hypothesis", "idea"],
  significant: ["major", "considerable", "substantial", "marked", "notable", "large", "big", "sharp", "dramatic"],
  identify: ["recognise", "recognize"],
  similar: ["alike"],
  vary: ["differ", "change"],
  estimate: ["calculate", "reckon", "guess", "expect"],
  indicate: ["show", "suggest", "signal", "mean"],
  major: ["significant", "serious", "big", "huge", "considerable", "substantial", "main", "key", "real", "large", "massive"],
  specific: ["particular", "concrete", "precise", "exact", "definite"],
  factor: ["reason", "consideration", "element"],
  issue: ["problem", "concern", "challenge", "matter"],
  respond: ["reply", "answer"],
  legal: ["allowed", "permitted", "lawful", "ok", "okay"],
  policy: ["rule"],
  contract: ["deal", "agreement"],
  process: ["journey"],
  method: ["way", "technique"],
  function: ["job", "role", "purpose", "task"],
  proceed: ["continue", "progress"],
  occur: ["happen"],
  require: ["need", "demand"],
  establish: ["found", "set up", "start", "create", "form"],
  structure: ["organisation", "organization", "shape", "framework"],
  formula: ["equation", "rule"],
  period: ["time", "spell", "while"],
  income: ["salary", "pay", "earnings", "wage", "wages"],
  export: ["sell"],
  benefit: ["advantage"],
  labour: ["workers", "staff", "labor"],
  sector: ["industry", "field", "area"],
  available: ["obtainable", "on sale"],
  distribute: ["give out", "hand out", "deliver", "share out"],
  source: ["supply"],
  constitute: ["make up", "form", "represent"],
  data: ["information"],
  research: ["work", "study"],
  area: ["neighbourhood", "neighborhood", "district", "part", "region", "place"],
  section: ["part"],
  derive: ["come"],
  individual: ["person", "citizen", "adult"],
  involve: ["include", "require", "need", "mean"],
  role: ["part"],
  context: ["surroundings"],
  create: ["provide", "make", "offer"],
  approach: ["method", "way", "strategy", "angle"],
  justify: ["defend", "explain"],
  controversial: ["divisive", "contentious", "disputed"],
  perspective: ["view", "outlook", "viewpoint", "angle"],
  compelling: ["convincing", "persuasive", "strong", "powerful"],
  inevitable: ["unavoidable", "certain"],
  undermine: ["weaken", "damage", "harm", "destroy", "hurt"],
  disparity: ["gap", "difference", "inequality"],
  competitive: ["tough", "hard", "difficult"],
  ambition: ["dream", "goal", "aim", "wish"],
  prestige: ["reputation", "status", "name"],
  superior: ["better", "excellent"],
  deter: ["discourage", "stop", "prevent", "scare off", "put off"],
  offender: ["criminal", "lawbreaker"],
  conflict: ["dispute", "disagreement", "argument"],
  protest: ["demonstration", "march", "rally"],
  criticise: ["criticize", "attack", "condemn", "slam"],
  sedentary: ["inactive"],
  efficient: ["effective", "economical"],
  routine: ["ritual", "habit"],
  implement: ["introduce", "apply", "enforce", "bring in"],
  sustainable: ["green", "eco-friendly"],
  consumer: ["customer", "buyer", "shopper"],
  community: ["neighbourhood", "neighborhood", "town"],
  diverse: ["multicultural", "varied", "mixed"],
  interact: ["play", "communicate"],
  empathy: ["compassion", "understanding", "sympathy", "care", "kindness"],
  appealing: ["attractive", "tempting", "inviting"],
  // English theme words (feelings)
  anxious: ["nervous", "worried", "uneasy", "tense", "stressed", "apprehensive"],
  calm: ["relaxed", "composed", "cool", "steady"],
  frustrated: ["annoyed", "irritated", "exasperated", "angry", "upset"],
  relieved: ["glad", "happy", "thankful", "grateful"],
  confident: ["sure", "certain", "positive"],
  overwhelmed: ["swamped", "flooded", "overloaded", "overburdened"],
  resilient: ["tough", "strong", "hardy", "robust"],
  disappointed: ["upset", "let down", "sad", "unhappy", "saddened", "dismayed"],
  hesitant: ["reluctant", "unwilling", "afraid", "nervous", "shy"],
  determined: ["resolved", "keen", "eager"],
  exhausted: ["tired", "worn out", "drained", "shattered", "spent", "fatigued", "knackered", "wiped out"],
  reassured: ["comforted", "relieved", "calmer", "better"],
  grateful: ["thankful", "appreciative"],
  embarrassed: ["ashamed", "mortified", "awkward", "humiliated", "red-faced", "sheepish"],
};

const norm = (w: string) => w.trim().toLowerCase();
const TABLE = new Map(Object.entries(SYNONYMS).map(([k, v]) => [k, v.map(norm)]));

/** The listed synonyms of a card's word (none for words not in the list). */
export const synonymsOf = (word: string): string[] => TABLE.get(norm(word)) ?? [];

/** Whether either word is listed as the other's synonym: two such words can't both stand as options. */
export function areSynonyms(a: string, b: string, extra: string[] = []): boolean {
  const x = norm(a);
  const y = norm(b);
  return synonymsOf(x).includes(y) || synonymsOf(y).includes(x) || extra.map(norm).includes(y);
}

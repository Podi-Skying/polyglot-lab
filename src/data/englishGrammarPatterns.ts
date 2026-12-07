import type { EgPattern, Slot } from "@/lib/english/slots";

/**
 * The sentence patterns of the Grammar Hall's items (lib/english/slots.ts), by item id. The part each
 * grammar point tests stays fixed; the words around it are slots the learner's own words fill. With every
 * slot at its own word, a pattern reads exactly like the item in data/englishGrammar.ts (a test checks
 * this). Items not listed here keep their words: their sentence depends on one particular word
 * (rain and clouds, ice melting, the Thames).
 */

const verbObj = (def: string): Slot => ({ pos: "v", def, obj: true });
const obj = (def: string, more: Partial<Extract<Slot, { pos: "n" }>> = {}): Slot => ({ pos: "n", def, objOf: "v", ...more });
const raw = (def: string, more: Partial<Extract<Slot, { pos: "n" }>> = {}): Slot => ({ pos: "n", def, raw: true, ...more });
const noun = (def: string, cls: Extract<Slot, { pos: "n" }>["cls"], more: Partial<Extract<Slot, { pos: "n" }>> = {}): Slot => ({ pos: "n", def, cls, ...more });

export const EG_PATTERNS: Record<string, EgPattern> = {
  /* Past simple or present perfect */
  "past-vs-perfect-1": {
    slots: { v: verbObj("see"), n: obj("film") },
    sub: [["have saw", "{v:alt}"], ["have seen", "have {v:pp}"], ["saw", "{v:past}"], ["see", "{v}"], ["film", "{n}"]],
  },
  "past-vs-perfect-3": {
    slots: { v: verbObj("visit"), o: raw("Kyoto", { objOf: "v" }) },
    sub: [["visited", "{v:past}"], ["visit", "{v}"], ["Kyoto", "{o:the}"]],
  },
  "past-vs-perfect-4": {
    slots: { v: verbObj("finish"), o: raw("my homework", { objOf: "v" }) },
    sub: [["have finished", "have {v:pp}"], ["finished", "{v:past}"], ["my homework", "{o:the}"]],
    explain: '"An hour ago" is a finished time: use the past simple, not the present perfect.',
  },
  /* Present perfect continuous */
  "perfect-continuous-1": { slots: { v: { pos: "v", def: "wait", tags: ["act", "tiring"] } }, sub: [["waiting", "{v:ing}"]] },
  "perfect-continuous-2": {
    slots: { v: verbObj("learn"), o: raw("Japanese", { objOf: "v", withVerb: true }) },
    sub: [["learning", "{v:ing}"], ["learn", "{v}"], ["Japanese", "{o:the}"]],
  },
  "perfect-continuous-4": { slots: { v: { pos: "v", def: "work", tags: ["here"] } }, sub: [["working", "{v:ing}"], ["worked", "{v:pp}"]] },
  /* Past perfect */
  "past-perfect-1": {
    slots: { pl: raw("platform", { cls: ["place"] }), p: raw("train", { cls: ["person"], count: "c" }) },
    sub: [["platform", "{pl}"], ["train", "{p}"]],
  },
  "past-perfect-3": {
    slots: { v: verbObj("cook"), o: raw("dinner", { objOf: "v" }) },
    sub: [["cooked", "{v:pp}"], ["cook", "{v}"], ["dinner", "{o:the}"]],
  },
  /* will, going to, present continuous */
  "future-forms-3": { slots: { p: noun("teacher", ["close", "job"], { count: "c" }) }, sub: [["teacher", "{p}"]] },
  "future-forms-4": { slots: { p: noun("grandmother", ["close"], { count: "c" }) }, sub: [["grandmother", "{p}"]] },
  /* a, an, the */
  "a-the-1": { slots: { n: noun("owl", ["animal"], { count: "c" }) }, sub: [["an owl", "{n:a}"], ["owl", "{n}"]] },
  "a-the-3": {
    slots: { r: noun("aunt", ["close"], { count: "c" }), j: noun("engineer", ["job"], { count: "c" }) },
    sub: [["aunt", "{r}"], ["engineer", "{j}"]],
    answer: "{j:art}",
    explain: 'One of many {j:pl}, and "{j}" starts with a {j:sound} sound: {j:art}.',
  },
  "a-the-4": {
    slots: { j: noun("astronaut", ["job"], { count: "c", sound: "vowel" }) },
    sub: [["astronaut", "{j}"], ["Astronaut", "{j:Cap}"]],
  },
  /* No article */
  "zero-article-1": { slots: { q: noun("honesty", ["quality"], { count: "u" }) }, sub: [["honesty", "{q}"], ["Honesty", "{q:Cap}"]] },
  "zero-article-4": { slots: { x: noun("sleep", ["need"], { count: "u" }) }, sub: [["sleep", "{x}"], ["Sleep", "{x:Cap}"]] },
  /* Quantifiers */
  "quantifiers-2": {
    slots: { p: noun("person", ["person"], { count: "c" }), pl: noun("station", ["place"]) },
    sub: [["people", "{p:pl}"], ["People", "{p:Pl}"], ["station", "{pl}"]],
  },
  "quantifiers-4": { slots: { p: noun("friend", ["close"], { count: "c" }) }, sub: [["friends", "{p:pl}"], ["Friends", "{p:Pl}"]] },
  /* Relative clauses */
  "relative-defining-1": {
    slots: { p: noun("woman", ["person"], { count: "c" }), j: noun("nurse", ["job"], { count: "c" }) },
    sub: [["woman", "{p}"], ["a nurse", "{j:a}"]],
  },
  "relative-defining-2": { slots: { d: noun("book", ["doc", "show"], { count: "c" }) }, sub: [["book", "{d}"]] },
  "relative-defining-3": { slots: { p: noun("friend", ["close"], { count: "c" }) }, sub: [["a friend", "{p:a}"], ["friend", "{p}"]] },
  "relative-defining-4": { slots: { o: noun("bike", ["owned"], { count: "c" }) }, sub: [["A bike", "{o:A}"], ["bike", "{o}"]] },
  "relative-nondefining-1": { slots: { r: noun("sister", ["close"], { count: "c" }) }, sub: [["sister", "{r}"]] },
  "relative-nondefining-4": { slots: { o: noun("car", ["owned"], { count: "c" }) }, sub: [["car", "{o}"]] },
  /* Conditionals */
  "conditional-real-3": { slots: { v: { pos: "v", def: "study", tags: ["prep"] } }, sub: [["studies", "{v:s}"], ["study", "{v}"]] },
  "conditional-unreal-2": {
    slots: { v: verbObj("learn"), o: raw("to paint", { objOf: "v", withVerb: true }) },
    sub: [["learn", "{v}"], ["to paint", "{o:the}"]],
  },
  /* -ing or to */
  "gerund-infinitive-1": { slots: { v: { pos: "v", def: "walk", tags: ["outdoor"] } }, sub: [["walking", "{v:ing}"], ["walked", "{v:past}"], ["walk", "{v}"]] },
  "gerund-infinitive-2": { slots: { v: verbObj("take"), o: raw("the early train", { objOf: "v", withVerb: true }) }, sub: [["take", "{v}"], ["the early train", "{o:the}"]] },
  "gerund-infinitive-3": {
    slots: { v: verbObj("learn"), o: raw("Korean", { objOf: "v", withVerb: true }) },
    sub: [["learning", "{v:ing}"], ["learn", "{v}"], ["Korean", "{o:the}"]],
  },
  "gerund-infinitive-4": {
    slots: { v: verbObj("open"), o: raw("the window", { objOf: "v", withVerb: true }) },
    sub: [["opening", "{v:ing}"], ["open", "{v}"], ["the window", "{o:the}"]],
  },
  /* The passive */
  "passive-1": {
    slots: { v: verbObj("build"), o: raw("bridge", { objOf: "v", withVerb: true }) },
    sub: [["bridge", "{o}"], ["build", "{v}"], ["built", "{v:pp}"]],
    options: ["was {v:pp}", "{v:past}", "is {v:ing}", "has {v:pp}"],
  },
  "passive-3": {
    slots: { v: verbObj("announce"), o: raw("results", { objOf: "v", count: "c", withVerb: true }) },
    sub: [["results", "{o:pl}"], ["announced", "{v:pp}"], ["announce", "{v}"]],
  },
  "passive-4": {
    slots: { v: verbObj("deliver"), o: raw("letters", { objOf: "v", count: "c", withVerb: true }) },
    sub: [["letters", "{o:pl}"], ["delivered", "{v:pp}"], ["deliver", "{v}"]],
  },
  /* Modals */
  "modals-deduction-1": { slots: { v: { pos: "v", def: "work", tags: ["tiring"] } }, sub: [["working", "{v:ing}"]] },
  /* Contrast and cause */
  "contrast-1": { slots: { w: noun("rain", ["obstacle"]) }, sub: [["rain", "{w}"]] },
  "contrast-2": { slots: { d: noun("essay", ["doc"], { count: "c" }) }, sub: [["essay", "{d}"]] },
  "contrast-3": { slots: { d: noun("plan", ["plan"], { count: "c" }) }, sub: [["plan", "{d}"]] },
  "cause-result-1": { slots: { w: noun("storm", ["obstacle"]) }, sub: [["storm", "{w}"]] },
};

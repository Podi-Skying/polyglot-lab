/**
 * The manager's check (Kai, 2026-12-07): instead of role-played tables, the manager quizzes the waiter
 * on the menu from memory, above all the Classic and Premium banquets, so a guest who asks without
 * looking at the menu gets an answer straight away. Everything a question asks comes from menu.ts.
 *
 * Typed answers are marked leniently: each course has a few keywords a waiter would really say
 * ("lamb", "the ribs", "siu mai"), plurals don't matter, and one wrong letter in a longer word is let
 * through. Every question also carries the full line to say to a guest, for the speaking drill.
 */

export type BanquetId = "classic" | "premium";

export interface Course {
  name: string;
  /** Any of these (as whole words) in the answer counts as naming the course. */
  keys: string[];
}

/** The courses in the order they come out, as on the printed menu. */
export const COURSES: Record<BanquetId, Course[]> = {
  classic: [
    { name: "vegetarian spring rolls", keys: ["spring roll"] },
    { name: "pork belly buns", keys: ["pork belly", "pork bun", "bun"] },
    { name: "spicy cumin lamb cutlets", keys: ["lamb", "cutlet"] },
    { name: "sweet and sour chicken", keys: ["chicken"] },
    { name: "Shanghai noodles", keys: ["noodle", "shanghai"] },
    { name: "Cape Grim short rib", keys: ["rib", "cape grim"] },
    { name: "seasonal vegetables", keys: ["vegetable", "veg", "veggie"] },
    { name: "fried rice", keys: ["fried rice", "rice"] },
    { name: "katsu fried ice cream", keys: ["ice cream", "icecream"] },
  ],
  premium: [
    { name: "shao mai", keys: ["shao mai", "shaomai", "siu mai", "siumai", "shumai", "sui mai"] },
    { name: "truffle mushroom dumplings", keys: ["truffle", "mushroom dumpling", "dumpling"] },
    { name: "Canadian scallops", keys: ["scallop"] },
    { name: "salt and pepper king prawns", keys: ["king prawn", "salt and pepper", "pepper prawn"] },
    { name: "dry braised pink ling", keys: ["pink ling", "ling", "fish"] },
    { name: "wagyu beef", keys: ["wagyu", "beef"] },
    { name: "snake beans", keys: ["snake bean", "bean"] },
    { name: "prawn fried rice", keys: ["fried rice", "rice"] },
    { name: "warm chocolate fondant", keys: ["fondant", "chocolate"] },
  ],
};

export const BANQUET_NAME: Record<BanquetId, string> = { classic: "Classic", premium: "Premium" };
export const BANQUET_PRICE: Record<BanquetId, number> = { classic: 85, premium: 125 };

/** Lower case, "&" as "and", words only, a plural "s" dropped. */
export function normWords(s: string): string[] {
  return (s.toLowerCase().replace(/&/g, " and ").replace(/[’‘]/g, "'").match(/[a-z0-9]+/g) ?? []).map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
}

function close(a: string, b: string): boolean {
  if (a === b) return true;
  if (b.length < 5 || Math.abs(a.length - b.length) > 1) return false;
  // One edit (change, add or drop a letter) at most.
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** Where the key's words first appear, in order, in the answer's words; -1 if they don't. */
function findKey(words: string[], key: string): number {
  const k = normWords(key);
  for (let i = 0; i + k.length <= words.length; i++) if (k.every((w, j) => close(words[i + j], w))) return i;
  return -1;
}

/** Where the answer first names the course; -1 if it doesn't. */
export function coursePos(answer: string | string[], course: Course): number {
  const words = Array.isArray(answer) ? answer : normWords(answer);
  const found = course.keys.map((k) => findKey(words, k)).filter((p) => p >= 0);
  return found.length ? Math.min(...found) : -1;
}

/** Which courses of a banquet the answer names, and whether the named ones are in serving order. */
export function recallBanquet(answer: string, id: BanquetId): { named: boolean[]; inOrder: boolean } {
  const words = normWords(answer);
  const pos = COURSES[id].map((c) => coursePos(words, c));
  const seen = pos.filter((p) => p >= 0);
  return { named: pos.map((p) => p >= 0), inOrder: seen.every((p, i) => i === 0 || p > seen[i - 1]) };
}

export const courseList = (id: BanquetId) => {
  const names = COURSES[id].map((c) => c.name);
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
};

export type DrillQuestion =
  | { id: string; kind: "recall"; banquet: BanquetId; ask: string; say: string }
  | { id: string; kind: "choice"; ask: string; options: string[]; answer: string; say: string }
  | { id: string; kind: "type"; ask: string; need: Course[]; say: string };

/** Dishes on the à la carte menu that are in neither banquet, some of them close to ones that are. */
const NEITHER = ["garlic king prawns", "jade pink ling", "Kou Yuk", "mushroom 'Pa' duck", "crab omelette", "Xiangxi stir-fry pork"];

function pool(): DrillQuestion[] {
  const qs: DrillQuestion[] = [];
  const ids: BanquetId[] = ["classic", "premium"];
  for (const b of ids) {
    const name = BANQUET_NAME[b];
    qs.push({ id: `recall-${b}`, kind: "recall", banquet: b, ask: `A guest asks: "What's in the ${name} banquet?" Name every course, in order.`, say: `The ${name} is $${BANQUET_PRICE[b]} per person: ${courseList(b)}.` });
    qs.push({ id: `price-${b}`, kind: "choice", ask: `"How much is the ${name} banquet?"`, options: ["$75 per person", "$85 per person", "$105 per person", "$125 per person"], answer: `$${BANQUET_PRICE[b]} per person`, say: `The ${name} is $${BANQUET_PRICE[b]} per person.` });
    COURSES[b].forEach((c, i) => {
      // Both banquets have fried rice, so "which has the fried rice?" has no single answer.
      if (c.name !== "fried rice") qs.push({ id: `which-${b}-${i}`, kind: "choice", ask: `Which banquet has the ${c.name}?`, options: ["Classic", "Premium", "Neither"], answer: name, say: `The ${c.name} ${c.name.endsWith("s") ? "are" : "is"} in the ${name} banquet.` });
      const next = COURSES[b][i + 1];
      if (next) {
        const others = COURSES[b].filter((x) => x !== next && x !== c).map((x) => x.name);
        const wrong = [others[(i + 2) % others.length], others[(i + 4) % others.length], others[(i + 6) % others.length]];
        qs.push({ id: `after-${b}-${i}`, kind: "choice", ask: `In the ${name}, what comes out after the ${c.name}?`, options: [next.name, ...wrong], answer: next.name, say: `After the ${c.name}, we bring out the ${next.name}.` });
      }
    });
  }
  NEITHER.forEach((d, i) => qs.push({ id: `which-neither-${i}`, kind: "choice", ask: `Which banquet has the ${d}?`, options: ["Classic", "Premium", "Neither"], answer: "Neither", say: `The ${d} isn't in a banquet. It's on the à la carte menu.` }));

  const C = COURSES.classic;
  const P = COURSES.premium;
  const typed: [string, string, Course[], string][] = [
    ["dessert-classic", `"What's the dessert in the Classic?"`, [C[8]], `The Classic finishes with ${C[8].name}.`],
    ["dessert-premium", `"What's the dessert in the Premium?"`, [P[8]], `The Premium finishes with a ${P[8].name}.`],
    ["start-classic", `"What do we start with in the Classic?"`, [C[0], C[1]], `The Classic starts with ${C[0].name}, then ${C[1].name}.`],
    ["start-premium", `"What comes first in the Premium?"`, [P[0], P[1]], `The Premium starts with ${P[0].name}, then ${P[1].name}.`],
    ["seafood-premium", `"What seafood is in the Premium?"`, [P[2], P[3], P[4]], `There are ${P[2].name}, ${P[3].name} and ${P[4].name}, and the fried rice has prawns.`],
    ["beef-premium", `"Is there beef in the Premium?"`, [P[5]], `Yes, there's ${P[5].name}.`],
    ["beef-classic", `"Is there beef in the Classic?"`, [C[5]], `Yes, there's the ${C[5].name}.`],
    ["meat-classic", `"What meat is in the Classic?"`, [C[1], C[2], C[3], C[5]], `There are ${C[1].name}, ${C[2].name}, ${C[3].name} and the ${C[5].name}.`],
    ["veg-premium", `"Are there any vegetables in the Premium?"`, [P[6]], `Yes, there are ${P[6].name}.`],
    ["noodle-classic", `"Do we get noodles in the Classic?"`, [C[4]], `Yes, there are ${C[4].name}.`],
    ["rice-premium", `"What's the rice in the Premium?"`, [P[7]], `The Premium has ${P[7].name}.`],
  ];
  for (const [id, ask, need, say] of typed) qs.push({ id, kind: "type", ask, need, say });

  const facts: [string, string, string, string[]][] = [
    ["veg-two", `"Can just the two of us have the vegetarian banquet?"`, "Yes. It's for two or more, from $75 each, with eight dishes.", ["No, it's for four people or more.", "Sorry, we don't have a vegetarian banquet.", "Yes, it's $85 each, nine dishes."]],
    ["sunday", `"Is the banquet the same price on a Sunday?"`, "There's a 15% surcharge on Sundays and public holidays.", ["Yes, it's the same every day.", "There's a 10% surcharge on weekends.", "It's $10 more per person on Sundays."]],
    ["minimum", `"Is there a minimum spend?"`, "Yes, it's $35 per person for dining in.", ["No, there isn't.", "Yes, it's $50 per table.", "Yes, it's $25 per person."]],
    ["courses", `"How many courses are in the Classic and the Premium?"`, "Nine courses each.", ["Seven courses each.", "Eight in the Classic, ten in the Premium.", "Twelve courses each."]],
  ];
  for (const [id, ask, answer, wrong] of facts) qs.push({ id: `fact-${id}`, kind: "choice", ask, options: [answer, ...wrong], answer, say: answer });
  return qs;
}

export const DRILL_POOL: DrillQuestion[] = pool();

export const ROUND_SIZE = 8;

export const RANKS = ["Trainee", "Waiter", "Senior Waiter", "Head Waiter"] as const;
/** Clean manager's checks needed at each rank to move up. */
export const CLEAN_TO_RANK_UP = 3;

/**
 * A round: both banquets in full, then six more, misses first (most missed first), the rest at random.
 * The quick questions come before the two full recalls, which close the round.
 */
export function buildRound(miss: Record<string, number>, random: () => number = Math.random): DrillQuestion[] {
  const shuffled = <T,>(xs: T[]) => xs.map((x) => [random(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  const quick = shuffled(DRILL_POOL.filter((q) => q.kind !== "recall"));
  const weak = quick.filter((q) => (miss[q.id] ?? 0) > 0).sort((a, b) => (miss[b.id] ?? 0) - (miss[a.id] ?? 0)).slice(0, 4);
  // Not two questions of the same family ("which", "after", …) in a row more than needed: spread by kind.
  const rest = quick.filter((q) => !weak.includes(q));
  const picked = [...weak];
  const families = new Map<string, number>();
  for (const q of picked) families.set(q.id.split("-")[0], (families.get(q.id.split("-")[0]) ?? 0) + 1);
  for (const q of rest) {
    if (picked.length >= ROUND_SIZE - 2) break;
    const f = q.id.split("-")[0];
    if ((families.get(f) ?? 0) >= 2) continue;
    families.set(f, (families.get(f) ?? 0) + 1);
    picked.push(q);
  }
  const recalls = shuffled(DRILL_POOL.filter((q) => q.kind === "recall"));
  return [...shuffled(picked), ...recalls];
}

/** A typed answer: which of the needed courses it names. */
export function typedHits(answer: string, need: Course[]): boolean[] {
  const words = normWords(answer);
  return need.map((c) => coursePos(words, c) >= 0);
}

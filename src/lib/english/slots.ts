import { LEX_NOUNS, LEX_VERBS, type LexNoun, type LexVerb, type NounClass, type VerbTag } from "@/data/grammarLexicon";
import type { EgItem } from "@/data/englishGrammar";

/**
 * Sentence patterns for the Grammar Hall (Kai, 2026-12-08): each question keeps its structure (the part
 * the grammar point tests) and swaps its other words for words from the learner's own cards. A pattern
 * lists the item's text with {slot} or {slot:form} placeholders, and what each slot may hold. Only words
 * in data/grammarLexicon count, so a slot knows what its word means (a person, a place, a document…)
 * and how it changes (plural, past, -ing). When no card fits, the slot keeps the item's own word, so a
 * question with nothing to swap reads exactly as written.
 */

export type Slot =
  | {
      pos: "n";
      /** The item's own word: a lexicon noun, or with `raw`, a phrase used as it stands (Kyoto, my homework). */
      def: string;
      raw?: boolean;
      /** Kinds of noun that fit. With `objOf`, the verb's own object kinds are used instead. */
      cls?: NounClass[];
      count?: "c" | "u";
      /** Only words starting with a vowel sound (so "a ___" is wrong). */
      sound?: "vowel";
      /** The verb slot this noun is the object of. */
      objOf?: string;
      /** Changes only together with its verb (the item's own object only suits the item's own verb). */
      withVerb?: boolean;
    }
  | {
      pos: "v";
      def: string;
      tags?: VerbTag[];
      /** Needs an object (the noun slot that names it has `objOf`). */
      obj?: boolean;
    };

export type EgTextField = "prompt" | "wrong" | "options" | "answer" | "accepted" | "explain";

export interface EgPattern {
  slots: Record<string, Slot>;
  /**
   * Word swaps applied, in order, to every field of the item to make the pattern: [the item's words,
   * the placeholder]. Whole words only, case-sensitive. A field given below is used instead.
   */
  sub?: [string, string][];
  /** The item's fields with placeholders; a field left out stays as the item has it. */
  prompt?: string;
  wrong?: string;
  options?: string[];
  answer?: string;
  accepted?: string[];
  explain?: string;
}

/** An item as asked: its words filled in, and which of them came from the learner's cards. */
export type FilledItem = EgItem & { uses?: string[] };

/* ------------------------------- the lexicon ------------------------------- */

function mergeBy<T extends { w: string }>(list: T[], merge: (a: T, b: T) => T): Map<string, T> {
  const m = new Map<string, T>();
  for (const x of list) m.set(x.w, m.has(x.w) ? merge(m.get(x.w)!, x) : x);
  return m;
}
const uniq = <T,>(a: T[] = [], b: T[] = []) => [...new Set([...a, ...b])];

export const NOUNS = mergeBy<LexNoun>(LEX_NOUNS, (a, b) => ({ ...a, ...b, cls: uniq(a.cls, b.cls) }));
export const VERBS = mergeBy<LexVerb>(LEX_VERBS, (a, b) => ({ ...a, ...b, obj: a.obj || b.obj ? uniq(a.obj, b.obj) : undefined, tags: uniq(a.tags, b.tags) }));

/* ---------------------------------- forms ---------------------------------- */

/** "a" or "an", by the sound the word starts with. */
export function article(word: string): "a" | "an" {
  const w = word.toLowerCase();
  if (/^(hour|honest|honour|heir)/.test(w)) return "an";
  if (/^(uni|use|usu|uti|ure|eu|ewe|one|once|ufo)/.test(w)) return "a";
  return /^[aeiou]/.test(w) ? "an" : "a";
}

export function plural(n: LexNoun): string {
  if (n.pl) return n.pl;
  if (n.u || n.plOnly) return n.w;
  if (/(s|x|z|ch|sh)$/.test(n.w)) return `${n.w}es`;
  if (/[^aeiou]y$/.test(n.w)) return `${n.w.slice(0, -1)}ies`;
  return `${n.w}s`;
}

function regularPast(v: LexVerb): string {
  const w = v.w;
  if (v.dbl) return `${w}${w.at(-1)}ed`;
  if (w.endsWith("e")) return `${w}d`;
  if (/[^aeiou]y$/.test(w)) return `${w.slice(0, -1)}ied`;
  return `${w}ed`;
}

export function verbForm(v: LexVerb, form: string): string {
  const w = v.w;
  switch (form) {
    case "":
      return w;
    case "past":
      return v.f?.[0] ?? regularPast(v);
    case "pp":
      return v.f?.[1] ?? regularPast(v);
    case "ing":
      if (v.dbl) return `${w}${w.at(-1)}ing`;
      if (w.endsWith("ie")) return `${w.slice(0, -2)}ying`;
      if (/[^eoy]e$/.test(w)) return `${w.slice(0, -1)}ing`;
      return `${w}ing`;
    case "s":
      if (/(s|x|z|ch|sh|o)$/.test(w)) return `${w}es`;
      if (/[^aeiou]y$/.test(w)) return `${w.slice(0, -1)}ies`;
      return `${w}s`;
    case "alt": {
      // A wrong form for a choice: "have saw" where the past differs from the participle, else "visits".
      const past = verbForm(v, "past");
      return past !== verbForm(v, "pp") ? `have ${past}` : verbForm(v, "s");
    }
    default:
      throw new Error(`Unknown verb form: ${form}`);
  }
}

function nounForm(n: LexNoun, form: string): string {
  switch (form) {
    case "":
      return n.w;
    case "pl":
      return plural(n);
    case "a":
      return n.u || n.plOnly ? n.w : `${article(n.w)} ${n.w}`;
    case "the":
      return `the ${n.w}`;
    case "art":
      return article(n.w);
    case "sound":
      return article(n.w) === "an" ? "vowel" : "consonant";
    case "Cap":
      return cap(n.w);
    case "Pl":
      return cap(plural(n));
    case "A":
      return cap(nounForm(n, "a"));
    default:
      throw new Error(`Unknown noun form: ${form}`);
  }
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* --------------------------------- filling --------------------------------- */

type Pick = { noun?: LexNoun; verb?: LexVerb; raw?: string; mine: boolean };

const fits = (n: LexNoun, slot: Extract<Slot, { pos: "n" }>, cls: NounClass[] | undefined) =>
  (!cls || n.cls.some((c) => cls.includes(c))) &&
  (slot.count !== "c" || (!n.u && !n.plOnly)) &&
  (slot.count !== "u" || !!n.u) &&
  !n.plOnly &&
  (slot.sound !== "vowel" || article(n.w) === "an");

function pickOne<T>(list: T[], random: () => number): T | undefined {
  return list.length ? list[Math.floor(random() * list.length) % list.length] : undefined;
}

/** Choose each slot's word: verbs first, then the nouns that depend on them. */
export function choose(slots: Record<string, Slot>, learned: Set<string>, random: () => number = Math.random): Record<string, Pick> {
  const out: Record<string, Pick> = {};
  const used = new Set<string>();
  const names = Object.keys(slots).sort((a, b) => rank(slots[a]) - rank(slots[b]));
  for (const name of names) {
    const s = slots[name];
    if (s.pos === "v") {
      const mine = [...VERBS.values()].filter(
        (v) => learned.has(v.w) && !used.has(v.w) && (s.tags ?? []).every((t) => v.tags?.includes(t)) && (!s.obj || (v.obj?.length ?? 0) > 0) && (s.obj || !!s.tags?.length),
      );
      const v = pickOne(mine, random);
      const verb = v ?? VERBS.get(s.def)!;
      out[name] = { verb, mine: !!v };
      used.add(verb.w);
      continue;
    }
    const verbPick = s.objOf ? out[s.objOf] : undefined;
    const cls = s.cls ?? verbPick?.verb?.obj;
    const ok = (n: LexNoun) => !used.has(n.w) && fits(n, s, cls);
    const free = cls?.length && (!s.withVerb || verbPick?.mine);
    const mine = free ? pickOne([...NOUNS.values()].filter((n) => learned.has(n.w) && ok(n)), random) : undefined;
    if (mine) {
      out[name] = { noun: mine, mine: true };
      used.add(mine.w);
    } else if (verbPick?.mine) {
      // The verb changed and none of the learner's nouns fits it: a listed noun that does.
      const n = pickOne([...NOUNS.values()].filter(ok), random)!;
      out[name] = { noun: n, mine: false };
      used.add(n.w);
    } else {
      out[name] = s.raw ? { raw: s.def, mine: false } : { noun: NOUNS.get(s.def)!, mine: false };
      used.add(s.def);
    }
  }
  return out;
}
const rank = (s: Slot) => (s.pos === "v" ? 0 : s.objOf ? 2 : 1);

export function render(text: string, picks: Record<string, Pick>): string {
  const out = text.replace(/\{(\w+)(?::(\w+))?\}/g, (_, name: string, form = "") => {
    const p = picks[name];
    if (!p) throw new Error(`No slot ${name}`);
    if (p.raw !== undefined) return /^(Cap|Pl|A)$/.test(form) ? cap(p.raw) : p.raw;
    return p.verb ? verbForm(p.verb, form) : nounForm(p.noun!, form);
  });
  return out;
}

const capFirst = (s: string) => s.replace(/^[a-z]/, (c) => c.toUpperCase());

/** Apply the pattern's word swaps to one of the item's texts (never inside a placeholder already made). */
export function substitute(text: string, sub: [string, string][] = []): string {
  let out = text;
  for (const [from, to] of sub) {
    const re = new RegExp(`(?<![A-Za-z'])${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "g");
    out = out
      .split(/(\{[^}]*\})/)
      .map((part) => (part.startsWith("{") ? part : part.replace(re, to)))
      .join("");
  }
  return out;
}

/** The item's fields as placeholders: the pattern's own, else the item's with the swaps applied. */
export function templates(item: EgItem, pattern: EgPattern) {
  const t = (own: string | undefined, base: string | undefined) => own ?? (base === undefined ? undefined : substitute(base, pattern.sub));
  const ts = (own: string[] | undefined, base: string[] | undefined) => own ?? base?.map((b) => substitute(b, pattern.sub));
  return {
    prompt: t(pattern.prompt, item.prompt)!,
    wrong: t(pattern.wrong, item.wrong),
    options: ts(pattern.options, item.options),
    answer: t(pattern.answer, item.answer)!,
    accepted: ts(pattern.accepted, item.accepted),
    explain: t(pattern.explain, item.explain)!,
  };
}

function fill(item: EgItem, pattern: EgPattern, picks: Record<string, Pick>): EgItem {
  const r = (x: string) => render(x, picks);
  const t = templates(item, pattern);
  return {
    ...item,
    prompt: capFirst(r(t.prompt)),
    wrong: t.wrong === undefined ? undefined : r(t.wrong),
    options: t.options?.map(r),
    answer: r(t.answer),
    accepted: t.accepted?.map(r),
    explain: capFirst(r(t.explain)),
  };
}

/** The checks a filled item must pass; one that fails is asked with its own words instead. */
export function itemProblems(it: EgItem): string[] {
  const p: string[] = [];
  const all = [it.prompt, it.wrong ?? "", it.answer, it.explain, ...(it.options ?? []), ...(it.accepted ?? [])];
  if (all.some((t) => /[{}]/.test(t))) p.push("placeholder left");
  if (it.kind === "choose") {
    if (!it.options?.includes(it.answer)) p.push("answer not among the options");
    if (new Set(it.options).size !== it.options?.length) p.push("two options are the same");
  } else if (!it.prompt.includes("___") && it.kind !== "fix") p.push("no gap");
  if (it.kind === "fix" && (!it.wrong || !it.prompt.includes(it.wrong))) p.push("the wrong part isn't in the sentence");
  if (it.kind === "fix" && it.wrong === it.answer) p.push("the correction is the mistake");
  return p;
}

/** The item with its slots filled from the learner's words (lower-case card words). */
export function fillItem(item: EgItem, pattern: EgPattern | undefined, learned: Set<string>, random: () => number = Math.random): FilledItem {
  if (!pattern) return item;
  const picks = choose(pattern.slots, learned, random);
  const filled = fill(item, pattern, picks);
  if (itemProblems(filled).length) return item;
  const uses = Object.values(picks)
    .filter((p) => p.mine)
    .map((p) => (p.verb ?? p.noun)!.w);
  return uses.length ? { ...filled, uses } : filled;
}

/** The item exactly as its pattern reads with every slot left at its own word. */
export function defaultFill(item: EgItem, pattern: EgPattern): EgItem {
  return fill(item, pattern, choose(pattern.slots, new Set()));
}

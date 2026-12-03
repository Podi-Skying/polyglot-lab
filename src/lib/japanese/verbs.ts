/**
 * Rule-based Japanese verb conjugation for the grammar workshop.
 *
 * Three layers, as the design review asked (docs/JAPANESE_GRAMMAR.md):
 * 1. the verb's class (godan / ichidan / irregular する・来る),
 * 2. the target form as separate dimensions (polarity × tense × politeness, or the te-form),
 * 3. the result, built by rule and explained step by step.
 *
 * A form is always a stem piece + an ending piece, so the Verb Forge can let the
 * learner pick the two pieces. The stem is NOT one fixed block: 飲む uses 飲ま
 * before ない, 飲み before ます and 飲ん before だ (sound change).
 */

export type VerbClass = "godan" | "ichidan" | "suru" | "kuru";
export type Polarity = "positive" | "negative";
export type Tense = "nonpast" | "past";
export type Politeness = "plain" | "polite";

/** A target form: either the three dimensions, or the te-form (a connecting form with no tense or politeness). */
export type FormSpec = { te: true } | { te?: false; polarity: Polarity; tense: Tense; politeness: Politeness };

export interface VerbDef {
  id: string;
  /** Dictionary form as written, e.g. 飲む, 勉強する. */
  dict: string;
  /** Reading in kana, e.g. のむ. */
  kana: string;
  cls: VerbClass;
  meaning: string;
  meaningEn: string;
}

export interface Conjugated {
  /** Written form, e.g. 飲んだ. */
  surface: string;
  /** Kana reading, e.g. のんだ. */
  kana: string;
  /** The two pieces: stem + ending, written. */
  stem: string;
  ending: string;
  /** Rule steps, in order, for the explanation. Language-neutral codes plus values. */
  steps: RuleStep[];
}

export type RuleStep =
  | { code: "class"; cls: VerbClass; last?: string }
  | { code: "row"; from: string; to: string; row: "a" | "i" }
  | { code: "dropRu" }
  | { code: "onbin"; from: string; to: string }
  | { code: "ikuException" }
  | { code: "suru" }
  | { code: "kuru"; reading: string }
  | { code: "ending"; ending: string };

/** Godan endings by the dictionary form's last kana: a-row, i-row, and the sound change before た/て. */
const GODAN: Record<string, { a: string; i: string; onbin: string; voiced: boolean }> = {
  う: { a: "わ", i: "い", onbin: "っ", voiced: false },
  つ: { a: "た", i: "ち", onbin: "っ", voiced: false },
  る: { a: "ら", i: "り", onbin: "っ", voiced: false },
  む: { a: "ま", i: "み", onbin: "ん", voiced: true },
  ぶ: { a: "ば", i: "び", onbin: "ん", voiced: true },
  ぬ: { a: "な", i: "に", onbin: "ん", voiced: true },
  く: { a: "か", i: "き", onbin: "い", voiced: false },
  ぐ: { a: "が", i: "ぎ", onbin: "い", voiced: true },
  す: { a: "さ", i: "し", onbin: "し", voiced: false },
};

export const isTe = (s: FormSpec): s is { te: true } => s.te === true;

/** Stable key for a form, e.g. "polite-past-positive" or "te". */
export function formKey(s: FormSpec): string {
  return isTe(s) ? "te" : `${s.politeness}-${s.tense}-${s.polarity}`;
}

export function specFromKey(key: string): FormSpec {
  if (key === "te") return { te: true };
  const [politeness, tense, polarity] = key.split("-") as [Politeness, Tense, Polarity];
  return { politeness, tense, polarity };
}

/** Ending for a spec. Plain past endings depend on the sound change, so they are chosen by the caller. */
function politeEnding(s: { polarity: Polarity; tense: Tense }): string {
  if (s.tense === "nonpast") return s.polarity === "positive" ? "ます" : "ません";
  return s.polarity === "positive" ? "ました" : "ませんでした";
}

/** 行く is the one godan く-verb whose sound change is っ, not い (行った, not ×行いた). */
const isIku = (v: VerbDef) => v.cls === "godan" && v.dict.endsWith("行く");

/** Conjugate a verb into a form, with the stem/ending split and the rule steps. */
export function conjugate(v: VerbDef, spec: FormSpec): Conjugated {
  const steps: RuleStep[] = [];
  const done = (stem: string, ending: string, kanaStem: string): Conjugated => {
    steps.push({ code: "ending", ending });
    return { surface: stem + ending, kana: kanaStem + ending, stem, ending, steps };
  };

  if (v.cls === "suru") {
    steps.push({ code: "class", cls: "suru" });
    const pre = v.dict.slice(0, -2);
    const kpre = v.kana.slice(0, -2);
    if (!isTe(spec) && spec.politeness === "plain" && spec.tense === "nonpast" && spec.polarity === "positive") return done(pre + "す", "る", kpre + "す");
    steps.push({ code: "suru" });
    if (isTe(spec)) return done(pre + "し", "て", kpre + "し");
    if (spec.politeness === "polite") return done(pre + "し", politeEnding(spec), kpre + "し");
    if (spec.polarity === "negative") return done(pre + "し", spec.tense === "past" ? "なかった" : "ない", kpre + "し");
    return done(pre + "し", "た", kpre + "し");
  }

  if (v.cls === "kuru") {
    steps.push({ code: "class", cls: "kuru" });
    const pre = v.dict.slice(0, -1); // 来
    const kpre = v.kana.slice(0, -2); // "" for くる
    if (!isTe(spec) && spec.politeness === "plain" && spec.tense === "nonpast" && spec.polarity === "positive") return done(pre, "る", kpre + "く");
    const reading = !isTe(spec) && spec.politeness === "plain" && spec.polarity === "negative" ? "こ" : "き";
    steps.push({ code: "kuru", reading });
    if (isTe(spec)) return done(pre, "て", kpre + reading);
    if (spec.politeness === "polite") return done(pre, politeEnding(spec), kpre + reading);
    if (spec.polarity === "negative") return done(pre, spec.tense === "past" ? "なかった" : "ない", kpre + reading);
    return done(pre, "た", kpre + reading);
  }

  const stem = v.dict.slice(0, -1);
  const kstem = v.kana.slice(0, -1);
  const last = v.dict.slice(-1);

  if (v.cls === "ichidan") {
    steps.push({ code: "class", cls: "ichidan", last });
    if (!isTe(spec) && spec.politeness === "plain" && spec.tense === "nonpast" && spec.polarity === "positive") return done(stem, "る", kstem);
    steps.push({ code: "dropRu" });
    if (isTe(spec)) return done(stem, "て", kstem);
    if (spec.politeness === "polite") return done(stem, politeEnding(spec), kstem);
    if (spec.polarity === "negative") return done(stem, spec.tense === "past" ? "なかった" : "ない", kstem);
    return done(stem, "た", kstem);
  }

  // godan
  const row = GODAN[last];
  if (!row) throw new Error(`Unknown godan ending ${last} in ${v.dict}`);
  steps.push({ code: "class", cls: "godan", last });
  if (!isTe(spec) && spec.politeness === "plain" && spec.tense === "nonpast" && spec.polarity === "positive") return done(stem, last, kstem);
  if (!isTe(spec) && spec.politeness === "polite") {
    steps.push({ code: "row", from: last, to: row.i, row: "i" });
    return done(stem + row.i, politeEnding(spec), kstem + row.i);
  }
  if (!isTe(spec) && spec.polarity === "negative") {
    steps.push({ code: "row", from: last, to: row.a, row: "a" });
    return done(stem + row.a, spec.tense === "past" ? "なかった" : "ない", kstem + row.a);
  }
  // plain past positive or te: sound change
  const iku = isIku(v);
  const onbin = iku ? "っ" : row.onbin;
  steps.push(iku ? { code: "ikuException" } : { code: "onbin", from: last, to: onbin });
  const ending = isTe(spec) ? (row.voiced && !iku ? "で" : "て") : row.voiced && !iku ? "だ" : "た";
  return done(stem + onbin, ending, kstem + onbin);
}

/** The forms the forge teaches, in the order they unlock. */
export const FORGE_FORMS = [
  "polite-nonpast-positive",
  "polite-nonpast-negative",
  "polite-past-positive",
  "polite-past-negative",
  "plain-nonpast-negative",
  "plain-past-positive",
  "plain-past-negative",
  "te",
] as const;
export type ForgeForm = (typeof FORGE_FORMS)[number];

/** Treat a verb as if it were another class: how learners usually get it wrong (帰る as ichidan → ×帰ます). */
function asClass(v: VerbDef, cls: VerbClass): VerbDef | null {
  if (cls === v.cls) return null;
  if (cls === "ichidan" && v.dict.endsWith("る") && v.cls === "godan") return { ...v, cls };
  if (cls === "godan" && v.dict.endsWith("る") && v.cls === "ichidan") return { ...v, cls };
  return null;
}

/**
 * Stem pieces to choose from: the right one, the stems this verb uses for other
 * forms (飲ま/飲み/飲ん), and the stems a wrong class would give (食べら, 帰).
 */
export function stemOptions(v: VerbDef, spec: FormSpec): string[] {
  const set = new Set<string>();
  set.add(conjugate(v, spec).stem);
  for (const k of FORGE_FORMS) set.add(conjugate(v, specFromKey(k)).stem);
  for (const cls of ["godan", "ichidan"] as const) {
    const wrong = asClass(v, cls);
    if (wrong) for (const k of FORGE_FORMS) set.add(conjugate(wrong, specFromKey(k)).stem);
  }
  return [...set];
}

/** Ending pieces to choose from: every ending the forge uses. */
export const ENDINGS = ["ます", "ません", "ました", "ませんでした", "ない", "なかった", "た", "だ", "て", "で"] as const;

/** The forge's answer check: the right surface counts, however it was split. */
export function forgeCorrect(v: VerbDef, spec: FormSpec, stem: string, ending: string): boolean {
  return stem + ending === conjugate(v, spec).surface;
}

/**
 * English word forms by rule, for the Verb Forms, Error Correction and Prefix & Suffix questions.
 * Pure and offline. Only forms the rules are sure of are used; anything doubtful is left out
 * rather than risk teaching a wrong form.
 */

/** Base → [past simple, past participle]. Common irregular verbs; compounds (understand, overcome) follow their last part. */
const IRREGULAR: Record<string, [string, string]> = {
  arise: ["arose", "arisen"], awake: ["awoke", "awoken"], be: ["was", "been"], bear: ["bore", "borne"], beat: ["beat", "beaten"],
  become: ["became", "become"], begin: ["began", "begun"], bend: ["bent", "bent"], bet: ["bet", "bet"], bind: ["bound", "bound"],
  bite: ["bit", "bitten"], bleed: ["bled", "bled"], blow: ["blew", "blown"], break: ["broke", "broken"], breed: ["bred", "bred"],
  bring: ["brought", "brought"], build: ["built", "built"], burst: ["burst", "burst"], buy: ["bought", "bought"], cast: ["cast", "cast"],
  catch: ["caught", "caught"], choose: ["chose", "chosen"], cling: ["clung", "clung"], come: ["came", "come"], cost: ["cost", "cost"],
  creep: ["crept", "crept"], cut: ["cut", "cut"], deal: ["dealt", "dealt"], dig: ["dug", "dug"], do: ["did", "done"], draw: ["drew", "drawn"],
  drink: ["drank", "drunk"], drive: ["drove", "driven"], eat: ["ate", "eaten"], fall: ["fell", "fallen"], feed: ["fed", "fed"],
  feel: ["felt", "felt"], fight: ["fought", "fought"], find: ["found", "found"], flee: ["fled", "fled"], fling: ["flung", "flung"],
  fly: ["flew", "flown"], forbid: ["forbade", "forbidden"], forget: ["forgot", "forgotten"], forgive: ["forgave", "forgiven"],
  freeze: ["froze", "frozen"], get: ["got", "got"], give: ["gave", "given"], go: ["went", "gone"], grind: ["ground", "ground"],
  grow: ["grew", "grown"], hang: ["hung", "hung"], have: ["had", "had"], hear: ["heard", "heard"], hide: ["hid", "hidden"], hit: ["hit", "hit"],
  hold: ["held", "held"], hurt: ["hurt", "hurt"], keep: ["kept", "kept"], kneel: ["knelt", "knelt"], know: ["knew", "known"],
  lay: ["laid", "laid"], lead: ["led", "led"], leave: ["left", "left"], lend: ["lent", "lent"], let: ["let", "let"], lie: ["lay", "lain"],
  light: ["lit", "lit"], lose: ["lost", "lost"], make: ["made", "made"], mean: ["meant", "meant"], meet: ["met", "met"], pay: ["paid", "paid"],
  put: ["put", "put"], quit: ["quit", "quit"], read: ["read", "read"], ride: ["rode", "ridden"], ring: ["rang", "rung"], rise: ["rose", "risen"],
  run: ["ran", "run"], say: ["said", "said"], see: ["saw", "seen"], seek: ["sought", "sought"], sell: ["sold", "sold"], send: ["sent", "sent"],
  set: ["set", "set"], shake: ["shook", "shaken"], shed: ["shed", "shed"], shine: ["shone", "shone"], shoot: ["shot", "shot"],
  show: ["showed", "shown"], shrink: ["shrank", "shrunk"], shut: ["shut", "shut"], sing: ["sang", "sung"], sink: ["sank", "sunk"],
  sit: ["sat", "sat"], sleep: ["slept", "slept"], slide: ["slid", "slid"], speak: ["spoke", "spoken"], spend: ["spent", "spent"],
  spin: ["spun", "spun"], split: ["split", "split"], spread: ["spread", "spread"], spring: ["sprang", "sprung"], stand: ["stood", "stood"],
  steal: ["stole", "stolen"], stick: ["stuck", "stuck"], sting: ["stung", "stung"], strike: ["struck", "struck"], strive: ["strove", "striven"],
  swear: ["swore", "sworn"], sweep: ["swept", "swept"], swim: ["swam", "swum"], swing: ["swung", "swung"], take: ["took", "taken"],
  teach: ["taught", "taught"], tear: ["tore", "torn"], tell: ["told", "told"], think: ["thought", "thought"], throw: ["threw", "thrown"],
  tread: ["trod", "trodden"], wake: ["woke", "woken"], wear: ["wore", "worn"], weave: ["wove", "woven"], weep: ["wept", "wept"],
  win: ["won", "won"], wind: ["wound", "wound"], withdraw: ["withdrew", "withdrawn"], write: ["wrote", "written"],
};
const COMPOUND_PREFIXES = ["under", "over", "with", "mis", "out", "fore", "re", "up", "be"];

const VOWEL = /[aeiou]/;

/** Normalise a part-of-speech label from a sheet or the dictionary ("adj.", "Adjective", "v") to one word. */
export function posOf(label?: string): "noun" | "verb" | "adjective" | "adverb" | undefined {
  const p = (label ?? "").trim().toLowerCase().replace(/\.$/, "");
  if (["n", "noun"].includes(p)) return "noun";
  if (["v", "vt", "vi", "verb", "phr v", "phrasal verb"].includes(p)) return "verb";
  if (["adj", "adjective", "a"].includes(p)) return "adjective";
  if (["adv", "adverb"].includes(p)) return "adverb";
  return undefined;
}

function irregular(base: string): [string, string] | undefined {
  if (IRREGULAR[base]) return IRREGULAR[base];
  for (const pre of COMPOUND_PREFIXES) {
    const rest = base.slice(pre.length);
    if (base.startsWith(pre) && rest.length >= 2 && IRREGULAR[rest]) {
      const [a, b] = IRREGULAR[rest];
      return [pre + a, pre + b];
    }
  }
  return undefined;
}

/**
 * Regular -ed forms. One-syllable consonant–vowel–consonant verbs double (stop → stopped). Longer ones
 * double only when the stress is last, which spelling can't show, so both spellings are accepted there.
 */
function regularEd(base: string): string[] {
  if (base.endsWith("e")) return [base + "d"];
  if (/[^aeiou]y$/.test(base)) return [base.slice(0, -1) + "ied"];
  const cvc = /[^aeiou][aeiou][^aeiouwxy]$/.test(base);
  const syllables = base.match(/[aeiouy]+/g)?.length ?? 1;
  if (cvc && syllables === 1) return [base + base.at(-1) + "ed"];
  if (cvc) return [base + "ed", base + base.at(-1) + "ed"];
  return [base + "ed"];
}

/** Past simple and past participle of a verb or phrasal verb ("give up" → "gave up"), each with every accepted spelling. */
export function verbForms(verb: string): { past: string[]; participle: string[] } | null {
  const parts = verb.trim().toLowerCase().split(/\s+/);
  const head = parts[0];
  if (!/^[a-z]+$/.test(head) || head.length < 2) return null;
  const tail = parts.slice(1).join(" ");
  const join = (w: string) => (tail ? `${w} ${tail}` : w);
  const irr = irregular(head);
  if (irr) return { past: [join(irr[0])], participle: [join(irr[1])] };
  const ed = regularEd(head).map(join);
  return { past: ed, participle: ed };
}

/** -ing form, for a wrong-form distractor in Error Correction. */
export function ingForm(verb: string): string {
  const v = verb.toLowerCase();
  if (v.endsWith("ie")) return v.slice(0, -2) + "ying";
  if (v.endsWith("e") && !v.endsWith("ee")) return v.slice(0, -1) + "ing";
  return v + "ing";
}

/** Adverb from an adjective (anxious → anxiously, happy → happily, gentle → gently, basic → basically). */
export function adverbOf(adj: string): string | null {
  const a = adj.toLowerCase();
  if (!/^[a-z]{3,}$/.test(a) || a.endsWith("ly")) return null;
  if (/[^aeiou]y$/.test(a)) return a.slice(0, -1) + "ily";
  if (a.endsWith("le")) return a.slice(0, -1) + "y";
  if (a.endsWith("ic")) return a + "ally";
  return a + "ly";
}

/** Comparative and superlative, only where spelling decides it: three or more syllables take more / most. */
export function comparativeOf(adj: string): { comparative: string; superlative: string } | null {
  const a = adj.toLowerCase();
  if (!/^[a-z]+$/.test(a)) return null;
  const syllables = (a.replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length;
  if (syllables >= 3) return { comparative: `more ${a}`, superlative: `most ${a}` };
  return null;
}

export interface Affix {
  suffix: string;
  /** The word class the suffix makes. */
  makes: "noun" | "verb" | "adjective" | "adverb";
  /** Plain English meaning of the suffix. */
  meaning: string;
}

/** Suffixes whose word class is certain. A question is asked only when the card's own part of speech agrees. */
export const SUFFIXES: Affix[] = [
  { suffix: "tion", makes: "noun", meaning: "the act or result of doing something" },
  { suffix: "sion", makes: "noun", meaning: "the act or result of doing something" },
  { suffix: "ment", makes: "noun", meaning: "the act, result or state of something" },
  { suffix: "ness", makes: "noun", meaning: "the state or quality of being something" },
  { suffix: "ity", makes: "noun", meaning: "the state or quality of being something" },
  { suffix: "ance", makes: "noun", meaning: "the state or action of something" },
  { suffix: "ence", makes: "noun", meaning: "the state or action of something" },
  { suffix: "ful", makes: "adjective", meaning: "full of" },
  { suffix: "less", makes: "adjective", meaning: "without" },
  { suffix: "ous", makes: "adjective", meaning: "having the quality of" },
  { suffix: "ive", makes: "adjective", meaning: "tending to do or having the quality of" },
  { suffix: "able", makes: "adjective", meaning: "can be done; able to" },
  { suffix: "ible", makes: "adjective", meaning: "can be done; able to" },
  { suffix: "ise", makes: "verb", meaning: "to make or become" },
  { suffix: "ize", makes: "verb", meaning: "to make or become" },
  { suffix: "ify", makes: "verb", meaning: "to make or become" },
  { suffix: "ly", makes: "adverb", meaning: "in a particular way" },
];

/** The suffix of a word whose class matches the card's part of speech, keeping at least three letters of stem. */
export function suffixOf(word: string, pos?: string): Affix | null {
  const w = word.toLowerCase();
  const p = posOf(pos);
  if (!p || !/^[a-z]+$/.test(w)) return null;
  const hit = SUFFIXES.filter((s) => w.endsWith(s.suffix) && w.length - s.suffix.length >= 3).sort((a, b) => b.suffix.length - a.suffix.length)[0];
  return hit && hit.makes === p ? hit : null;
}

/** Plausible misspellings of a word: a doubled or dropped letter, swapped vowels, ie/ei, a wrong vowel. */
export function misspellings(word: string): string[] {
  const w = word.toLowerCase();
  const out = new Set<string>();
  for (let i = 1; i < w.length; i++) {
    const c = w[i];
    if (/[a-z]/.test(c) && !VOWEL.test(c)) {
      if (w[i - 1] === c) out.add(w.slice(0, i) + w.slice(i + 1));
      else if (w[i + 1] !== c && i < w.length - 1) out.add(w.slice(0, i) + c + w.slice(i));
    }
  }
  if (w.includes("ie")) out.add(w.replace("ie", "ei"));
  if (w.includes("ei")) out.add(w.replace("ei", "ie"));
  const swap: Record<string, string> = { a: "e", e: "i", i: "e", o: "u", u: "o" };
  for (let i = 1; i < w.length - 1; i++) if (swap[w[i]] && /[a-z]/.test(w[i - 1])) out.add(w.slice(0, i) + swap[w[i]] + w.slice(i + 1));
  out.delete(w);
  return [...out].filter((x) => !x.includes("  "));
}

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

/** Adverbs that don't follow the -ly rules. */
const ADVERB_EXCEPTIONS: Record<string, string> = { good: "well", true: "truly", whole: "wholly", due: "duly", public: "publicly", shy: "shyly", sly: "slyly", dry: "drily" };

/** Adverb from an adjective (anxious → anxiously, happy → happily, gentle → gently, basic → basically, full → fully). */
export function adverbOf(adj: string): string | null {
  const a = adj.toLowerCase();
  if (ADVERB_EXCEPTIONS[a]) return ADVERB_EXCEPTIONS[a];
  if (!/^[a-z]{3,}$/.test(a) || a.endsWith("ly")) return null;
  if (/[^aeiou]y$/.test(a)) return a.slice(0, -1) + "ily";
  if (/[^aeiou]le$/.test(a)) return a.slice(0, -1) + "y";
  if (a.endsWith("ic")) return a + "ally";
  if (a.endsWith("ll")) return a + "y";
  return a + "ly";
}

/** How the adverb is made, in plain English, for feedback. */
export function adverbRule(adj: string): string {
  const a = adj.toLowerCase();
  if (ADVERB_EXCEPTIONS[a]) return `“${a}” is irregular: the adverb is “${ADVERB_EXCEPTIONS[a]}”.`;
  if (/[^aeiou]y$/.test(a)) return "Consonant + y: change y to i, then add -ly.";
  if (/[^aeiou]le$/.test(a)) return "Ending in consonant + -le: drop the e and add -y.";
  if (a.endsWith("ic")) return "Ending in -ic: add -ally.";
  if (a.endsWith("ll")) return "Ending in -ll: add -y.";
  return "Most adjectives: add -ly.";
}

const IRREGULAR_DEGREE: Record<string, [string, string]> = {
  good: ["better", "best"], well: ["better", "best"], bad: ["worse", "worst"], far: ["further", "furthest"],
  little: ["less", "least"], many: ["more", "most"], much: ["more", "most"],
};

/**
 * Comparative and superlative, only where the rules are sure: the irregular few, one-syllable adjectives
 * (big → bigger, large → larger, dry → drier), two-syllable ones ending in consonant + y (happy → happier),
 * and three or more syllables (more / most). Other two-syllable adjectives vary, so they're left out.
 */
export function comparativeOf(adj: string): { comparative: string; superlative: string; rule: string } | null {
  const a = adj.toLowerCase();
  if (IRREGULAR_DEGREE[a]) return { comparative: IRREGULAR_DEGREE[a][0], superlative: IRREGULAR_DEGREE[a][1], rule: `“${a}” is irregular: ${a} – ${IRREGULAR_DEGREE[a].join(" – ")}.` };
  if (!/^[a-z]{2,}$/.test(a)) return null;
  // Participle adjectives (tired, bored, interesting) and a few one-syllable words take more / most.
  if (/(ed|ing)$/.test(a) || ["fun", "real", "right", "wrong", "just"].includes(a)) return null;
  const syllables = (a.replace(/e$/, "").match(/[aeiouy]+/g) ?? []).length;
  if (syllables >= 3) return { comparative: `more ${a}`, superlative: `most ${a}`, rule: "Three or more syllables: use more / most." };
  if (syllables === 2) {
    if (!/[^aeiou]y$/.test(a)) return null;
    const stem = a.slice(0, -1) + "i";
    return { comparative: stem + "er", superlative: stem + "est", rule: "Two syllables ending in consonant + y: change y to i, then add -er / -est." };
  }
  if (a.endsWith("e")) return { comparative: a + "r", superlative: a + "st", rule: "Ending in -e: add -r / -st." };
  if (/[^aeiou]y$/.test(a)) return { comparative: a.slice(0, -1) + "ier", superlative: a.slice(0, -1) + "iest", rule: "Consonant + y: change y to i, then add -er / -est." };
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(a) && !/[aeiou]{2}[^aeiou]$/.test(a)) {
    const d = a + a.at(-1);
    return { comparative: d + "er", superlative: d + "est", rule: "One syllable ending consonant–vowel–consonant: double the last letter, then add -er / -est." };
  }
  return { comparative: a + "er", superlative: a + "est", rule: "One syllable: add -er / -est." };
}

/** Why a verb's past forms are what they are, for feedback. */
export function verbRule(verb: string): string {
  const head = verb.trim().toLowerCase().split(/\s+/)[0];
  const irr = irregular(head);
  if (irr) return `“${head}” is irregular: ${head} – ${irr[0]} – ${irr[1]}.`;
  if (head.endsWith("e")) return "Regular verb ending in -e: add -d.";
  if (/[^aeiou]y$/.test(head)) return "Regular verb, consonant + y: change y to i, then add -ed.";
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(head)) return "Regular verb ending consonant–vowel–consonant: the last letter doubles before -ed in one-syllable verbs (and in longer ones stressed at the end).";
  return "Regular verb: add -ed.";
}

/** Particles that complete phrasal verbs ("give up", "look after"). */
export const PARTICLES = ["up", "down", "out", "off", "on", "in", "away", "back", "over", "through", "about", "around", "after", "into", "for", "with", "across", "along"];

/** A two-word phrasal verb split into verb and particle ("give up" → ["give", "up"]), or null. */
export function phrasalParts(phrase: string): [string, string] | null {
  const parts = phrase.trim().toLowerCase().split(/\s+/);
  if (parts.length !== 2 || !/^[a-z]+$/.test(parts[0]) || !PARTICLES.includes(parts[1])) return null;
  return [parts[0], parts[1]];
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

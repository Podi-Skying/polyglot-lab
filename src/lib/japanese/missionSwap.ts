import { nounById, type MissionDef, type NounDef, type Role } from "@/data/japanese";

/**
 * The Word Workshop's missions with their nouns swapped for Japanese words being learned (Kai, 2026-12-08:
 * keep the sentence's structure, change its words). A noun is replaced only by a noun of the same kind
 * (a place for a place, a drink for a drink, a relative time word with the same tense), so the particles,
 * the verb and its form, everything the mission tests, stay right. The English task line changes with it.
 */

/** Each noun as the English task lines say it, with what comes with it ("the library", "at seven"). */
export const MISSION_EN: Record<string, string> = {
  tomodachi: "a friend",
  haha: "my mother",
  sensei: "my teacher",
  kinou: "yesterday",
  kyou: "today",
  ashita: "tomorrow",
  maiasa: "every morning",
  shichiji: "at seven",
  nichiyoubi: "on Sunday",
  gakkou: "school",
  toshokan: "the library",
  eki: "the station",
  kouen: "the park",
  sushi: "sushi",
  pan: "bread",
  mizu: "water",
  koohii: "coffee",
  hon: "books",
  tegami: "a letter",
  eiga: "films",
  nihongo: "Japanese",
  densha: "train",
  basu: "bus",
};

/** Roles whose noun is never swapped: the speaker, and home (帰る goes home, nowhere else). */
const fixedNoun = (id: string) => id === "watashi" || id === "ie";

const sameKind = (a: NounDef, b: NounDef) => a.kind === b.kind && a.tense === b.tense;

/** Replace the English for one noun inside the quoted line, keeping a capital at the start of a sentence. */
function swapEn(line: string, from: string, to: string): string | null {
  const q = line.indexOf('"');
  if (q < 0) return null;
  const head = line.slice(0, q);
  const quote = line.slice(q);
  const re = new RegExp(`(?<![A-Za-z])${from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "i");
  const m = quote.match(re);
  if (!m) return null;
  const capital = m[0][0] !== m[0][0].toLowerCase();
  const rep = capital ? to[0].toUpperCase() + to.slice(1) : to;
  return head + quote.replace(re, rep);
}

export type SwappedMission = MissionDef & { uses?: string[] };

export function swapMission(m: MissionDef, learned: Set<string>, random: () => number = Math.random): SwappedMission {
  let out: MissionDef = { ...m, roles: { ...m.roles }, distractors: [...m.distractors] };
  const uses: string[] = [];
  for (const role of Object.keys(m.roles) as Role[]) {
    const id = out.roles[role]!;
    const own = nounById(id);
    if (!own || fixedNoun(id)) continue;
    const taken = new Set(Object.values(out.roles));
    const options = [...learned].map(nounById).filter((n): n is NounDef => !!n && !taken.has(n.id) && !fixedNoun(n.id) && sameKind(n, own) && !!MISSION_EN[n.id]);
    const pick = options[Math.floor(random() * options.length) % Math.max(options.length, 1)];
    if (!pick) continue;
    const sayEn = swapEn(out.sayEn, MISSION_EN[id], MISSION_EN[pick.id]);
    if (!sayEn) continue;
    out = {
      ...out,
      sayEn,
      roles: { ...out.roles, [role]: pick.id },
      // A tile that was a distractor is now the answer: the old word takes its place among the distractors.
      distractors: out.distractors.map((d) => (d === pick.id ? id : d)),
    };
    uses.push(pick.id);
  }
  return uses.length ? { ...out, uses } : m;
}

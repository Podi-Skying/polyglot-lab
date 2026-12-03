import { fmt, type useI18n } from "@/i18n";
import { nounById, verbById, ROLE_ORDER, type MissionDef } from "@/data/japanese";
import { expectedPoliteness, type Issue } from "@/lib/japanese/sentence";
import type { RuleStep } from "@/lib/japanese/verbs";

type Dict = ReturnType<typeof useI18n>["t"];

/** One sentence that says what went wrong (or what to notice), in the interface language. */
export function issueText(i: Issue, m: MissionDef, t: Dict): string {
  const G = t.grammar;
  const noun = i.noun ? (nounById(i.noun)?.surface ?? i.noun) : "";
  const verb = verbById(m.verb)?.dict ?? "";
  const vars = { noun, verb, p: i.particle ?? "", exp: i.expected === "" ? G.noParticle : (i.expected ?? ""), role: i.role ? G.roles[i.role] : "", who: G.listeners[m.listener] };
  switch (i.code) {
    case "register":
      return fmt(expectedPoliteness(m) === "polite" ? G.issues.registerPolite : G.issues.registerPlain, vars);
    case "tense":
      return fmt(G.issues.tense, { tense: G.tense[m.form.tense] });
    case "polarity":
      return fmt(G.issues.polarity, { polarity: G.polarity[m.form.polarity] });
    case "badParticle":
      return fmt(i.expected === undefined ? G.issues.badParticleNoExp : G.issues.badParticle, vars);
    default:
      return fmt(G.issues[i.code], vars);
  }
}

/** The hint: which parts the sentence needs, and which register. */
export function hintText(m: MissionDef, t: Dict): string[] {
  const G = t.grammar;
  const roles = ROLE_ORDER.filter((r) => m.roles[r] && !(m.optional ?? []).includes(r)).map((r) => G.roles[r]);
  const register = G.registers[expectedPoliteness(m)];
  return [fmt(G.hintRoles, { roles: roles.join("・") }), fmt(G.hintRegister, { who: G.listeners[m.listener], register })];
}

export function stepText(s: RuleStep, verb: string, t: Dict): string {
  const S = t.grammar.steps;
  switch (s.code) {
    case "class":
      return s.cls === "godan" ? fmt(S.godan, { verb, last: s.last ?? "" }) : s.cls === "ichidan" ? fmt(S.ichidan, { verb }) : s.cls === "suru" ? "" : "";
    case "suru":
      return S.suru;
    case "kuru":
      return fmt(S.kuru, { reading: s.reading });
    case "dropRu":
      return S.dropRu;
    case "row":
      return fmt(S.row, { from: s.from, to: s.to, row: t.grammar.rows[s.row] });
    case "onbin":
      return fmt(S.onbin, { from: s.from, to: s.to });
    case "ikuException":
      return S.ikuException;
    case "ending":
      return fmt(S.ending, { ending: s.ending });
  }
}

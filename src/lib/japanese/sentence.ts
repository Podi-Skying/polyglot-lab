import {
  gid,
  nounById,
  POLITE_LISTENERS,
  ROLE_ORDER,
  verbById,
  type JaVerb,
  type MissionDef,
  type NounDef,
  type Role,
} from "@/data/japanese";
import { conjugate, type Polarity, type Politeness, type Tense } from "./verbs";

/**
 * The sentence checker. It judges the whole sentence, not one tile at a time,
 * in the layers the design review asked for:
 *   grammar  – does the sentence hold together? (particle vs. noun vs. verb, time vs. tense)
 *   context  – does it say what the task asks, to this listener?
 *   natural  – correct, but worth a note (が instead of は, topic not first …).
 * Only grammar and context fail a task. Word order between the topic and the
 * verb is free; the verb is always last (the builder keeps it there).
 */

export const PARTICLES = ["は", "が", "を", "に", "へ", "で", "と", "の", ""] as const;
export type Particle = (typeof PARTICLES)[number];

export interface Part {
  noun: string;
  particle: Particle;
}

export interface VerbForm {
  polarity: Polarity;
  tense: Tense;
  politeness: Politeness;
}

export interface Assembly {
  parts: Part[];
  verb: string;
  form: VerbForm;
}

export type IssueLevel = "grammar" | "context" | "natural";
export type IssueCode =
  // grammar
  | "missingParticle"
  | "relTimeNi"
  | "absTimeBare"
  | "noObject"
  | "destNotDe"
  | "destWo"
  | "placeNi"
  | "waOnPlace"
  | "gaObject"
  | "withSelf"
  | "noAfterNoun"
  | "badParticle"
  | "duplicateRole"
  | "timeTense"
  // context
  | "wrongVerb"
  | "missing"
  | "extra"
  | "register"
  | "tense"
  | "polarity"
  // natural
  | "gaFocus"
  | "topicNotFirst"
  | "waContrast"
  | "dayBare";

export interface Issue {
  level: IssueLevel;
  code: IssueCode;
  /** Grammar card this issue is evidence against. */
  point?: string;
  noun?: string;
  particle?: Particle;
  /** The particle the task expected for this noun, when there is one. */
  expected?: Particle;
  role?: Role;
}

export type Verdict = "correct" | "natural" | "context" | "grammar";

export interface CheckResult {
  verdict: Verdict;
  pass: boolean;
  issues: Issue[];
  /** Grammar card id → answered correctly in this sentence. */
  points: Map<string, boolean>;
}

const LEVEL: IssueLevel[] = ["grammar", "context", "natural"];

/** The grammar card that a role in the sentence exercises. */
export function pointForRole(role: Role, noun?: NounDef): string {
  switch (role) {
    case "topic":
      return gid("wa-topic");
    case "object":
      return gid("wo-object");
    case "dest":
      return gid("ni-dest");
    case "place":
      return gid("de-place");
    case "with":
      return gid("to-with");
    case "means":
      return gid("de-means");
    case "time":
      return noun?.kind === "timeRel" ? gid("time-bare") : gid("ni-time");
  }
}

/** The particle a role takes in the canonical answer. */
export function particleForRole(role: Role, noun?: NounDef): Particle {
  switch (role) {
    case "topic":
      return "は";
    case "object":
      return "を";
    case "dest":
      return "に";
    case "place":
    case "means":
      return "で";
    case "with":
      return "と";
    case "time":
      return noun?.kind === "timeRel" ? "" : "に";
  }
}

const OBJECT_KINDS = new Set(["food", "drink", "reading", "letter", "film", "language"]);

/** What role a noun + particle plays next to this verb, or the grammar issue that stops it. */
function readPart(n: NounDef, p: Particle, v: JaVerb): { role?: Role; issue?: Omit<Issue, "level" | "noun" | "particle"> & { level: IssueLevel } } {
  const f = v.frame;
  if (p === "の") return { issue: { level: "grammar", code: "noAfterNoun" } };

  if (n.kind === "self") {
    if (p === "は") return { role: "topic" };
    if (p === "が") return { role: "topic", issue: { level: "natural", code: "gaFocus" } };
    if (p === "と") return { issue: { level: "grammar", code: "withSelf" } };
    return { issue: { level: "grammar", code: p === "" ? "missingParticle" : "badParticle" } };
  }

  if (n.kind === "timeRel") {
    if (p === "") return { role: "time" };
    if (p === "は") return { role: "time", issue: { level: "natural", code: "waContrast" } };
    if (p === "に") return { role: "time", issue: { level: "grammar", code: "relTimeNi" } };
    return { issue: { level: "grammar", code: "badParticle" } };
  }

  if (n.kind === "timeAbs") {
    if (p === "に") return { role: "time" };
    if (p === "は") return { role: "time", issue: { level: "natural", code: "waContrast" } };
    // 日曜日 without に is heard in speech; a clock time without に is not.
    if (p === "") return n.id === "nichiyoubi" ? { role: "time", issue: { level: "natural", code: "dayBare" } } : { role: "time", issue: { level: "grammar", code: "absTimeBare" } };
    return { issue: { level: "grammar", code: "badParticle" } };
  }

  if (n.kind === "place") {
    if (p === "に" || p === "へ") return f.motion ? { role: "dest" } : { issue: { level: "grammar", code: "placeNi" } };
    if (p === "で") return f.motion ? { issue: { level: "grammar", code: "destNotDe" } } : f.place ? { role: "place" } : { issue: { level: "grammar", code: "badParticle" } };
    if (p === "を") return f.motion ? { issue: { level: "grammar", code: "destWo" } } : { issue: { level: "grammar", code: "badParticle" } };
    if (p === "は") return { issue: { level: "grammar", code: "waOnPlace" } };
    return { issue: { level: "grammar", code: p === "" ? "missingParticle" : "badParticle" } };
  }

  if (n.kind === "vehicle") {
    if (p === "で") return f.means?.includes("vehicle") ? { role: "means" } : { issue: { level: "grammar", code: "badParticle" } };
    return { issue: { level: "grammar", code: p === "" ? "missingParticle" : "badParticle" } };
  }

  if (n.kind === "person") {
    if (p === "と") return f.with ? { role: "with" } : { issue: { level: "grammar", code: "badParticle" } };
    if (p === "を") return f.object?.includes("person") ? { role: "object" } : { issue: { level: "grammar", code: "noObject" } };
    if (p === "は" || p === "が") return { role: "topic" };
    return { issue: { level: "grammar", code: p === "" ? "missingParticle" : "badParticle" } };
  }

  if (OBJECT_KINDS.has(n.kind)) {
    const canObject = !!f.object?.includes(n.kind);
    if (p === "を") return canObject ? { role: "object" } : { issue: { level: "grammar", code: "noObject" } };
    if (p === "で" && f.means?.includes(n.kind)) return { role: "means" };
    if (p === "は" && canObject) return { role: "object", issue: { level: "natural", code: "waContrast" } };
    if (p === "が" && canObject) return { issue: { level: "grammar", code: "gaObject" } };
    return { issue: { level: "grammar", code: p === "" ? "missingParticle" : "badParticle" } };
  }
  return { issue: { level: "grammar", code: "badParticle" } };
}

export const expectedPoliteness = (m: MissionDef): Politeness => (POLITE_LISTENERS.includes(m.listener) ? "polite" : "plain");

/** Is 私 allowed here without being asked for? Leaving it out or adding it as the topic are both fine. */
const optionalSelf = (n: NounDef, p: Particle) => n.kind === "self" && (p === "は" || p === "が");

export function checkSentence(a: Assembly, m: MissionDef): CheckResult {
  const issues: Issue[] = [];
  const points = new Map<string, boolean>();
  const v = verbById(a.verb);
  const target = verbById(m.verb)!;
  const missionRoleOf = new Map(Object.entries(m.roles).map(([role, noun]) => [noun as string, role as Role]));
  const add = (i: Issue) => issues.push(i);

  if (!v || v.id !== target.id) add({ level: "context", code: "wrongVerb" });
  const verb = v ?? target;

  const seenRoles = new Map<Role, string>();
  a.parts.forEach((part, index) => {
    const n = nounById(part.noun);
    if (!n) return;
    const intended = missionRoleOf.get(n.id);
    const read = readPart(n, part.particle, verb);
    const role = read.role ?? intended;
    const expected = intended ? particleForRole(intended, n) : undefined;
    if (read.issue) add({ ...read.issue, noun: n.id, particle: part.particle, expected, role, point: intended ? pointForRole(intended, n) : undefined });
    if (intended) {
      const ok = !read.issue || read.issue.level === "natural";
      // A role filled with the right noun but read as another role (友達は for "with") is wrong for that card.
      const sameRole = !read.role || read.role === intended || (intended === "topic" && read.role === "topic");
      points.set(pointForRole(intended, n), (points.get(pointForRole(intended, n)) ?? true) && ok && sameRole);
      if (ok && !sameRole) add({ level: "grammar", code: "badParticle", noun: n.id, particle: part.particle, expected, role: intended, point: pointForRole(intended, n) });
    } else if (!optionalSelf(n, part.particle)) {
      add({ level: "context", code: "extra", noun: n.id, particle: part.particle });
    }
    if (read.role && read.role !== "topic") {
      if (seenRoles.has(read.role) && !read.issue) add({ level: "grammar", code: "duplicateRole", noun: n.id, role: read.role });
      seenRoles.set(read.role, n.id);
    }
    if (read.role === "topic" && index > 0) add({ level: "natural", code: "topicNotFirst", noun: n.id });
  });

  // Every part of the message has to be there (私は may be left out).
  for (const [role, nounId] of Object.entries(m.roles) as [Role, string][]) {
    if (a.parts.some((p) => p.noun === nounId)) continue;
    const n = nounById(nounId);
    if (m.optional?.includes(role) || (n && n.kind === "self")) continue;
    add({ level: "context", code: "missing", noun: nounId, role, point: pointForRole(role, n), expected: particleForRole(role, n) });
    points.set(pointForRole(role, n), false);
  }

  // Time words fix the tense.
  let tenseClash = false;
  for (const part of a.parts) {
    const n = nounById(part.noun);
    if (n?.tense && n.tense !== a.form.tense) {
      tenseClash = true;
      add({ level: "grammar", code: "timeTense", noun: n.id, point: gid("tense") });
    }
  }

  const politeness = expectedPoliteness(m);
  const registerOk = a.form.politeness === politeness;
  if (!registerOk) add({ level: "context", code: "register", point: gid("register") });
  points.set(gid("register"), registerOk);

  const tenseOk = a.form.tense === m.form.tense && !tenseClash;
  if (a.form.tense !== m.form.tense && !tenseClash) add({ level: "context", code: "tense", point: gid("tense") });
  if (m.chapter === "talk" || m.form.tense === "past" || Object.values(m.roles).some((id) => nounById(id)?.tense)) points.set(gid("tense"), tenseOk);

  const polarityOk = a.form.polarity === m.form.polarity;
  if (!polarityOk) add({ level: "context", code: "polarity", point: gid("polarity") });
  if (m.chapter === "talk" || m.form.polarity === "negative") points.set(gid("polarity"), polarityOk);

  issues.sort((x, y) => LEVEL.indexOf(x.level) - LEVEL.indexOf(y.level));
  const verdict: Verdict = issues.some((i) => i.level === "grammar") ? "grammar" : issues.some((i) => i.level === "context") ? "context" : issues.length ? "natural" : "correct";
  return { verdict, pass: verdict === "correct" || verdict === "natural", issues, points };
}

/* --------------------------------- rendering --------------------------------- */

export function verbSurface(a: Pick<Assembly, "verb" | "form">): { surface: string; kana: string } {
  const v = verbById(a.verb);
  if (!v) return { surface: "", kana: "" };
  const c = conjugate(v, a.form);
  return { surface: c.surface, kana: c.kana };
}

/** The finished sentence as written, e.g. 昨日、寿司を食べました。 */
export function renderSentence(a: Assembly, reading = false): string {
  const bits = a.parts.map((p) => {
    const n = nounById(p.noun);
    if (!n) return "";
    const word = reading ? n.kana : n.surface;
    // A bare time word at the start reads better with a pause: 昨日、寿司を…
    const comma = p.particle === "" && n.kind.startsWith("time") ? "、" : "";
    return word + p.particle + comma;
  });
  const vs = verbSurface(a);
  return bits.join("") + (reading ? vs.kana : vs.surface) + "。";
}

/** The model answer: every role in the usual order, 私は included when the task names it. */
export function canonical(m: MissionDef): Assembly {
  const parts: Part[] = [];
  for (const role of ROLE_ORDER) {
    const nounId = m.roles[role];
    if (!nounId) continue;
    parts.push({ noun: nounId, particle: particleForRole(role, nounById(nounId)) });
  }
  return { parts, verb: m.verb, form: { ...m.form } };
}

/* ---------------------------------- variants --------------------------------- */

/** The particle most learners reach for by mistake, per role. */
const WRONG_PARTICLE: Record<Role, (n?: NounDef) => Particle> = {
  topic: () => "を",
  object: () => "に",
  dest: () => "で",
  place: () => "に",
  with: () => "に",
  means: () => "に",
  time: (n) => (n?.kind === "timeRel" ? "に" : ""),
};

/**
 * Wrong versions of the model answer, one mistake each, for "fix the sentence"
 * and "choose the sentence". Each is checked and kept only if it really fails.
 */
export function wrongVariants(m: MissionDef): { assembly: Assembly; issue: IssueCode }[] {
  const base = canonical(m);
  const out: { assembly: Assembly; issue: IssueCode }[] = [];
  const push = (a: Assembly) => {
    const r = checkSentence(a, m);
    if (!r.pass) out.push({ assembly: a, issue: r.issues[0].code });
  };
  base.parts.forEach((p, i) => {
    const role = (Object.entries(m.roles).find(([, id]) => id === p.noun)?.[0] ?? "topic") as Role;
    if (role === "topic") return;
    const wrong = WRONG_PARTICLE[role](nounById(p.noun));
    push({ ...base, parts: base.parts.map((q, j) => (j === i ? { ...q, particle: wrong } : q)) });
  });
  push({ ...base, form: { ...base.form, politeness: base.form.politeness === "polite" ? "plain" : "polite" } });
  push({ ...base, form: { ...base.form, tense: base.form.tense === "past" ? "nonpast" : "past" } });
  push({ ...base, form: { ...base.form, polarity: base.form.polarity === "positive" ? "negative" : "positive" } });
  return out;
}

/** A small deterministic shuffle, so a task looks the same every time it is opened. */
export function seededShuffle<T>(list: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The three options of a "choose" task: the model answer and two different mistakes. */
export function chooseOptions(m: MissionDef): { assembly: Assembly; correct: boolean; issue?: IssueCode }[] {
  const wrong = wrongVariants(m);
  const picked: typeof wrong = [];
  // Prefer mistakes of different kinds: one particle, one verb form.
  const particle = wrong.find((w) => !["register", "tense", "polarity", "timeTense"].includes(w.issue));
  const formDiffers = (a: Assembly) => a.form.politeness !== m.form.politeness || a.form.tense !== m.form.tense || a.form.polarity !== m.form.polarity;
  const form = seededShuffle(wrong.filter((w) => w !== particle && formDiffers(w.assembly)), m.id)[0];
  if (particle) picked.push(particle);
  if (form) picked.push(form);
  for (const w of wrong) if (picked.length < 2 && !picked.includes(w)) picked.push(w);
  return seededShuffle([{ assembly: canonical(m), correct: true }, ...picked.map((w) => ({ ...w, correct: false }))], m.id);
}

/** The starting sentence of a "fix" task: the model answer with one particle mistake (or a form mistake). */
export function fixStart(m: MissionDef): Assembly {
  const wrong = wrongVariants(m);
  return (wrong.find((w) => !["register", "tense", "polarity", "timeTense"].includes(w.issue)) ?? wrong[0]).assembly;
}

import { describe, expect, it } from "vitest";
import { conjugate, forgeCorrect, specFromKey, stemOptions, FORGE_FORMS, type VerbDef } from "@/lib/japanese/verbs";
import { canonical, checkSentence, chooseOptions, fixStart, renderSentence, wrongVariants, type Assembly } from "@/lib/japanese/sentence";
import { MISSIONS, VERBS, gid, missionById, verbById } from "@/data/japanese";

const v = (id: string) => verbById(id)! as VerbDef;
const forms = (id: string) => Object.fromEntries(FORGE_FORMS.map((k) => [k, conjugate(v(id), specFromKey(k)).surface]));

describe("verb conjugation", () => {
  it("conjugates the MVP verbs by rule (full tables)", () => {
    const want: Record<string, string[]> = {
      // ます, ません, ました, ませんでした, ない, た, なかった, て
      taberu: ["食べます", "食べません", "食べました", "食べませんでした", "食べない", "食べた", "食べなかった", "食べて"],
      miru: ["見ます", "見ません", "見ました", "見ませんでした", "見ない", "見た", "見なかった", "見て"],
      nomu: ["飲みます", "飲みません", "飲みました", "飲みませんでした", "飲まない", "飲んだ", "飲まなかった", "飲んで"],
      kaku: ["書きます", "書きません", "書きました", "書きませんでした", "書かない", "書いた", "書かなかった", "書いて"],
      hanasu: ["話します", "話しません", "話しました", "話しませんでした", "話さない", "話した", "話さなかった", "話して"],
      matsu: ["待ちます", "待ちません", "待ちました", "待ちませんでした", "待たない", "待った", "待たなかった", "待って"],
      kau: ["買います", "買いません", "買いました", "買いませんでした", "買わない", "買った", "買わなかった", "買って"],
      iku: ["行きます", "行きません", "行きました", "行きませんでした", "行かない", "行った", "行かなかった", "行って"],
      kaeru: ["帰ります", "帰りません", "帰りました", "帰りませんでした", "帰らない", "帰った", "帰らなかった", "帰って"],
      kuru: ["来ます", "来ません", "来ました", "来ませんでした", "来ない", "来た", "来なかった", "来て"],
      benkyou: ["勉強します", "勉強しません", "勉強しました", "勉強しませんでした", "勉強しない", "勉強した", "勉強しなかった", "勉強して"],
    };
    for (const [id, list] of Object.entries(want)) expect(Object.values(forms(id)), id).toEqual(list);
  });

  it("gives readings, including 来る's changing vowel", () => {
    expect(conjugate(v("kuru"), specFromKey("plain-nonpast-negative")).kana).toBe("こない");
    expect(conjugate(v("kuru"), specFromKey("polite-nonpast-positive")).kana).toBe("きます");
    expect(conjugate(v("kuru"), specFromKey("te")).kana).toBe("きて");
    expect(conjugate(v("nomu"), specFromKey("plain-past-positive")).kana).toBe("のんだ");
    expect(conjugate(v("benkyou"), specFromKey("te")).kana).toBe("べんきょうして");
  });

  it("explains the sound change and the 行く exception", () => {
    const steps = conjugate(v("nomu"), specFromKey("plain-past-positive")).steps.map((s) => s.code);
    expect(steps).toEqual(["class", "onbin", "ending"]);
    expect(conjugate(v("iku"), specFromKey("te")).steps.map((s) => s.code)).toContain("ikuException");
  });

  it("splits forms into stem + ending, and the stem changes per form", () => {
    expect(conjugate(v("nomu"), specFromKey("plain-nonpast-negative"))).toMatchObject({ stem: "飲ま", ending: "ない" });
    expect(conjugate(v("nomu"), specFromKey("polite-nonpast-positive"))).toMatchObject({ stem: "飲み", ending: "ます" });
    expect(conjugate(v("nomu"), specFromKey("plain-past-positive"))).toMatchObject({ stem: "飲ん", ending: "だ" });
  });

  it("offers the wrong-class stems as traps", () => {
    expect(stemOptions(v("kaeru"), specFromKey("plain-nonpast-negative"))).toContain("帰"); // ×帰ない
    expect(stemOptions(v("taberu"), specFromKey("plain-nonpast-negative"))).toContain("食べら"); // ×食べらない
    expect(forgeCorrect(v("kaeru"), specFromKey("plain-nonpast-negative"), "帰ら", "ない")).toBe(true);
    expect(forgeCorrect(v("kaeru"), specFromKey("plain-nonpast-negative"), "帰", "ない")).toBe(false);
    expect(forgeCorrect(v("nomu"), specFromKey("plain-past-positive"), "飲み", "た")).toBe(false);
  });

  it("every verb's correct stem is among its options", () => {
    for (const verb of VERBS) for (const k of FORGE_FORMS) expect(stemOptions(verb, specFromKey(k))).toContain(conjugate(verb, specFromKey(k)).stem);
  });
});

const m = (id: string) => missionById(id)!;
const build = (mission: string, parts: [string, Assembly["parts"][number]["particle"]][], form?: Partial<Assembly["form"]>, verb?: string): Assembly => ({
  parts: parts.map(([noun, particle]) => ({ noun, particle })),
  verb: verb ?? m(mission).verb,
  form: { ...m(mission).form, ...form },
});

describe("sentence checker", () => {
  it("accepts the model answer of every task", () => {
    for (const mission of MISSIONS) expect(checkSentence(canonical(mission), mission).verdict, mission.id).toBe("correct");
  });

  it("accepts 私は left out or added, and free order in the middle", () => {
    expect(checkSentence(build("t1", [["kinou", ""], ["sushi", "を"]]), m("t1")).pass).toBe(true);
    expect(checkSentence(build("t1", [["watashi", "は"], ["sushi", "を"], ["kinou", ""]]), m("t1")).pass).toBe(true);
    // 私は is fine even when the task doesn't name it.
    expect(checkSentence(build("e2", [["watashi", "は"], ["sushi", "を"]]), m("e2")).verdict).toBe("correct");
  });

  it("accepts へ as well as に for a destination", () => {
    expect(checkSentence(build("p1", [["gakkou", "へ"]]), m("p1")).verdict).toBe("correct");
  });

  it("flags 学校で行きます with its reason", () => {
    const r = checkSentence(build("p1", [["gakkou", "で"]]), m("p1"));
    expect(r.verdict).toBe("grammar");
    expect(r.issues[0]).toMatchObject({ code: "destNotDe", expected: "に" });
    expect(r.points.get(gid("ni-dest"))).toBe(false);
    expect(r.points.get(gid("register"))).toBe(true);
  });

  it("relative time takes no に; a clock time needs it", () => {
    expect(checkSentence(build("t1", [["kinou", "に"], ["sushi", "を"]]), m("t1")).issues[0].code).toBe("relTimeNi");
    expect(checkSentence(build("p4", [["shichiji", ""]]), m("p4")).issues[0].code).toBe("absTimeBare");
    expect(checkSentence(build("t5", [["nichiyoubi", ""], ["basu", "で"]]), m("t5")).verdict).toBe("natural");
  });

  it("time and tense must agree", () => {
    const r = checkSentence(build("t1", [["kinou", ""], ["sushi", "を"]], { tense: "nonpast" }), m("t1"));
    expect(r.verdict).toBe("grammar");
    expect(r.issues.map((i) => i.code)).toContain("timeTense");
  });

  it("separates context mistakes: politeness, missing and extra words", () => {
    expect(checkSentence(build("t1", [["kinou", ""], ["sushi", "を"]], { politeness: "plain" }), m("t1")).issues[0].code).toBe("register");
    expect(checkSentence(build("t1", [["sushi", "を"]]), m("t1")).issues.map((i) => i.code)).toContain("missing");
    const extra = checkSentence(build("e2", [["sushi", "を"], ["pan", "を"]]), m("e2"));
    expect(extra.pass).toBe(false);
  });

  it("notes が instead of は without failing", () => {
    const r = checkSentence(build("e1", [["watashi", "が"], ["koohii", "を"]]), m("e1"));
    expect(r.verdict).toBe("natural");
    expect(r.pass).toBe(true);
  });

  it("checks the object against the verb", () => {
    expect(checkSentence(build("e2", [["koohii", "を"]]), m("e2")).verdict).not.toBe("correct");
    expect(checkSentence(build("p2", [["toshokan", "に"], ["hon", "を"]]), m("p2")).issues[0].code).toBe("placeNi");
  });

  it("renders the sentence, with a pause after a bare time word", () => {
    expect(renderSentence(canonical(m("t1")))).toBe("私は昨日、寿司を食べました。");
    expect(renderSentence(canonical(m("p1")), true)).toBe("がっこうにいきます。");
  });

  it("makes fix and choose tasks whose wrong options really fail", () => {
    for (const mission of MISSIONS) {
      expect(wrongVariants(mission).length, mission.id).toBeGreaterThanOrEqual(2);
      expect(checkSentence(fixStart(mission), mission).pass, mission.id).toBe(false);
      const opts = chooseOptions(mission);
      expect(opts).toHaveLength(3);
      expect(opts.filter((o) => o.correct)).toHaveLength(1);
      for (const o of opts) expect(checkSentence(o.assembly, mission).pass).toBe(o.correct);
    }
  });
});

import type { CardAttempt } from "@/types";
import { chapterRound, chapterStates, dueGrammar, forgeRound, missionPoints, reviewRound, workshopNext, grammarMastery } from "@/lib/japanese/progress";
import { countEvidence } from "@/lib/evidence/tasks";
import { cardAttemptExp } from "@/lib/game/progress";

let n = 0;
const att = (cardId: string, date: string, isCorrect: boolean, questionId: string, answer = isCorrect ? "pass|x" : "fail|x", hintUsed = false): CardAttempt => ({
  id: `a${n++}`,
  cardId,
  languageId: "lang-ja",
  date,
  activityType: "grammar_workshop",
  skill: "application",
  isCorrect,
  hintUsed,
  answerRevealed: false,
  questionId,
  answer,
  attemptedAt: `${date}T10:00:${String(n % 60).padStart(2, "0")}.000Z`,
});
const pass = (missionId: string, date: string) => missionPoints(missionById(missionId)!).map((p) => att(p, date, true, `jm:${missionId}`));

describe("workshop progress", () => {
  it("opens chapter 1 first and the rest in order", () => {
    const s = chapterStates([]);
    expect(s.map((c) => c.unlocked)).toEqual([true, false, false, false]);
    expect(workshopNext([], "2026-12-03")).toMatchObject({ kind: "chapter", chapter: { id: "engine" } });
  });

  it("a passed chapter opens the next one; 私は left out doesn't block it", () => {
    const list = ["e1", "e2", "e3", "e4"].flatMap((id) => pass(id, "2026-12-03"));
    const s = chapterStates(list);
    expect(s[0].cleared).toBe(true);
    expect(s[1].unlocked).toBe(true);
    expect(s[2].unlocked).toBe(false);
  });

  it("grammar cards climb the same Leitner ladder and come due", () => {
    const list = pass("e1", "2026-12-01");
    const m = grammarMastery(list).get(gid("wo-object"))!;
    expect(m.level).toBe(1);
    expect(m.nextDue).toBe("2026-12-02");
    expect(dueGrammar(list, "2026-12-03")).toContain(gid("wo-object"));
    const round = reviewRound(list, "2026-12-03");
    expect(round[0]).toMatchObject({ type: "mission", mission: { id: "e1" } });
    expect(workshopNext(list, "2026-12-03").kind).toBe("review");
  });

  it("a fix after a miss doesn't count as a clean answer", () => {
    const list = [att(gid("ni-dest"), "2026-12-01", false, "jm:p1"), att(gid("ni-dest"), "2026-12-01", true, "jm:p1", "pass|x", true)];
    const m = grammarMastery(list).get(gid("ni-dest"))!;
    expect(m.level).toBe(1);
    expect(m.successfulRecallCount + m.applicationContexts).toBe(0);
  });

  it("forge rounds start with the polite forms and open the plain ones later", () => {
    const first = forgeRound([], "2026-12-03");
    expect(first).toHaveLength(6);
    expect(new Set(first.map((i) => (i.type === "forge" ? i.form : "")))).toEqual(new Set(["polite-nonpast-positive", "polite-nonpast-negative", "polite-past-positive", "polite-past-negative"]));
    const polite = ["polite-nonpast-positive", "polite-nonpast-negative", "polite-past-positive", "polite-past-negative"].map((f) => att(gid(`f-${f}`), "2026-12-03", true, `jf:nomu:${f}`, "飲みます"));
    const later = forgeRound(polite, "2026-12-03");
    expect(later.some((i) => i.type === "forge" && i.form === "plain-nonpast-negative")).toBe(true);
  });

  it("chapter rounds put tasks not cleared yet first", () => {
    const list = pass("e1", "2026-12-03");
    expect(chapterRound("engine", list, "2026-12-03").map((i) => (i.type === "mission" ? i.mission.id : ""))[0]).not.toBe("e1");
  });

  it("grammar answers count as Japanese chunk practice and earn EXP like card answers", () => {
    const list = pass("e2", "2026-12-03");
    const c = countEvidence([], [], "2026-12-03", list).get("lang-ja:chunks");
    expect(c?.attempts).toBe(list.length);
    const exp = cardAttemptExp(list);
    expect([...exp.values()].every((x) => x > 0)).toBe(true);
  });
});

import { existsSync } from "node:fs";
import { toRomaji, particleRomaji } from "@/lib/japanese/romaji";
import { audioKey } from "@/lib/japanese/audio";
import { JA_AUDIO_LINES } from "@/data/japaneseAudio";

describe("readings and audio", () => {
  it("writes Hepburn romaji", () => {
    expect(toRomaji("わたし")).toBe("watashi");
    expect(toRomaji("コーヒー")).toBe("koohii");
    expect(toRomaji("がっこう")).toBe("gakkou");
    expect(toRomaji("べんきょうして")).toBe("benkyoushite");
    expect(toRomaji("しちじ")).toBe("shichiji");
    expect(toRomaji("のんだ")).toBe("nonda");
    expect(toRomaji("でんしゃ")).toBe("densha");
    expect(particleRomaji("は")).toBe("wa");
    expect(particleRomaji("を")).toBe("o");
  });

  it("every line the workshop reads aloud has a recorded clip", () => {
    const lines = [...MISSIONS.map((mm) => renderSentence(canonical(mm))), ...VERBS.flatMap((vv) => FORGE_FORMS.map((f) => conjugate(vv, specFromKey(f)).surface))];
    for (const line of lines) {
      expect(JA_AUDIO_LINES.has(line), line).toBe(true);
      expect(existsSync(`public/audio/ja/${audioKey(line)}.mp3`), line).toBe(true);
    }
  });
});

import { rubySegments, romajiPerMora } from "@/lib/japanese/romaji";

describe("readings on their own characters", () => {
  it("puts furigana over the kanji only", () => {
    expect(rubySegments("飲みます", "のみます")).toEqual([{ text: "飲", kana: "の" }, { text: "みます" }]);
    expect(rubySegments("勉強する", "べんきょうする")).toEqual([{ text: "勉強", kana: "べんきょう" }, { text: "する" }]);
    expect(rubySegments("来ない", "こない")).toEqual([{ text: "来", kana: "こ" }, { text: "ない" }]);
    expect(rubySegments("学校", "がっこう")).toEqual([{ text: "学校", kana: "がっこう" }]);
    expect(rubySegments("コーヒー", "コーヒー")).toEqual([{ text: "コーヒー" }]);
  });
  it("gives romaji per kana", () => {
    expect(romajiPerMora("みます")).toEqual(["mi", "ma", "su"]);
    expect(romajiPerMora("コーヒー")).toEqual(["ko", "o", "hi", "i"]);
    expect(romajiPerMora("った")).toEqual(["t", "ta"]);
  });
});

describe("quiz text has no Chinese go-between", () => {
  // Characters that appear in Chinese explanations but never in this workshop's Japanese.
  const chinese = /[的是這們個裡麼說還沒對學讀寫]/;
  const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
  it("English quiz strings, glosses, rules and prompts", async () => {
    const { grammarEn } = await import("@/i18n/grammar.en");
    const { NOUNS, VERBS, GRAMMAR_POINTS, MISSIONS, CHAPTERS } = await import("@/data/japanese");
    const all = [
      ...strings(grammarEn),
      ...NOUNS.map((n) => n.meaningEn),
      ...VERBS.map((v) => v.meaningEn),
      ...GRAMMAR_POINTS.flatMap((p) => [p.titleEn, p.ruleEn, p.exampleMeaningEn]),
      ...MISSIONS.map((m) => m.sayEn),
      ...CHAPTERS.flatMap((c) => [c.nameEn, c.loreEn]),
    ];
    expect(all.filter((s) => !s || chinese.test(s))).toEqual([]);
  });
});

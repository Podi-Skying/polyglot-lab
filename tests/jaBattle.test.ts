import { describe, expect, it } from "vitest";
import { assemble, battleMissions, BATTLE_ROUND, damageFor, guardianHp, HIT, isNewOrder } from "@/lib/japanese/battle";
import { checkSentence } from "@/lib/japanese/sentence";
import { missionById } from "@/data/japanese";

describe("particle card battle", () => {
  it("the topic slot wears は; the middle zone is free in order", () => {
    const m = missionById("t3")!; // 昨日、図書館で本を読みませんでした
    const form = { ...m.form } as never;
    const a = assemble({ topic: null, middle: [{ noun: "kinou", particle: "" }, { noun: "toshokan", particle: "で" }, { noun: "hon", particle: "を" }] }, m.verb, form);
    const b = assemble({ topic: null, middle: [{ noun: "hon", particle: "を" }, { noun: "kinou", particle: "" }, { noun: "toshokan", particle: "で" }] }, m.verb, form);
    expect(checkSentence(a, m).pass).toBe(true);
    expect(checkSentence(b, m).pass).toBe(true);
    expect(isNewOrder(a.parts, b.parts)).toBe(true);
    expect(isNewOrder(a.parts, a.parts)).toBe(false);
    const withTopic = assemble({ topic: "watashi", middle: [{ noun: "koohii", particle: "を" }] }, "nomu", { politeness: "polite", tense: "nonpast", polarity: "positive" });
    expect(withTopic.parts[0]).toEqual({ noun: "watashi", particle: "は" });
    expect(checkSentence(withTopic, missionById("e1")!).pass).toBe(true);
  });

  it("a wrong badge fizzles and names the card", () => {
    const m = missionById("p2")!;
    const r = checkSentence(assemble({ topic: null, middle: [{ noun: "toshokan", particle: "に" }, { noun: "hon", particle: "を" }] }, m.verb, { ...m.form } as never), m);
    expect(r.pass).toBe(false);
    expect(r.issues.find((i) => i.level === "grammar")?.noun).toBe("toshokan");
  });

  it("scores and picks a round", () => {
    expect(damageFor(true, 1)).toBe(HIT);
    expect(damageFor(true, 2)).toBeLessThan(HIT);
    expect(damageFor(false, 1)).toBe(0);
    expect(guardianHp(BATTLE_ROUND)).toBe(HIT * (BATTLE_ROUND - 1));
    const ms = battleMissions(["engine", "particles"], () => 0.3);
    expect(ms).toHaveLength(BATTLE_ROUND);
    expect(new Set(ms.map((m) => m.id)).size).toBe(BATTLE_ROUND);
    expect(ms.filter((m) => m.chapter === "particles").length).toBeGreaterThanOrEqual(3);
    expect(battleMissions(["engine"], () => 0.3)).toHaveLength(4);
  });
});

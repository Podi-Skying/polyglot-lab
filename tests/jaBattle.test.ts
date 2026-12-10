import { describe, expect, it } from "vitest";
import { assemble, battleMissions, BATTLE_ROUND, damageFor, dealHand, guardianHp, HIT, isNewOrder } from "@/lib/japanese/battle";
import { canonical, checkSentence, verbSurface } from "@/lib/japanese/sentence";
import { MISSIONS, missionById } from "@/data/japanese";

describe("particle card battle", () => {
  it("one strip; the free order still passes", () => {
    const m = missionById("t3")!; // 昨日、図書館で本を読みませんでした
    const a = assemble({ parts: [{ noun: "kinou", particle: "" }, { noun: "toshokan", particle: "で" }, { noun: "hon", particle: "を" }], verb: { ...m.form } as never }, m.verb)!;
    const b = assemble({ parts: [{ noun: "hon", particle: "を" }, { noun: "kinou", particle: "" }, { noun: "toshokan", particle: "で" }], verb: { ...m.form } as never }, m.verb)!;
    expect(checkSentence(a, m).pass).toBe(true);
    expect(checkSentence(b, m).pass).toBe(true);
    expect(isNewOrder(a.parts, b.parts)).toBe(true);
    expect(isNewOrder(a.parts, a.parts)).toBe(false);
    expect(assemble({ parts: [], verb: null }, m.verb)).toBeNull();
  });

  it("a wrong particle fizzles and names the card", () => {
    const m = missionById("p2")!;
    const r = checkSentence(assemble({ parts: [{ noun: "toshokan", particle: "に" }, { noun: "hon", particle: "を" }], verb: { ...m.form } as never }, m.verb)!, m);
    expect(r.pass).toBe(false);
    expect(r.issues.find((i) => i.level === "grammar")?.noun).toBe("toshokan");
  });

  it("deals the answer plus cards to reject, for every mission", () => {
    for (const m of MISSIONS) {
      const h = dealHand(m);
      const model = canonical(m);
      for (const p of model.parts) {
        expect(h.nouns).toContain(p.noun);
        if (p.particle) expect(h.particles).toContain(p.particle);
      }
      expect(h.nouns.length).toBeGreaterThan(new Set(model.parts.map((p) => p.noun)).size - 1);
      expect(h.particles.length).toBe(new Set(model.parts.map((p) => p.particle).filter(Boolean)).size + 1);
      expect(h.verbs.filter((f) => JSON.stringify(f) === JSON.stringify({ ...model.form }))).toHaveLength(1);
      expect(h.verbs.length).toBeGreaterThanOrEqual(2);
      // Every verb card reads differently.
      expect(new Set(h.verbs.map((f) => verbSurface({ verb: m.verb, form: f }).surface)).size).toBe(h.verbs.length);
      // The model answer, built from the hand, passes.
      expect(checkSentence(model, m).pass).toBe(true);
    }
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

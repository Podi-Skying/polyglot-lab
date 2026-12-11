import { describe, expect, it } from "vitest";
import { boonEarned, isBoon, intentOf, advanceFoe, assemble, buildDeck, cardsFor, dealFor, discardPlayed, HAND_SIZE, without, BATTLE_FOES, BATTLE_LIMIT, battleMissions, damageFor, dealHand, firstFoe, HIT, isNewOrder, strike, waveCleared } from "@/lib/japanese/battle";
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
    const ms = battleMissions(["engine", "particles"], () => 0.3);
    expect(ms).toHaveLength(BATTLE_LIMIT);
    expect(new Set(ms.map((m) => m.id)).size).toBe(BATTLE_LIMIT);
    expect(ms.filter((m) => m.chapter === "particles").length).toBeGreaterThanOrEqual(Math.ceil(BATTLE_LIMIT / 2));
    // Only the first chapter open: its missions repeat, never twice in a row.
    const small = battleMissions(["engine"], () => 0.3);
    expect(small).toHaveLength(BATTLE_LIMIT);
    expect(small.every((m, i) => i === 0 || m.id !== small[i - 1].id)).toBe(true);
    expect(battleMissions([], () => 0.3)).toHaveLength(0);
  });

  it("each foe falls before the next steps out; the book comes last", () => {
    expect(BATTLE_FOES.at(-1)!.boss).toBe(true);
    expect(BATTLE_FOES.filter((f) => f.boss)).toHaveLength(1);
    // Five clean hits clear the wave, well inside the sentence limit.
    expect(BATTLE_FOES.reduce((n, f) => n + Math.ceil(f.max / HIT), 0)).toBeLessThan(BATTLE_LIMIT);
    let s = firstFoe();
    // A hit on the second try only wounds: the same creature stays.
    s = advanceFoe(strike(s, damageFor(true, 2)));
    expect(s).toEqual({ at: 0, hp: BATTLE_FOES[0].max - damageFor(true, 2) });
    // A miss leaves it standing too.
    expect(advanceFoe(strike(s, 0))).toEqual(s);
    s = strike(s, HIT);
    expect(s.hp).toBe(0);
    // Damage past 0 does nothing more.
    expect(strike(s, HIT).hp).toBe(0);
    s = advanceFoe(s);
    expect(s).toEqual({ at: 1, hp: BATTLE_FOES[1].max });
    for (let i = 1; i < BATTLE_FOES.length; i++) {
      while (s.hp > 0) s = strike(s, HIT);
      expect(waveCleared(s)).toBe(false);
      s = advanceFoe(s);
    }
    expect(waveCleared(s)).toBe(true);
  });

  it("the deck: every sentence can be built from the hand, the hand carries over, played cards are discarded", () => {
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const open of [["engine"], ["engine", "particles"], ["engine", "particles", "talk"]] as const) {
      const missions = battleMissions([...open], random);
      let piles = buildDeck(missions, [...open], random);
      const total = piles.draw.length;
      for (const m of missions) {
        piles = dealFor(piles, m, random);
        // Solvable: every card the model answer needs is in hand.
        expect(without(cardsFor(m), piles.hand)).toEqual([]);
        expect(piles.hand.length).toBeGreaterThanOrEqual(Math.min(HAND_SIZE, cardsFor(m).length));
        expect(piles.hand.length).toBeLessThanOrEqual(Math.max(HAND_SIZE, cardsFor(m).length));
        // No card is lost or copied (a swapped-in word may join from outside the deck).
        expect(piles.draw.length + piles.hand.length + piles.discard.length).toBeGreaterThanOrEqual(total);
        const before = piles.hand;
        piles = discardPlayed(piles, canonical(m).parts);
        expect(piles.hand).toEqual(without(before, cardsFor(m)));
      }
    }
  });

  it("every foe shows an intent that matches its sentence", () => {
    for (const m of MISSIONS) {
      const i = intentOf(m);
      const model = canonical(m);
      const ps = model.parts.map((p) => p.particle);
      if (i === "with") expect(ps).toContain("と");
      if (i === "toward") expect(ps.some((p) => p === "に" || p === "へ")).toBe(true);
      if (i === "place") expect(ps).toContain("で");
      if (i === "past") expect(model.form.tense).toBe("past");
      if (i === "object") expect(ps).toContain("を");
    }
  });

  it("the boon pick needs half the sentences right the first time", () => {
    expect(boonEarned(0, 0)).toBe(false);
    expect(boonEarned(2, 5)).toBe(false);
    expect(boonEarned(3, 5)).toBe(true);
    expect(boonEarned(3, 6)).toBe(true);
    expect(isBoon("brush")).toBe(true);
    expect(isBoon("gold")).toBe(false);
  });
});

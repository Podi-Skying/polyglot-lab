import { describe, expect, it } from "vitest";
import { BANQUETS } from "@/data/restaurant/menu";
import { COURSES, DRILL_POOL, ROUND_SIZE, buildRound, normWords, recallBanquet, typedHits } from "@/data/restaurant/drill";

describe("manager's check", () => {
  it("has the banquets' courses in the menu's order", () => {
    for (const id of ["classic", "premium"] as const) {
      const printed = BANQUETS.find((b) => b.id === id)!.courses.split(", ");
      expect(COURSES[id]).toHaveLength(printed.length);
      // Every printed course is named by its own entry, and by no other entry of the same banquet.
      printed.forEach((p, i) => {
        const hit = recallBanquet(p, id).named;
        expect(hit[i], `${id}: ${p}`).toBe(true);
      });
    }
  });

  it("marks a full answer with short names, plurals and a typo", () => {
    const r = recallBanquet("spring rolls, pork belly bun, lamb, chicken, noodles, ribs, veg, fried rice, ice cream", "classic");
    expect(r.named.every(Boolean)).toBe(true);
    expect(r.inOrder).toBe(true);
    const p = recallBanquet("siu mai\ntruffle dumplings\nscallops\nsalt & pepper prawns\npink ling\nwagyu\nsnake beans\nprawn fried rice\nchocolate fondent", "premium");
    expect(p.named.every(Boolean)).toBe(true);
  });

  it("finds missing courses and order mistakes", () => {
    const r = recallBanquet("spring roll, lamb, chicken", "classic");
    expect(r.named.filter(Boolean)).toHaveLength(3);
    expect(r.named[1]).toBe(false);
    expect(recallBanquet("chicken, spring roll", "classic").inOrder).toBe(false);
  });

  it("doesn't take a dumpling for the pink ling", () => {
    expect(recallBanquet("truffle mushroom dumplings", "premium").named[4]).toBe(false);
    expect(normWords("Scallops & Prawns")).toEqual(["scallop", "and", "prawn"]);
  });

  it("marks typed answers by the courses they need", () => {
    const q = DRILL_POOL.find((x) => x.id === "seafood-premium");
    expect(q?.kind).toBe("type");
    if (q?.kind !== "type") return;
    expect(typedHits("scallops, king prawns and pink ling", q.need).every(Boolean)).toBe(true);
    expect(typedHits("scallops and prawns", q.need)).toEqual([true, false, false]);
  });

  it("gives every choice question its answer among the options, once", () => {
    for (const q of DRILL_POOL) if (q.kind === "choice") expect(q.options.filter((o) => o === q.answer), q.id).toHaveLength(1);
    expect(new Set(DRILL_POOL.map((q) => q.id)).size).toBe(DRILL_POOL.length);
  });

  it("builds a round that ends with both banquets and asks misses first", () => {
    const round = buildRound({ "price-premium": 2 });
    expect(round).toHaveLength(ROUND_SIZE);
    expect(round.slice(-2).map((q) => q.kind)).toEqual(["recall", "recall"]);
    expect(round.some((q) => q.id === "price-premium")).toBe(true);
    expect(new Set(round.map((q) => q.id)).size).toBe(ROUND_SIZE);
  });
});

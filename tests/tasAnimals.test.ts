import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TAS_ANIMALS } from "@/data/tasAnimals";
import { ANIMALS_WITH_ART } from "@/data/tasAnimalArt";
import { TAS_ANIMAL_TRAITS } from "@/data/tasAnimalTraits";

describe("Tasmanian animals", () => {
  it("has the 20 animals with unique ids", () => {
    expect(TAS_ANIMALS).toHaveLength(20);
    expect(new Set(TAS_ANIMALS.map((a) => a.id)).size).toBe(20);
  });

  it("every animal marked ready has its three paintings", () => {
    for (const id of ANIMALS_WITH_ART) {
      expect(TAS_ANIMALS.some((a) => a.id === id), id).toBe(true);
      for (const v of ["front", "side", "back"]) expect(existsSync(`public/art/animals/${id}-${v}.webp`), `${id}-${v}`).toBe(true);
    }
  });

  it("every animal has at least three features, in English and Chinese", () => {
    for (const a of TAS_ANIMALS) {
      const t = TAS_ANIMAL_TRAITS[a.id];
      expect(t?.length ?? 0, a.id).toBeGreaterThanOrEqual(3);
      for (const [en, zh] of t) {
        expect(en.trim().length, a.id).toBeGreaterThan(10);
        expect(/[\u4e00-\u9fff]/.test(zh), a.id).toBe(true);
      }
    }
  });
});

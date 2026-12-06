import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TAS_ANIMALS } from "@/data/tasAnimals";
import { ANIMALS_WITH_ART } from "@/data/tasAnimalArt";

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
});

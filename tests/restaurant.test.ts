import { describe, expect, it } from "vitest";
import { MENU, dishById } from "@/data/restaurant/menu";
import { TABLES } from "@/data/restaurant/tables";

describe("restaurant tables", () => {
  it("menu ids are unique", () => {
    const ids = MENU.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("table ids are unique and every table has steps", () => {
    expect(new Set(TABLES.map((t) => t.id)).size).toBe(TABLES.length);
    for (const t of TABLES) expect(t.steps.length).toBeGreaterThan(0);
  });

  it("each choose step has exactly one best answer and one wrong answer", () => {
    for (const t of TABLES)
      for (const s of t.steps)
        if (s.kind === "choose") {
          expect(s.options.filter((o) => o.grade === "best"), `${t.id}: ${s.guest}`).toHaveLength(1);
          expect(s.options.some((o) => o.grade === "wrong"), `${t.id}: ${s.guest}`).toBe(true);
        }
  });

  it("menu steps name real dishes, with at least one that fits and one that doesn't", () => {
    for (const t of TABLES)
      for (const s of t.steps)
        if (s.kind === "menu") {
          const dishes = s.candidates.map((id) => {
            const d = dishById(id);
            expect(d, `${t.id}: ${id}`).toBeDefined();
            return d!;
          });
          const fit = dishes.filter(s.fits).length;
          expect(fit, t.id).toBeGreaterThan(0);
          expect(fit, t.id).toBeLessThan(dishes.length);
        }
  });

  it("type steps accept their own model answer", () => {
    for (const t of TABLES)
      for (const s of t.steps)
        if (s.kind === "type") for (const re of s.accept.slice(0, 1)) expect(re.test(s.answer), `${t.id}: ${re}`).toBe(true);
  });

  it("menu steps pick what the explanation says", () => {
    const fits = Object.fromEntries(
      TABLES.flatMap((t) => t.steps.filter((s) => s.kind === "menu").map((s) => [t.id, s.candidates.filter((id) => s.fits(dishById(id)!))])),
    );
    expect(fits).toMatchInlineSnapshot(`
      {
        "coeliac": [
          "ling-jade",
          "scallop-steamed",
          "seasonal-veg",
          "prawn-garlic",
        ],
        "peanut-allergy": [
          "sweet-sour-chicken",
          "veg-fried-rice",
          "gai-larn",
        ],
        "seafood-allergy": [
          "cumin-lamb",
          "beef-black-pepper",
          "chicken-soup",
          "seasonal-veg",
        ],
        "spice": [
          "cashew-chicken",
          "beef-black-pepper",
          "short-rib",
          "kou-yuk",
        ],
        "vegetarian": [
          "trio-mushrooms",
          "three-delicacies",
          "seasonal-veg",
          "crispy-eggplant",
        ],
      }
    `);
  });
});

describe("restaurant read-aloud clips", () => {
  it("every line has a pre-recorded clip", async () => {
    const { existsSync } = await import("node:fs");
    const { allRestaurantLines } = await import("@/data/restaurant/audio");
    const { EN_AUDIO_LINES } = await import("@/data/englishAudio");
    const { audioKey } = await import("@/lib/japanese/audio");
    for (const l of allRestaurantLines()) {
      expect(EN_AUDIO_LINES.has(l.text), l.text).toBe(true);
      expect(existsSync(`public/audio/en/${audioKey(l.text)}.mp3`), l.text).toBe(true);
    }
  });
});

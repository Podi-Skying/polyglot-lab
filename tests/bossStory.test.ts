import { describe, expect, it } from "vitest";
import { BOSSES } from "@/data/realms";
import { bossStory } from "@/data/bossStory";

describe("boss stories", () => {
  it("every built boss has an opening line, one line per phase, a memory and a parting line, in both languages", () => {
    for (const boss of BOSSES) {
      for (const locale of ["zh-Hant", "en"]) {
        const s = bossStory(boss.id, locale);
        expect(s, `${boss.id} ${locale}`).toBeDefined();
        expect(s!.phases).toHaveLength(boss.phases.length);
        for (const text of [s!.intro, ...s!.phases, s!.victoryTitle, s!.victory, s!.defeat]) expect(text.trim().length).toBeGreaterThan(0);
      }
    }
  });
});

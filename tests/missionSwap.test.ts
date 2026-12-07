import { describe, expect, it } from "vitest";
import { MISSIONS, NOUNS } from "@/data/japanese";
import { canonical, checkSentence } from "@/lib/japanese/sentence";
import { MISSION_EN, swapMission } from "@/lib/japanese/missionSwap";

const all = new Set(NOUNS.map((n) => n.id));

describe("missions with the learner's nouns", () => {
  // t3's line leaves the books unsaid ("I didn't read at the library"), so its object is never swapped.
  it("names every swappable noun the way its task line does", () => {
    for (const m of MISSIONS)
      for (const id of Object.values(m.roles)) if (id !== "watashi" && id !== "ie" && `${m.id}:${id}` !== "t3:hon") expect(m.sayEn.toLowerCase(), `${m.id}: ${id}`).toContain(MISSION_EN[id].toLowerCase());
  });

  it("keeps every mission sound whatever is swapped in", () => {
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let swapped = 0;
    for (const m of MISSIONS)
      for (let k = 0; k < 20; k++) {
        const s = swapMission(m, all, random);
        expect(checkSentence(canonical(s), s).pass, `${m.id}: ${JSON.stringify(s.roles)}`).toBe(true);
        expect(s.distractors.some((d) => Object.values(s.roles).includes(d)), m.id).toBe(false);
        if (s.uses) {
          swapped++;
          for (const id of s.uses) expect(s.sayEn.toLowerCase(), `${m.id}: ${s.sayEn}`).toContain(MISSION_EN[id].toLowerCase());
        }
      }
    expect(swapped).toBeGreaterThan(100);
  });

  it("changes nothing without learned words", () => {
    for (const m of MISSIONS) expect(swapMission(m, new Set())).toBe(m);
  });

  it("swaps a place and rewrites the English", () => {
    const m = MISSIONS.find((x) => x.id === "p1")!;
    const s = swapMission(m, new Set(["toshokan"]));
    expect(s.roles.dest).toBe("toshokan");
    expect(s.sayEn).toBe('Tell your teacher: "I go to the library."');
    expect(s.distractors).not.toContain("toshokan");
  });
});

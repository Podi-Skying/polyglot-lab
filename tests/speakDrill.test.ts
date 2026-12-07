import { describe, expect, it } from "vitest";
import { heardWords } from "@/components/learning/SpeakDrill";

describe("speak drill", () => {
  it("marks the model words the recogniser didn't catch", () => {
    const r = heardWords("Could I see the menu, please?", "could I see the many please");
    expect(r.filter((w) => !w.heard).map((w) => w.word)).toEqual(["menu,"]);
    expect(heardWords("the the", "the").map((w) => w.heard)).toEqual([true, false]);
    expect(heardWords("Don't worry.", "don’t worry").every((w) => w.heard)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { MENU } from "@/data/restaurant/menu";

describe("restaurant menu", () => {
  it("menu ids are unique", () => {
    const ids = MENU.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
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

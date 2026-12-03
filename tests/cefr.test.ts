import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cefrLevel, normalisePos, type CefrTable } from "@/lib/cefr";

const table = JSON.parse(readFileSync("public/data/cefr-en.json", "utf8")) as CefrTable;

describe("CEFR levels", () => {
  it("covers A1 to C2 from both open lists", () => {
    const levels = new Set(Object.values(table).map((v) => (typeof v === "string" ? v : v["*"])));
    expect([...levels].sort()).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
    expect(Object.keys(table).length).toBeGreaterThan(8000);
  });

  it("finds listed words, case-insensitively", () => {
    expect(cefrLevel(table, "Ability")?.level).toBe("A2");
    expect(cefrLevel(table, "anxious")).toMatchObject({ via: "list" });
  });

  it("matches regular inflections to the listed word", () => {
    const base = cefrLevel(table, "abandon")!;
    expect(cefrLevel(table, "abandons")).toMatchObject({ level: base.level, via: "form", base: "abandon" });
  });

  it("does not guess a level for an unlisted word", () => {
    expect(cefrLevel(table, "zzzyxword")).toBeNull();
    expect(cefrLevel(table, "")).toBeNull();
  });

  it("reads common part-of-speech labels", () => {
    expect(normalisePos("adj.")).toBe("adjective");
    expect(normalisePos("n")).toBe("noun");
    expect(normalisePos("Verb")).toBe("verb");
    expect(normalisePos("phr")).toBeUndefined();
  });
});

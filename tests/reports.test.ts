import { describe, expect, it } from "vitest";
import { reportsText, type Report } from "@/lib/reports";

describe("reports", () => {
  it("lists the open reports as text to paste", () => {
    const r = (x: Partial<Report>): Report => ({ id: "x", createdAt: "2026-12-07", page: "/train/", text: "Hello there.", reason: "unnatural", ...x });
    const out = reportsText([r({ note: "too formal" }), r({ resolved: true, text: "done" }), r({ reason: "audio", context: "Card: calm" })]);
    expect(out).toBe('1. [Sounds unnatural] /train/\n   "Hello there."\n   Note: too formal\n\n2. [Audio is wrong] /train/\n   "Hello there."\n   Card: calm');
  });
});

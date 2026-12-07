import { describe, expect, it } from "vitest";
import { reportsText, type Report } from "@/lib/reports";

describe("reports", () => {
  it("lists the open reports as text to paste", () => {
    const r = (x: Partial<Report>): Report => ({ id: "x", createdAt: "2026-12-07", page: "/train/", text: "Hello there.", reason: "unnatural", ...x });
    const out = reportsText([r({ note: "too formal" }), r({ resolved: true, text: "done" }), r({ reason: "audio", context: "Card: calm" })]);
    expect(out).toBe('1. [Sounds unnatural] /train/\n   "Hello there."\n   Note: too formal\n\n2. [Audio is wrong] /train/\n   "Hello there."\n   Card: calm');
  });
});

import { SYNCED_LOCAL_KEYS } from "@/lib/storage/localProgress";
import { backupSchema } from "@/lib/validation/backup";

describe("local progress in backups", () => {
  it("carries the Core 30, mailbox and restaurant keys", () => {
    for (const k of ["polyglot.core30.v1", "polyglot.mailbox.v1", "polyglot.restaurant.v1"]) expect(SYNCED_LOCAL_KEYS).toContain(k);
  });
  it("accepts backups with and without local values", () => {
    const base = { app: "polyglot-lab", schemaVersion: 1, exportedAt: "2026-12-07T00:00:00.000Z", data: { settings: [], languages: [], dailyTasks: [], studySessions: [] } };
    expect(backupSchema.safeParse(base).success).toBe(true);
    expect(backupSchema.safeParse({ ...base, local: { "polyglot.core30.v1": "{}" } }).success).toBe(true);
  });
});

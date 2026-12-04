import { describe, expect, it } from "vitest";
import { mergeLocal, mergeTables, mergeTombstones, stampOf } from "@/lib/sync/merge";

describe("sync merge", () => {
  it("keeps the newer copy of a row", () => {
    const local = { vocabulary: [{ id: "a", word: "old", _syncAt: "2026-12-01T00:00:00Z" }] };
    const remote = { vocabulary: [{ id: "a", word: "new", _syncAt: "2026-12-02T00:00:00Z" }] };
    expect(mergeTables(local, remote, {}).vocabulary[0].word).toBe("new");
    expect(mergeTables(remote, local, {}).vocabulary[0].word).toBe("new");
  });

  it("adds rows that only one side has", () => {
    const merged = mergeTables({ cardAttempts: [{ id: "1" }] }, { cardAttempts: [{ id: "2" }], decks: [{ id: "d" }] }, {});
    expect(merged.cardAttempts.map((r) => r.id).sort()).toEqual(["1", "2"]);
    expect(merged.decks).toHaveLength(1);
  });

  it("falls back to a row's own time fields before stamps existed", () => {
    expect(stampOf({ id: "c", createdAt: "2026-01-01", lastReviewedAt: "2026-03-01" })).toBe("2026-03-01");
    const local = { reviewCards: [{ id: "c", createdAt: "2026-01-01", lastReviewedAt: "2026-02-01", dueDate: "x" }] };
    const remote = { reviewCards: [{ id: "c", createdAt: "2026-01-01", lastReviewedAt: "2026-03-01", dueDate: "y" }] };
    expect(mergeTables(local, remote, {}).reviewCards[0].dueDate).toBe("y");
  });

  it("carries a deletion to the other device, unless the row changed after it", () => {
    const remote = { mistakes: [{ id: "m", _syncAt: "2026-12-01T00:00:00Z" }, { id: "n", _syncAt: "2026-12-05T00:00:00Z" }] };
    const deleted = { mistakes: { m: "2026-12-02T00:00:00Z", n: "2026-12-02T00:00:00Z" } };
    expect(mergeTables({}, remote, deleted).mistakes.map((r) => r.id)).toEqual(["n"]);
  });

  it("on a device's first sync, the learner's synced data beats fresh defaults", () => {
    const fresh = { settings: [{ id: "app", characterName: "", _syncAt: "2026-12-05T00:00:00Z" }] };
    const synced = { settings: [{ id: "app", characterName: "Kai", _syncAt: "2026-12-01T00:00:00Z" }] };
    expect(mergeTables(fresh, synced, {}, true).settings[0].characterName).toBe("Kai");
  });

  it("joins tombstones, keeping the later time", () => {
    expect(mergeTombstones({ t: { a: "1" } }, { t: { a: "2", b: "1" } })).toEqual({ t: { a: "2", b: "1" } });
  });

  it("keeps a setting changed here, takes the other device's otherwise", () => {
    const last = { "pl-fx": "full", "pl-lang": "en" };
    const here = { "pl-fx": "lite", "pl-lang": "en" };
    const there = { "pl-fx": "full", "pl-lang": "ja", "pl-verb-guide": "[\"what\"]" };
    expect(mergeLocal(here, there, last)).toEqual({ "pl-fx": "lite", "pl-lang": "ja", "pl-verb-guide": "[\"what\"]" });
  });
});

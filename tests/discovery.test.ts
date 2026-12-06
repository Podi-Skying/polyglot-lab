import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { Vocabulary } from "@/types";
import { PolyglotDB, ensureSeeded } from "@/lib/db";
import { discoverNext } from "@/lib/db/cards";
import { discoveryQueue } from "@/lib/cards/discovery";
import { regionState } from "@/lib/cards/region";
import { IELTS_POOL, poolCardId } from "@/data/ieltsPool";
import { SINS, bossById, themeById, themeCardId } from "@/data/realms";

const TODAY = "2026-12-06";
const NOW = "2026-12-06T00:00:00.000Z";
const vocab = (p: Partial<Vocabulary> & { id: string; word: string }): Vocabulary => ({ languageId: "lang-en", translation: "", category: "everyday", createdAt: NOW, updatedAt: NOW, ...p });

describe("the IELTS pool", () => {
  it("is unique, belongs to real sin islands, and never gives the word away in its definition", () => {
    const keys = IELTS_POOL.map((w) => w.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(IELTS_POOL.filter((w) => w.tier === 1)).toHaveLength(60);
    const sins = new Set(SINS.map((s) => s.id));
    for (const w of IELTS_POOL) {
      expect(sins.has(w.sin)).toBe(true);
      const stem = w.word.toLowerCase().slice(0, Math.max(4, w.word.length - 2));
      expect(w.definition.toLowerCase(), w.word).not.toContain(stem);
      // The training sentence uses the word (or one of its forms).
      const forms = [w.word, ...(w.forms ?? [])].map((f) => f.toLowerCase());
      expect(forms.some((f) => w.example.toLowerCase().includes(f)), w.word).toBe(true);
    }
  });
});

describe("discovery queue", () => {
  it("deals the tutorial words first, then AWL sublist 1, then the topic words", () => {
    const q = discoveryQueue([]);
    const tutorial = themeById("emotions")!.words.length;
    expect(q.slice(0, tutorial).every((i) => i.themeId === "emotions")).toBe(true);
    expect(q[tutorial].tier).toBe(1);
    expect(q.at(-1)!.tier).toBe(2);
  });

  it("skips words already in their collection and tags words the learner has elsewhere", () => {
    const have = [
      vocab({ id: "imp-1", word: "Analyse", themeIds: ["envy"] }), // already on a sin island: done
      vocab({ id: "mine", word: "process" }), // saved by hand: revealed as a tag
      vocab({ id: "imp-2", word: "calm", themeIds: ["pride"] }), // tutorial word, not in the tutorial yet
    ];
    const q = discoveryQueue(have);
    expect(q.some((i) => i.word.word === "analyse")).toBe(false);
    expect(q.find((i) => i.word.word === "process")?.existingId).toBe("mine");
    expect(q.find((i) => i.word.word === "calm")?.existingId).toBe("imp-2");
  });
});

describe("discoverNext", () => {
  let db: PolyglotDB;
  let n = 0;
  beforeEach(async () => {
    db = new PolyglotDB(`discovery-${n++}`);
    await ensureSeeded(db);
  });

  it("never copies a word, tags existing ones, and runs out cleanly", async () => {
    await db.vocabulary.put(vocab({ id: "mine", word: "Calm" }));
    const first = await discoverNext("lang-en", TODAY, 4, db);
    expect(first).toHaveLength(4);
    expect(first).toContain("mine");
    expect((await db.vocabulary.get("mine"))?.themeIds).toEqual(["emotions"]);
    // Everything: the tutorial and the whole pool, with no duplicates.
    await discoverNext("lang-en", TODAY, 500, db);
    expect(await discoverNext("lang-en", TODAY, 4, db)).toEqual([]);
    const all = await db.vocabulary.toArray();
    expect(new Set(all.map((v) => v.word.toLowerCase())).size).toBe(all.length);
    const ielts = await db.vocabulary.get(poolCardId("analyse"));
    expect(ielts?.themeIds).toEqual(["pride"]);
    expect(ielts?.category).toBe("academic");
  });

  it("a theme word imported before it was discovered counts as found once tagged", async () => {
    await db.vocabulary.put(vocab({ id: "imp", word: "anxious", themeIds: ["emotions"] }));
    const theme = themeById("emotions")!;
    const cards = await db.vocabulary.toArray();
    const rs = regionState(theme, bossById("forgotten-guardian")!, { vocabulary: cards, mastery: new Map(), decks: [], battleRuns: [], openMistakes: [] }, new Set(), TODAY);
    expect(rs.undiscovered).toBe(theme.words.length - 1);
    expect(cards.some((c) => c.id === themeCardId("emotions", "anxious"))).toBe(false);
  });
});

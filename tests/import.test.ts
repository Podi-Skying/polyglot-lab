import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { PolyglotDB, ensureSeeded } from "@/lib/db";
import { applyImport, normDate, parseCsv, planImport, splitNote } from "@/lib/import/leitner";
import { parseEntries } from "@/lib/dictionary";
import { masteryFor } from "@/lib/cards/mastery";

// A made-up sheet in the same shape as a Google Sheets export (no real word list ships in the repo).
const SHEET = [
  "IELTS Vocabulary,今需複習,七罪宗人物,Level,First 學習日,Last 複習日,Next 複習日,單字編號,附註,Collocations",
  'arrogance,,Lucifer,Level 7,2025/5/22,2025/7/24,2025/9/26,D001-L7,"n. too much pride, looking down on others",a lot of arrogance',
  "lethargic,,Belphegor,Level 7,2025/5/22,2025/7/24,2025/9/26,D001-L7,adj. so tired you want to lie down,feel lethargic",
  "arrogance,,Lucifer,Level 7,2025/5/22,2025/7/24,2025/9/26,D001-L7,dup,",
  "paramount,,Lucifer,Level 1,2025/10/28,2025/10/28,2025/10/29,D160-L1,附註,",
  "IELTS Vocabulary,,Samael,Level 1,2025/10/28,2025/10/28,2025/10/29,D160-L1,附註,",
  "vibrant,,,,,,,,,",
].join("\r\n");

describe("Leitner sheet import", () => {
  it("parses quoted CSV and normalises dates without inventing any", () => {
    expect(parseCsv('a,"b, c","d ""e"""\n1,2,3')).toEqual([
      ["a", "b, c", 'd "e"'],
      ["1", "2", "3"],
    ]);
    expect(normDate("2025/5/22")).toBe("2025-05-22");
    expect(normDate("")).toBeUndefined();
    expect(splitNote("adj. too much      excessive sugar")).toEqual({ partOfSpeech: "adj.", definition: "too much", collocations: ["excessive sugar"] });
    expect(splitNote("附註")).toEqual({ collocations: [] });
  });

  it("plans the import: sins, duplicates, template rows, unclassified and missing definitions", () => {
    const plan = planImport(SHEET);
    expect(plan.rows.map((r) => r.word)).toEqual(["arrogance", "lethargic", "paramount", "vibrant"]);
    expect(plan.duplicates).toEqual(["arrogance"]);
    expect(plan.skipped).toBe(1);
    expect(plan.unclassified).toEqual(["vibrant"]);
    expect(plan.missingDefinition).toBe(2);
    expect(plan.bySin).toEqual({ pride: 2, sloth: 1 });
    const a = plan.rows[0];
    expect(a).toMatchObject({ sin: "pride", level: 7, firstLearned: "2025-05-22", nextReview: "2025-09-26", code: "D001-L7", partOfSpeech: "n.", definition: "too much pride, looking down on others", collocations: ["a lot of arrogance"] });
    expect(plan.rows[3].firstLearned).toBeUndefined();
  });

  it("reads the JSON export too", () => {
    const plan = planImport(JSON.stringify({ words: [{ word: "grudge", character: "Leviathan", legacyLevel: 7, firstLearned: "2025/5/23" }], unclassified: ["orbit"] }));
    expect(plan.rows.map((r) => [r.word, r.sin, r.level])).toEqual([
      ["grudge", "envy", 7],
      ["orbit", undefined, undefined],
    ]);
  });

  it("writes cards that wait for a re-test, merges with existing words and is idempotent", async () => {
    const db = new PolyglotDB("import-1");
    await ensureSeeded(db);
    const now = new Date().toISOString();
    await db.vocabulary.put({ id: "mine", languageId: "lang-en", word: "Lethargic", translation: "懶洋洋的", category: "everyday", createdAt: now, updatedAt: now });
    const rows = planImport(SHEET).rows;
    expect(await applyImport(rows, "lang-en", db)).toEqual({ added: 3, merged: 1 });
    expect(await applyImport(rows, "lang-en", db)).toEqual({ added: 0, merged: 0 });
    const mine = (await db.vocabulary.get("mine"))!;
    expect(mine.translation).toBe("懶洋洋的");
    expect(mine.themeIds).toEqual(["sloth"]);
    const card = (await db.vocabulary.get("leitner-arrogance"))!;
    expect(card.legacy?.level).toBe(7);
    // Imported cards don't join the review queue until they are re-tested.
    expect(await db.reviewCards.where("itemType").equals("vocabulary").count()).toBe(0);
    expect(masteryFor([], [], { legacy: card.legacy }).needsPlacement).toBe(true);
  });
});

describe("dictionary", () => {
  it("keeps IPA, a UK recording only, and the first definition", () => {
    const e = parseEntries([
      {
        phonetics: [{ text: "/ˈæŋk.ʃəs/", audio: "https://x/anxious-us.mp3" }, { text: "/ˈæŋkʃəs/", audio: "//x/anxious-uk.mp3" }],
        meanings: [{ partOfSpeech: "adjective", definitions: [{ definition: "Worried." }] }],
      },
    ]);
    expect(e).toEqual({ phonetic: "/ˈæŋkʃəs/", audioUk: "https://x/anxious-uk.mp3", definition: "Worried.", partOfSpeech: "adj.", senses: [{ pos: "adjective", definition: "Worried." }] });
    expect(parseEntries([{ phonetics: [{ text: "/a/", audio: "https://x/a-us.mp3" }] }]).audioUk).toBeUndefined();
  });
});

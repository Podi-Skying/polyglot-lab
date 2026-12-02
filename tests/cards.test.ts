import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { CardAttempt, ReviewLog } from "@/types";
import { PolyglotDB, ensureSeeded } from "@/lib/db";
import { answerBattle, discoverCards, recordCardAttempt, saveDeck, startBattle } from "@/lib/db/cards";
import { masteryFor, masteryMap } from "@/lib/cards/mastery";
import { autoDeck, buildBattleQuestions, gateStatus, judge } from "@/lib/cards/battle";
import { blankOut, checkAnswer } from "@/lib/cards/answer";
import { cardAttemptExp, computeExp } from "@/lib/game/progress";
import { BOSSES, THEMES, bossById, themeById, themeCardId } from "@/data/realms";
import { exportBackup } from "@/lib/storage/backup";
import { parseBackup } from "@/lib/validation/backup";

const TODAY = "2026-12-02";
let n = 0;
const att = (p: Partial<CardAttempt>): CardAttempt => {
  n++;
  return {
    id: `a${n}`,
    cardId: "c1",
    languageId: "lang-en",
    date: TODAY,
    activityType: "recall",
    skill: "recall",
    isCorrect: true,
    hintUsed: false,
    answerRevealed: false,
    attemptedAt: `${p.date ?? TODAY}T00:00:${String(n % 60).padStart(2, "0")}.${String(n).padStart(3, "0")}Z`,
    ...p,
  };
};

describe("content", () => {
  it("every boss question points at a theme word and each phase has enough questions", () => {
    for (const boss of BOSSES) {
      const theme = themeById(boss.themeId)!;
      const keys = new Set(theme.words.map((w) => w.key));
      expect(new Set(boss.questions.map((q) => q.id)).size).toBe(boss.questions.length);
      for (const q of boss.questions) {
        expect(keys.has(q.answer)).toBe(true);
        expect(q.prompt).toContain("______");
        for (const d of q.distractors ?? []) expect(keys.has(d) && d !== q.answer).toBe(true);
      }
      for (const p of boss.phases) expect(boss.questions.filter((q) => q.type === p.type).length).toBeGreaterThanOrEqual(p.count);
      // A perfect run can win, and it always reaches the last phase first.
      expect(boss.phases.reduce((s, p) => s + p.count * p.damage, 0)).toBeGreaterThanOrEqual(boss.maxHp);
      expect(boss.phases.slice(0, -1).reduce((s, p) => s + p.count * p.damage, 0)).toBeLessThan(boss.maxHp);
    }
    for (const theme of THEMES) for (const w of theme.words) expect(blankOut(w.example, [w.word])).toContain("______");
  });
});

describe("answers", () => {
  it("accepts listed answers, flags one-letter typos, rejects the rest", () => {
    expect(checkAnswer(" Anxious. ", ["anxious"])).toBe("correct");
    expect(checkAnswer("anxous", ["anxious"])).toBe("typo");
    expect(checkAnswer("calm", ["anxious"])).toBe("wrong");
    const q = bossById("forgotten-guardian")!.questions.find((x) => x.id === "fg-exhausted-a")!;
    expect(judge(themeById("emotions")!, q, "worn out")).toBe("correct");
  });
});

describe("mastery", () => {
  it("climbs only on clean evidence and never drops a proven stage", () => {
    expect(masteryFor([]).stage).toBe("encountered");
    expect(masteryFor([att({ skill: "recognition", activityType: "recognition" })]).stage).toBe("learned");
    expect(masteryFor([att({ hintUsed: true })]).stage).toBe("encountered");
    expect(masteryFor([att({ answerRevealed: true, isCorrect: false })]).stage).toBe("encountered");
    const trained = [att({})];
    expect(masteryFor(trained).stage).toBe("trained");
    const skilled = [...trained, att({ skill: "application", activityType: "sentence_application", questionId: "q1" })];
    expect(masteryFor(skilled).stage).toBe("skilled");
    const missed = masteryFor([...skilled, att({ isCorrect: false })]);
    expect(missed.stage).toBe("skilled");
    expect(missed.shaky).toBe(true);
    const later = [...skilled, att({ date: "2026-12-04" }), att({ date: "2026-12-04", skill: "application", activityType: "boss_battle", questionId: "q2" })];
    expect(masteryFor(later).stage).toBe("mastered");
    // The same sentence again is not a second context.
    expect(masteryFor([...skilled, att({ date: "2026-12-04" }), att({ skill: "application", questionId: "q1" })]).stage).toBe("skilled");
  });

  it("counts flashcard reviews as recall evidence", () => {
    const log: ReviewLog = { id: "l", cardId: "rc", itemType: "vocabulary", itemId: "c1", languageId: "lang-en", grade: "good", date: TODAY, prevIntervalDays: 2, nextIntervalDays: 4, reviewedAt: "" };
    const m = masteryFor([], [log]);
    expect(m.stage).toBe("trained");
    expect(m.successfulDelayedRecallCount).toBe(1);
  });
});

describe("card EXP", () => {
  it("rewards learning, recall, delay and application once per card, skill and day", () => {
    const list = [
      att({ skill: "recognition", activityType: "recognition" }), // first learned 5 + recognition 1
      att({ skill: "recognition", activityType: "recognition" }), // same card, skill, day: 0
      att({}), // recall 3
      att({ hintUsed: true, skill: "application" }), // assisted 1
      att({ date: "2026-12-03" }), // delayed recall 5
      att({ isCorrect: false, date: "2026-12-04" }), // wrong 0
    ];
    expect([...cardAttemptExp(list).values()].reduce((a, b) => a + b, 0)).toBe(15);
    expect(computeExp({ sessions: [], reviewLogs: [], activities: [], cardAttempts: list }).cards).toBe(15);
  });
});

describe("collection, gate and battle", () => {
  let db: PolyglotDB;
  beforeEach(async () => {
    db = new PolyglotDB(`cards-${n++}`);
    await ensureSeeded(db);
  });

  it("discovery is idempotent and tags a hand-saved word instead of copying it", async () => {
    const now = new Date().toISOString();
    await db.vocabulary.put({ id: "mine", languageId: "lang-en", word: "Calm", translation: "冷靜", category: "everyday", createdAt: now, updatedAt: now });
    expect(await discoverCards("emotions", "lang-en", TODAY, 4, db)).toHaveLength(4);
    expect((await db.vocabulary.get("mine"))?.themeIds).toEqual(["emotions"]);
    for (let i = 0; i < 5; i++) await discoverCards("emotions", "lang-en", TODAY, 4, db);
    expect(await db.vocabulary.count()).toBe(14);
    expect(await db.reviewCards.where("itemType").equals("vocabulary").count()).toBe(13);
  });

  async function readyDeck() {
    await discoverCards("emotions", "lang-en", TODAY, 14, db);
    for (const w of themeById("emotions")!.words) {
      const cardId = themeCardId("emotions", w.key);
      await recordCardAttempt({ cardId, languageId: "lang-en", date: TODAY, activityType: "recall", skill: "recall", isCorrect: true, hintUsed: false, answerRevealed: false }, db);
      await recordCardAttempt(
        { cardId, languageId: "lang-en", date: TODAY, activityType: "sentence_application", skill: "application", isCorrect: true, hintUsed: false, answerRevealed: false, questionId: `t-${w.key}` },
        db,
      );
    }
    const cards = await db.vocabulary.toArray();
    const mastery = masteryMap(
      cards.map((c) => c.id),
      await db.cardAttempts.toArray(),
      [],
    );
    const boss = bossById("forgotten-guardian")!;
    const ids = autoDeck(cards, mastery, boss.recommendedDeckSize);
    expect(gateStatus(boss, cards, mastery, ids.length).open).toBe(true);
    const deckId = await saveDeck({ languageId: "lang-en", name: "d", themeId: "emotions", cardIds: ids }, db);
    return { boss, deck: (await db.decks.get(deckId))! };
  }

  it("the gate lists what's missing", async () => {
    await discoverCards("emotions", "lang-en", TODAY, 9, db);
    const cards = await db.vocabulary.toArray();
    const g = gateStatus(
      bossById("forgotten-guardian")!,
      cards,
      masteryMap(
        cards.map((c) => c.id),
        [],
        [],
      ),
      0,
    );
    expect(g.open).toBe(false);
    expect(g.requirements.map((r) => [r.key, r.have, r.need])).toEqual([
      ["collect", 9, 12],
      ["trained", 0, 8],
      ["skilled", 0, 4],
      ["deck", 0, 8],
    ]);
  });

  it("a perfect battle wins, scores each question once and gives first-clear EXP", async () => {
    const { boss, deck } = await readyDeck();
    let run = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db)))!;
    expect(run.questionIds).toHaveLength(10);
    const theme = themeById(boss.themeId)!;
    while (run.status === "in_progress") {
      const q = boss.questions.find((x) => x.id === run.questionIds[run.cursor])!;
      const answer = q.type === "context_selection" ? q.answer : theme.words.find((w) => w.key === q.answer)!.word;
      const cursor = run.cursor;
      const r = await answerBattle(run.id, cursor, answer, false, TODAY, db);
      expect(await answerBattle(run.id, cursor, answer, false, TODAY, db)).toBeNull();
      run = r!.run;
    }
    expect(run.status).toBe("victory");
    expect(run.earnedExp).toBe(20);
    expect(await db.battleEvents.count()).toBe(run.cursor);
    expect(await db.cardAttempts.where("battleRunId").equals(run.id).count()).toBe(run.cursor);
    expect(await db.mistakes.count()).toBe(0);
  });

  it("a lost battle keeps the cards and sends missed words to the mistake bank and today's reviews", async () => {
    const { boss, deck } = await readyDeck();
    let run = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db)))!;
    const before = await db.vocabulary.count();
    while (run.status === "in_progress") run = (await answerBattle(run.id, run.cursor, "nope", false, TODAY, db))!.run;
    expect(run.status).toBe("defeat");
    expect(run.earnedExp).toBe(10);
    expect(await db.vocabulary.count()).toBe(before);
    const missed = new Set((await db.battleEvents.toArray()).map((e) => e.cardId));
    expect(await db.mistakes.filter((m) => m.context === "boss").count()).toBe(missed.size);
    for (const id of missed) expect((await db.reviewCards.where("[itemType+itemId]").equals(["vocabulary", id]).first())?.dueDate).toBe(TODAY);
  });

  it("battle questions only use deck words, in phase order", () => {
    const boss = bossById("forgotten-guardian")!;
    const deck = ["anxious", "calm", "relieved", "confident", "hesitant", "grateful", "exhausted", "determined"].map((k) => themeCardId("emotions", k));
    const ids = buildBattleQuestions(boss, deck);
    const qs = ids.map((id) => boss.questions.find((q) => q.id === id)!);
    expect(qs.every((q) => deck.includes(themeCardId("emotions", q.answer)))).toBe(true);
    expect(qs.map((q) => q.type)).toEqual([...Array(4).fill("context_selection"), ...Array(3).fill("active_recall"), ...Array(3).fill("contextual_application")]);
  });

  it("backups carry the card game", async () => {
    const { boss, deck } = await readyDeck();
    const runId = await startBattle(boss, deck, TODAY, db);
    await answerBattle(runId, 0, "x", false, TODAY, db);
    const backup = await exportBackup(db);
    const parsed = parseBackup(JSON.stringify(backup), 3);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.backup.data.cardAttempts.length).toBeGreaterThan(0);
      expect(parsed.backup.data.decks).toHaveLength(1);
      expect(parsed.backup.data.battleEvents).toHaveLength(1);
    }
    expect(parseBackup(JSON.stringify({ ...backup, data: { ...backup.data, battleRuns: [] } }), 3).ok).toBe(false);
  });
});

import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { CardAttempt, ReviewLog } from "@/types";
import { PolyglotDB, SCHEMA_VERSION, ensureSeeded } from "@/lib/db";
import { answerBattle, discoverCards, recordCardAttempt, retryBattle, saveDeck, startBattle } from "@/lib/db/cards";
import { comboMultiplier, FREE_HINTS, intentFor, PLAYER_MAX_HP } from "@/lib/cards/combat";
import { masteryFor, masteryMap } from "@/lib/cards/mastery";
import { autoDeck, buildBattleQuestions, gateStatus, judge } from "@/lib/cards/battle";
import { blankOut, checkAnswer } from "@/lib/cards/answer";
import { cardAttemptExp, computeExp } from "@/lib/game/progress";
import { BOSSES, THEMES, bossById, themeById, themeCardId } from "@/data/realms";
import { exportBackup } from "@/lib/storage/backup";
import { addDays } from "@/lib/dates";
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

describe("mastery (Leitner levels)", () => {
  const D = (n: number) => addDays(TODAY, n);
  const at = (n: number, p: Partial<CardAttempt> = {}) => att({ date: D(n), ...p });

  it("climbs one level per on-time clean answer, with doubling intervals", () => {
    expect(masteryFor([]).level).toBe(1);
    // Day 0: learning the word doesn't move it; the first interval is a day.
    expect(masteryFor([at(0, { skill: "recognition", activityType: "recognition" }), at(0)]).level).toBe(1);
    const l2 = [at(0), at(1)];
    expect(masteryFor(l2).level).toBe(2);
    expect(masteryFor(l2).nextDue).toBe(D(3));
    // Early answers and repeats on the same day don't climb.
    expect(masteryFor([...l2, at(1), at(2)]).level).toBe(2);
    expect(masteryFor([...l2, at(3)]).level).toBe(3);
    // Hints and peeking never count.
    expect(masteryFor([at(0), at(1, { hintUsed: true })]).level).toBe(1);
  });

  it("drops one level on a miss with a make-up review the next day, and Level 5–6 need sentences", () => {
    const l4 = [at(0), at(1), at(3), at(7)];
    expect(masteryFor(l4).level).toBe(4);
    const missed = masteryFor([...l4, at(15, { isCorrect: false })]);
    expect(missed.level).toBe(3);
    expect(missed.shaky).toBe(true);
    expect(missed.nextDue).toBe(D(16));
    // Correct the same day doesn't count; the next day it restores Level 4 and its 8-day interval.
    expect(masteryFor([...l4, at(15, { isCorrect: false }), at(15)]).level).toBe(3);
    const madeUp = masteryFor([...l4, at(15, { isCorrect: false }), at(16)]);
    expect(madeUp.level).toBe(4);
    expect(madeUp.nextDue).toBe(D(24));
    // Wrong again at the make-up: one more level down.
    expect(masteryFor([...l4, at(15, { isCorrect: false }), at(16, { isCorrect: false })]).level).toBe(2);
    // Picking from options never promotes, though a miss still counts.
    const pick = (n: number, ok = true) => at(n, { skill: "recognition", activityType: "recognition", isCorrect: ok });
    expect(masteryFor([at(0), pick(1), pick(3)]).level).toBe(1);
    expect(masteryFor([...l4, pick(15, false)]).level).toBe(3);
    // Recall alone stops at 4…
    expect(masteryFor([...l4, at(15)]).level).toBe(4);
    // …a sentence opens 5, and a second, different one opens 6.
    const app = (n: number, q: string) => at(n, { skill: "application", activityType: "sentence_application", questionId: q });
    const l5 = [...l4, app(15, "q1")];
    expect(masteryFor(l5).level).toBe(5);
    expect(masteryFor([...l5, app(31, "q1")]).level).toBe(5);
    expect(masteryFor([...l5, app(31, "q2")]).level).toBe(6);
  });

  it("places an imported card on its first answer, never trusting the old level", () => {
    const legacy = { level: 7, importedAt: "2026-12-01T00:00:00.000Z" };
    const waiting = masteryFor([], [], { legacy });
    expect(waiting.needsPlacement).toBe(true);
    expect(waiting.nextDue <= TODAY).toBe(true);
    expect(masteryFor([at(0)], [], { legacy }).level).toBe(4);
    expect(masteryFor([at(0, { isCorrect: false })], [], { legacy }).level).toBe(1);
    expect(masteryFor([at(0)], [], { legacy: { ...legacy, level: 2 } }).level).toBe(2);
  });

  it("never moves a card up on a self-rated flashcard review; a self-rated miss still drops it", () => {
    const log = (date: string, grade: ReviewLog["grade"] = "good"): ReviewLog => ({ id: date, cardId: "rc", itemType: "vocabulary", itemId: "c1", languageId: "lang-en", grade, date, prevIntervalDays: 1, nextIntervalDays: 2, reviewedAt: `${date}T09:00:00.000Z` });
    const m = masteryFor([], [log(D(0)), log(D(1)), log(D(5), "easy")]);
    expect(m.level).toBe(1);
    expect(m.successfulRecallCount).toBe(0);
    // Passed tests put it on Box 2; rating it "easy" afterwards adds nothing, "again" drops it.
    const tested = [att({ date: D(0), attemptedAt: `${D(0)}T08:00:00.000Z` }), att({ date: D(1), attemptedAt: `${D(1)}T08:00:00.000Z` })];
    expect(masteryFor(tested).level).toBe(2);
    expect(masteryFor(tested, [log(D(4), "easy")]).level).toBe(2);
    expect(masteryFor(tested, [log(D(4), "again")]).level).toBe(1);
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
    // Day 0, day 1 and day 3: Level 3 for every card.
    for (const date of [TODAY, "2026-12-03", "2026-12-05"])
      for (const w of themeById("emotions")!.words) {
        const cardId = themeCardId("emotions", w.key);
        await recordCardAttempt({ cardId, languageId: "lang-en", date, activityType: "recall", skill: "recall", isCorrect: true, hintUsed: false, answerRevealed: false }, db);
      }
    const cards = await db.vocabulary.toArray();
    const mastery = masteryMap(
      cards.map((c) => ({ id: c.id })),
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

  it("combat: hearts fall by the announced intent, a combo raises damage, rewards settle once", async () => {
    const { boss, deck } = await readyDeck();
    const theme = themeById(boss.themeId)!;
    let run = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db)))!;
    expect(run.playerHp).toBe(PLAYER_MAX_HP);
    const right = (cursor: number) => {
      const q = boss.questions.find((x) => x.id === run.questionIds[cursor])!;
      return q.type === "context_selection" ? q.answer : theme.words.find((w) => w.key === q.answer)!.word;
    };
    // Wrong first: no damage to the boss, hearts drop by the intent shown for that question.
    const q0 = boss.questions.find((x) => x.id === run.questionIds[0])!;
    let r = (await answerBattle(run.id, 0, "nope", false, TODAY, db))!;
    expect(r.damage).toBe(0);
    expect(r.playerDamage).toBe(intentFor(boss, q0).damage);
    expect(r.run.playerHp).toBe(PLAYER_MAX_HP - intentFor(boss, q0).damage);
    expect(r.combo).toBe(0);
    run = r.run;
    // Three right in a row: the third hits harder.
    const hits: number[] = [];
    for (let i = 0; i < 3; i++) {
      r = (await answerBattle(run.id, run.cursor, right(run.cursor), false, TODAY, db))!;
      hits.push(r.damage);
      run = r.run;
    }
    expect(r.combo).toBe(3);
    expect(hits[2]).toBe(Math.round(boss.phases[0].damage * comboMultiplier(3)));
    expect(run.currentBossHp).toBe(boss.maxHp - hits.reduce((a, b) => a + b, 0));
    // Finish the fight; afterwards nothing more can be scored or settled.
    while (run.status === "in_progress") run = (await answerBattle(run.id, run.cursor, right(run.cursor), false, TODAY, db))!.run;
    expect(run.status).toBe("victory");
    const exp = run.earnedExp;
    expect(await answerBattle(run.id, run.cursor, "x", false, TODAY, db)).toBeNull();
    expect(await answerBattle(run.id, run.cursor - 1, "x", false, TODAY, db)).toBeNull();
    expect((await db.battleRuns.get(run.id))!.earnedExp).toBe(exp);
    expect(run.bestCombo).toBeGreaterThanOrEqual(3);
  });

  it("losing every heart ends the battle in defeat, and a retry starts a fresh run with the same deck", async () => {
    const { boss, deck } = await readyDeck();
    let run = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db)))!;
    const cards = await db.vocabulary.count();
    while (run.status === "in_progress") run = (await answerBattle(run.id, run.cursor, "nope", false, TODAY, db))!.run;
    expect(run.status).toBe("defeat");
    expect(run.playerHp).toBe(0);
    expect(run.cursor).toBeLessThan(run.questionIds.length);
    expect(await db.vocabulary.count()).toBe(cards);
    const again = (await db.battleRuns.get((await retryBattle(run.id, TODAY, db))!))!;
    expect(again.id).not.toBe(run.id);
    expect(again.deckId).toBe(deck.id);
    expect(again.playerHp).toBe(PLAYER_MAX_HP);
    expect(again.currentBossHp).toBe(boss.maxHp);
    expect(again.status).toBe("in_progress");
  });

  it("skills: an extra heart, full-strength hints, an earlier combo bonus; a retry keeps the skill; backups keep combat state", async () => {
    const { boss, deck } = await readyDeck();
    const theme = themeById(boss.themeId)!;
    const rightFor = (run: { questionIds: string[] }, cursor: number) => {
      const q = boss.questions.find((x) => x.id === run.questionIds[cursor])!;
      return q.type === "context_selection" ? q.answer : theme.words.find((w) => w.key === q.answer)!.word;
    };
    const base = boss.phases[0].damage;

    const heart = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db, "heart")))!;
    expect(heart.playerHp).toBe(PLAYER_MAX_HP + 1);
    expect(heart.skill).toBe("heart");

    let lantern = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db, "lantern")))!;
    expect(lantern.freeHints).toBe(FREE_HINTS);
    const hinted: number[] = [];
    for (let i = 0; i < FREE_HINTS + 1; i++) {
      const r = (await answerBattle(lantern.id, lantern.cursor, rightFor(lantern, lantern.cursor), true, TODAY, db))!;
      hinted.push(Math.round(r.damage / r.multiplier));
      lantern = r.run;
    }
    expect(hinted.slice(0, FREE_HINTS)).toEqual(Array(FREE_HINTS).fill(base));
    expect(hinted[FREE_HINTS]).toBe(Math.round(base * boss.hintFactor));
    expect(lantern.freeHints).toBe(0);

    let blade = (await db.battleRuns.get(await startBattle(boss, deck, TODAY, db, "blade")))!;
    const hits: number[] = [];
    for (let i = 0; i < 2; i++) {
      const r = (await answerBattle(blade.id, blade.cursor, rightFor(blade, blade.cursor), false, TODAY, db))!;
      hits.push(r.damage);
      blade = r.run;
    }
    expect(hits).toEqual([base, Math.round(base * 1.2)]);
    expect(comboMultiplier(2)).toBe(1);
    expect(comboMultiplier(2, "blade")).toBe(1.2);
    expect(comboMultiplier(0, "blade")).toBe(1);

    const again = (await db.battleRuns.get((await retryBattle(blade.id, TODAY, db))!))!;
    expect(again.skill).toBe("blade");

    const parsed = parseBackup(JSON.stringify(await exportBackup(db)), SCHEMA_VERSION);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      const kept = parsed.backup.data.battleRuns.find((r) => r.id === lantern.id)!;
      expect(kept).toMatchObject({ skill: "lantern", freeHints: 0, combo: FREE_HINTS + 1 });
      expect(parsed.backup.data.battleEvents.some((e) => e.comboAfter === 2)).toBe(true);
    }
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
    const parsed = parseBackup(JSON.stringify(backup), SCHEMA_VERSION);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.backup.data.cardAttempts.length).toBeGreaterThan(0);
      expect(parsed.backup.data.decks).toHaveLength(1);
      expect(parsed.backup.data.battleEvents).toHaveLength(1);
    }
    expect(parseBackup(JSON.stringify({ ...backup, data: { ...backup.data, battleRuns: [] } }), SCHEMA_VERSION).ok).toBe(false);
  });
});

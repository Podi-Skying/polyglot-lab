import { getDB, type PolyglotDB } from "./index";
import { nowIso } from "@/lib/dates";
import { ensureCard, saveMistake, syncLeitnerDue } from "./learning";
import type { BattleEvent, BattleRun, CardAttempt, Deck, Vocabulary } from "@/types";
import { newId } from "@/lib/id";
import { bossById, DISCOVERY_BATCH, themeById, themeCardId, type BossDef } from "@/data/realms";
import { buildBattleQuestions, judge, skillForQuestion } from "@/lib/cards/battle";
import { applyTurn, FREE_HINTS, maxHpFor, resolveTurn, type SkillId } from "@/lib/cards/combat";
import { fillBlank } from "@/lib/cards/answer";
import { discoveryQueue, type DiscoveryItem } from "@/lib/cards/discovery";


/* -------------------------------- discovery -------------------------------- */

/**
 * Reveal the next few cards of a theme into the collection. Ids are derived
 * from the theme and word, so running it twice never duplicates a card, and a
 * word the learner already saved by hand gets the theme tag instead of a copy.
 */
export async function discoverCards(themeId: string, languageId: string, today: string, n = DISCOVERY_BATCH, db: PolyglotDB = getDB()): Promise<string[]> {
  const theme = themeById(themeId);
  if (!theme) return [];
  const added: string[] = [];
  await db.transaction("rw", db.vocabulary, db.reviewCards, async () => {
    const existing = await db.vocabulary.where("languageId").equals(languageId).toArray();
    const byWord = new Map(existing.map((v) => [v.word.trim().toLowerCase(), v]));
    for (const w of theme.words) {
      if (added.length >= n) break;
      const id = themeCardId(themeId, w.key);
      if (existing.some((v) => v.id === id)) continue;
      const same = byWord.get(w.word.toLowerCase());
      if (same) {
        if (!same.themeIds?.includes(themeId)) await db.vocabulary.update(same.id, { themeIds: [...(same.themeIds ?? []), themeId] });
        continue;
      }
      const now = nowIso();
      const card: Vocabulary = {
        id,
        languageId,
        word: w.word,
        translation: w.meaning,
        partOfSpeech: w.partOfSpeech,
        exampleSentence: w.example,
        exampleTranslation: w.exampleTranslation,
        category: "everyday",
        source: "Polyglot Lab",
        themeIds: [themeId],
        createdAt: now,
        updatedAt: now,
      };
      await db.vocabulary.add(card);
      await ensureCard("vocabulary", id, languageId, today, db);
      added.push(id);
    }
  });
  return added;
}

/**
 * Reveal the next few words of the Discovery pool (lib/cards/discovery.ts): new words become cards in
 * their collection; a word the learner already has only gains the collection's tag. Returns the ids of
 * every card revealed, tagged ones included, in pool order.
 */
export async function discoverNext(languageId: string, today: string, n = DISCOVERY_BATCH, db: PolyglotDB = getDB()): Promise<string[]> {
  const found: string[] = [];
  await db.transaction("rw", db.vocabulary, db.reviewCards, async () => {
    const queue = discoveryQueue(await db.vocabulary.toArray()).slice(0, n);
    for (const item of queue) {
      if (item.existingId) {
        const have = await db.vocabulary.get(item.existingId);
        if (!have) continue;
        await db.vocabulary.update(have.id, { themeIds: [...(have.themeIds ?? []), item.themeId], updatedAt: nowIso() });
        found.push(have.id);
        continue;
      }
      const w = item.word;
      const now = nowIso();
      await db.vocabulary.add({
        id: item.id,
        languageId,
        word: w.word,
        translation: w.meaning,
        partOfSpeech: w.partOfSpeech,
        exampleSentence: w.example,
        exampleTranslation: w.exampleTranslation,
        category: item.tier ? "academic" : "everyday",
        source: item.tier ? "IELTS core · Polyglot Lab" : "Polyglot Lab",
        themeIds: [item.themeId],
        createdAt: now,
        updatedAt: now,
      });
      await ensureCard("vocabulary", item.id, languageId, today, db);
      found.push(item.id);
    }
  });
  return found;
}

/**
 * Deal one word from the Discovery pool now (the word mailbox): a new card in its collection, or the
 * collection's tag on a card the learner already has. Returns the card id.
 */
export async function discoverItem(item: DiscoveryItem, languageId: string, today: string, db: PolyglotDB = getDB()): Promise<string> {
  return db.transaction("rw", db.vocabulary, db.reviewCards, async () => {
    if (item.existingId) {
      const have = await db.vocabulary.get(item.existingId);
      if (have) {
        if (!have.themeIds?.includes(item.themeId)) await db.vocabulary.update(have.id, { themeIds: [...(have.themeIds ?? []), item.themeId], updatedAt: nowIso() });
        return have.id;
      }
    }
    if (await db.vocabulary.get(item.id)) return item.id;
    const w = item.word;
    const now = nowIso();
    await db.vocabulary.add({
      id: item.id,
      languageId,
      word: w.word,
      translation: w.meaning,
      partOfSpeech: w.partOfSpeech,
      exampleSentence: w.example,
      exampleTranslation: w.exampleTranslation,
      category: item.tier ? "academic" : "everyday",
      source: item.tier ? "IELTS core · Polyglot Lab" : "Polyglot Lab",
      themeIds: [item.themeId],
      createdAt: now,
      updatedAt: now,
    });
    await ensureCard("vocabulary", item.id, languageId, today, db);
    return item.id;
  });
}

/* --------------------------------- evidence -------------------------------- */

export async function recordCardAttempt(input: Omit<CardAttempt, "id" | "attemptedAt">, db: PolyglotDB = getDB()): Promise<CardAttempt> {
  const attempt: CardAttempt = { ...input, id: newId(), attemptedAt: nowIso() };
  await db.transaction("rw", [db.cardAttempts, db.reviewCards, db.reviewLogs, db.vocabulary], async () => {
    await db.cardAttempts.add(attempt);
    await syncLeitnerDue(attempt.cardId, attempt.date, db);
  });
  return attempt;
}

/* ----------------------------------- decks ---------------------------------- */

export async function saveDeck(input: Omit<Deck, "id" | "createdAt" | "updatedAt"> & { id?: string }, db: PolyglotDB = getDB()): Promise<string> {
  const id = input.id ?? newId();
  const prev = input.id ? await db.decks.get(input.id) : undefined;
  const now = nowIso();
  await db.decks.put({ ...input, id, createdAt: prev?.createdAt ?? now, updatedAt: now });
  return id;
}

/* ---------------------------------- battles --------------------------------- */

export async function startBattle(boss: BossDef, deck: Deck, today: string, db: PolyglotDB = getDB(), skill?: SkillId): Promise<string> {
  const run: BattleRun = {
    id: newId(),
    bossId: boss.id,
    deckId: deck.id,
    languageId: deck.languageId,
    date: today,
    status: "in_progress",
    questionIds: buildBattleQuestions(boss, deck.cardIds),
    cursor: 0,
    currentPhase: 0,
    currentBossHp: boss.maxHp,
    maxHp: boss.maxHp,
    startedAt: nowIso(),
    earnedExp: 0,
    playerHp: maxHpFor(skill),
    playerMaxHp: maxHpFor(skill),
    combo: 0,
    bestCombo: 0,
    ...(skill ? { skill } : {}),
    ...(skill === "lantern" ? { freeHints: FREE_HINTS } : {}),
  };
  await db.transaction("rw", db.battleRuns, async () => {
    // Only one battle at a time: leave any unfinished one behind.
    await db.battleRuns.where("status").equals("in_progress").modify({ status: "abandoned", completedAt: run.startedAt });
    await db.battleRuns.add(run);
  });
  return run.id;
}

export interface BattleAnswerResult {
  correct: boolean;
  /** Right with another word that fits, not the card's own: no card evidence. */
  synonym: boolean;
  typo: boolean;
  damage: number;
  /** Hearts the explorer lost (wrong answers only). */
  playerDamage: number;
  /** Right answers in a row after this one, and the damage multiplier it gave. */
  combo: number;
  multiplier: number;
  run: BattleRun;
}

/**
 * Answer the current question. `cursor` guards against a double submit: an
 * answer for a question that is no longer current is ignored, so one result
 * can never be scored twice.
 */
export async function answerBattle(
  runId: string,
  cursor: number,
  answer: string,
  hintUsed: boolean,
  today: string,
  db: PolyglotDB = getDB(),
): Promise<BattleAnswerResult | null> {
  return db.transaction("rw", [db.battleRuns, db.battleEvents, db.cardAttempts, db.reviewCards, db.mistakes, db.reviewLogs, db.vocabulary], async () => {
    const run = await db.battleRuns.get(runId);
    if (!run || run.status !== "in_progress" || run.cursor !== cursor) return null;
    const boss = bossById(run.bossId);
    const theme = boss && themeById(boss.themeId);
    const q = boss?.questions.find((x) => x.id === run.questionIds[cursor]);
    if (!boss || !theme || !q) return null;

    const verdict = judge(theme, q, answer);
    // A synonym that fits (Kai, 2026-12-08) hits like a right answer, but isn't recorded on the card below.
    const synonym = verdict === "synonym";
    const correct = verdict === "correct" || synonym;
    const turn = resolveTurn(run, boss, q, correct, hintUsed);
    const damage = turn.damage;
    const cardId = themeCardId(boss.themeId, q.answer);
    const phase = boss.phases.findIndex((p) => p.type === q.type);
    const event: BattleEvent = {
      id: newId(),
      battleRunId: run.id,
      languageId: run.languageId,
      questionId: q.id,
      cardId,
      phase,
      answer,
      answerCorrect: correct,
      hintUsed,
      damageDealt: damage,
      playerDamage: turn.playerDamage,
      comboAfter: turn.combo,
      createdAt: nowIso(),
    };
    await db.battleEvents.add(event);
    if (!synonym) await db.cardAttempts.add({
      id: newId(),
      cardId,
      languageId: run.languageId,
      date: today,
      activityType: "boss_battle",
      skill: skillForQuestion(q.type),
      isCorrect: correct,
      hintUsed,
      answerRevealed: false,
      questionId: q.id,
      answer,
      battleRunId: run.id,
      attemptedAt: event.createdAt,
    });
    await syncLeitnerDue(cardId, today, db);

    let next = applyTurn(run, boss, turn);
    // Rewards are settled here, once: the run is no longer in progress, so no later answer reaches this.
    if (next.status !== "in_progress") next = await finishBattle(next, boss, today, db);
    await db.battleRuns.put(next);
    return { correct, synonym, typo: verdict === "typo", damage, playerDamage: turn.playerDamage, combo: turn.combo, multiplier: turn.multiplier, run: next };
  });
}

/** Rewards and the way back to learning: wrong answers become mistakes and their cards come due today. */
async function finishBattle(run: BattleRun, boss: BossDef, today: string, db: PolyglotDB): Promise<BattleRun> {
  const earlierWins = await db.battleRuns.where("bossId").equals(boss.id).filter((r) => r.status === "victory" && r.id !== run.id).count();
  const exp = boss.rewardConfig.clearExp + (run.status === "victory" && earlierWins === 0 ? boss.rewardConfig.firstClearExp : 0);
  const theme = themeById(boss.themeId);
  const events = await db.battleEvents.where("battleRunId").equals(run.id).toArray();
  const missed = new Map<string, BattleEvent>();
  for (const e of events) if (!e.answerCorrect && !missed.has(e.cardId)) missed.set(e.cardId, e);
  for (const e of missed.values()) {
    const q = boss.questions.find((x) => x.id === e.questionId);
    const word = theme?.words.find((w) => themeCardId(boss.themeId, w.key) === e.cardId);
    if (!q || !word) continue;
    await saveMistake(
      {
        languageId: run.languageId,
        context: "boss",
        original: fillBlank(q.prompt, e.answer.trim() ? (q.type === "context_selection" ? (theme?.words.find((w) => w.key === e.answer)?.word ?? e.answer) : e.answer) : "…"),
        correction: fillBlank(q.prompt, word.word),
        explanation: `${word.word}：${word.meaning}`,
        category: "vocabulary",
      },
      today,
      db,
    );
    // syncLeitnerDue already brought the missed card forward to today.
  }
  return { ...run, earnedExp: exp, completedAt: nowIso() };
}

/** Starts a new battle against the same boss with the same deck (the retry after a defeat). */
export async function retryBattle(runId: string, today: string, db: PolyglotDB = getDB()): Promise<string | null> {
  const old = await db.battleRuns.get(runId);
  const boss = old && bossById(old.bossId);
  const deck = old?.deckId ? await db.decks.get(old.deckId) : undefined;
  if (!old || !boss || !deck) return null;
  // The same fight again: same boss, deck and skill.
  return startBattle(boss, deck, today, db, old.skill);
}

export async function abandonBattle(runId: string, db: PolyglotDB = getDB()) {
  await db.battleRuns.update(runId, { status: "abandoned", completedAt: nowIso() });
}

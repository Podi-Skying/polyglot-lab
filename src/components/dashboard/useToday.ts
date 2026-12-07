"use client";

import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { loadCore, todaysQueue, todaysWords } from "@/lib/core30";
import { useAppData } from "@/components/layout/AppProvider";
import type { Quest } from "@/components/dashboard/quest";
import type { LeitnerSummary, RealmInfo, SideQuest } from "@/components/dashboard/types";
import { hintText } from "@/components/dashboard/hintText";
import { bossById, DISCOVERY_BATCH, PLACEMENT_ROUND, REGIONS, SIN_GATE, themeById, TRAINING_ROUND } from "@/data/realms";
import { placedToday, placementQuest, sinStates } from "@/lib/cards/sins";
import { masteryMap } from "@/lib/cards/mastery";
import { regionState } from "@/lib/cards/region";
import { discoveryQueue } from "@/lib/cards/discovery";
import { playerProgress } from "@/lib/game/progress";
import { fmt, useI18n } from "@/i18n";
import { useNames } from "@/lib/names";
import { dueGrammar, grammarMastery, workshopNext } from "@/lib/japanese/progress";
import { GRAMMAR_POINTS, isGrammarCardId } from "@/data/japanese";
import { EG_POINTS, isEnglishGrammarId } from "@/data/englishGrammar";
import { dueEnglishGrammar, egLearned } from "@/lib/english/grammar";
import { useHallText } from "@/components/english/text";
import { useCefr } from "@/lib/cefr";
import { placementEstimate, recordsFor } from "@/lib/game/proficiency";
import { getDB } from "@/lib/db";
import { useActiveLang } from "@/lib/activeLang";
import { addDays, parseDateKey } from "@/lib/dates";
import { isRestDay } from "@/lib/scheduling/plan";
import { buildTaskHints } from "@/lib/review/hints";
import { baselineDB, retestDate } from "@/lib/baseline";
import { countEvidence, taskEvidence } from "@/lib/evidence/tasks";
import { nextStep } from "@/lib/evidence/start";

/**
 * Everything Today shows, computed once: the main quest, the side quests, each realm's state.
 * The home page renders it; the world map's bounty poster shows the same main quest.
 */
export function useToday() {
  const { t, locale } = useI18n();
  const N = useNames();
  const HG = useHallText();
  const { settings, languages, today } = useAppData();
  const cefr = useCefr();
  // Today shows only the language of the portal chosen in the sidebar.
  const lang = useActiveLang();
  const en = lang === "en";
  // The Core 30's daily practice lives in this browser's storage: how many words are left today.
  const [core, setCore] = useState<{ left: number; total: number } | null>(null);
  // The baseline retest (lib/baseline): due four weeks after the first result.
  const retestOn = useLiveQuery(async () => retestDate(await baselineDB().records.toArray(), addDays), []);
  useEffect(() => {
    const p = loadCore();
    setCore({ left: todaysQueue(p, today).length, total: todaysWords(p, today).ids.length });
  }, [today]);

  const data = useLiveQuery(async () => {
    const db = getDB();
    // All history is needed for EXP and the streak; today's slices are filtered below.
    const [tasks, allSessions, materials, units, cards, allLogs, allActivities, vocabulary, cardAttempts, battleRuns, decks, openMistakes] = await Promise.all([
      db.dailyTasks.where("date").equals(today).toArray(),
      db.studySessions.toArray(),
      db.materials.toArray(),
      db.learningUnits.toArray(),
      db.reviewCards.toArray(),
      db.reviewLogs.toArray(),
      db.learningActivities.toArray(),
      db.vocabulary.toArray(),
      db.cardAttempts.toArray(),
      db.battleRuns.toArray(),
      db.decks.toArray(),
      db.mistakes.filter((m) => !m.resolved).toArray(),
    ]);
    const isToday = (r: { date: string }) => r.date === today;
    return {
      tasks,
      materials,
      units,
      cards,
      allSessions,
      allLogs,
      allActivities,
      sessions: allSessions.filter(isToday),
      reviewLogs: allLogs.filter(isToday),
      activities: allActivities.filter(isToday),
      vocabulary,
      cardAttempts,
      battleRuns,
      decks,
      openMistakes,
      mastery: masteryMap(
        vocabulary,
        cardAttempts,
        allLogs.filter((l) => l.itemType === "vocabulary"),
      ),
    };
  }, [today]);

  const dateLabel = parseDateKey(today).toLocaleDateString(locale, {
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  if (!data) return null;

  const activeLanguages = languages.filter((l) => l.isActive);
  const activeIds = new Set(activeLanguages.filter((l) => l.code === lang).map((l) => l.id));
  const rest = isRestDay(today, settings) && data.tasks.length === 0;
  const hints = buildTaskHints(languages, data.materials, data.units, data.cards, today, settings.newUnitsPerDay);
  const counts = countEvidence(data.reviewLogs, data.activities, today, data.cardAttempts);
  const evidence = new Map(data.tasks.map((task) => [task.id, taskEvidence(task, data.sessions, counts)]));
  const next = nextStep(data.tasks, evidence, hints);
  // A word card nobody has answered yet goes to training first, not to the review queue's count.
  const due = data.cards.filter((c) => activeIds.has(c.languageId) && c.dueDate <= today && !(c.itemType === "vocabulary" && !data.mastery.get(c.itemId)?.attempts)).length;
  const hasCards = data.cards.some((c) => activeIds.has(c.languageId));
  const player = playerProgress(
    {
      sessions: data.allSessions,
      reviewLogs: data.allLogs,
      activities: data.allActivities,
      cardAttempts: data.cardAttempts,
      battleRuns: data.battleRuns,
    },
    activeLanguages.map((l) => l.id),
    today,
  );
  // A brand-new learner gets the normal main quest, not a "welcome back".
  const questState = player.streak.state === "new" && player.streak.totalDays === 0 ? "waiting" : player.streak.state;

  // The region quest (cards and boss) and the daily plan feed one main quest (spec §12.3).
  const region = REGIONS.find((r) => r.available && r.themeId && r.bossId)!;
  const theme = themeById(region.themeId!)!;
  const boss = bossById(region.bossId!)!;
  const dueIds = new Set(data.cards.filter((c) => c.itemType === "vocabulary" && c.dueDate <= today && data.mastery.get(c.itemId)?.attempts).map((c) => c.itemId));
  const rs = regionState(theme, boss, data, dueIds, today);
  const poolLeft = discoveryQueue(data.vocabulary).length;
  const G_BASE = en ? "Home base" : "據點";
  const Q = t.learn.quest;
  const planNext = next && next.hint.kind !== "cards" ? { href: next.href, label: `${Q.otherQuest}：${hintText(next.hint, t)}` } : undefined;
  const eyebrow: Quest["eyebrow"] = questState === "recover" ? "recover" : questState === "new" ? "welcome" : "main";
  const regionName = N.regionFull(region);
  const sins = sinStates(data, dueIds);
  const retest = placementQuest(sins, placedToday(data.vocabulary, data.cardAttempts, today));
  // The Japanese workshop joins the main quest when Japanese is an active language.
  const japanese = en ? undefined : activeLanguages.find((l) => l.code === "ja");
  const grammarNext = japanese ? workshopNext(data.cardAttempts.filter((a) => isGrammarCardId(a.cardId)), today) : null;
  // The Grammar Hall joins it when English is the active portal.
  const egAttempts = data.cardAttempts.filter((a) => isEnglishGrammarId(a.cardId));
  const english = en ? activeLanguages.find((l) => l.code === "en") : undefined;
  const egDue = english ? dueEnglishGrammar(egAttempts, today).length : 0;
  let quest: Quest | null = null;
  if (due > 0)
    quest = { eyebrow, kind: "review", count: due, title: fmt(Q.questRest, { n: due }), body: Q.questRestBody, href: "/review/?start=due", minutes: Math.max(2, Math.min(15, Math.ceil(due / 3))), exp: due * 5, secondary: planNext };
  // Due reviews on the Leitner schedule come before anything else, grammar cards included (spec §2D).
  else if (egDue > 0)
    quest = { eyebrow, kind: "review", count: egDue, regionName: HG.title, title: fmt(HG.questReview, { n: egDue }), body: HG.questReviewBody, href: "/english-grammar/play/?review=1", minutes: 5, exp: egDue * 3, secondary: planNext };
  else if (grammarNext?.kind === "review")
    quest = { eyebrow, kind: "review", count: grammarNext.due, regionName: t.grammar.region, title: fmt(t.grammar.questReview, { n: grammarNext.due }), body: t.grammar.questReviewBody, href: "/grammar/play/?review=1", minutes: 5, exp: grammarNext.due * 3, secondary: planNext };
  else if (en && retest)
    quest = {
      eyebrow, kind: "review", count: Math.min(PLACEMENT_ROUND, retest.left),
      regionName: `${N.sin(retest.sin)} · ${retest.sin.character}`,
      title: fmt(Q.questRetest, { sin: N.sin(retest.sin), n: Math.min(PLACEMENT_ROUND, retest.left) }),
      body: fmt(Q.questRetestBody, { n: retest.pending }),
      href: `/train/?theme=${retest.sin.id}&retest=1`,
      minutes: 5,
      exp: Math.min(PLACEMENT_ROUND, retest.left) * 3,
      secondary: planNext,
    };
  else if (en && rs.recommended === "training" && (rs.weak.length > 0 || rs.belowSkilled.length > 0))
    quest = {
      eyebrow, kind: "learn", count: Math.min(TRAINING_ROUND, rs.weak.length || rs.belowSkilled.length),
      regionName,
      title: fmt(Q.questTrain, { theme: N.theme(theme), n: Math.min(TRAINING_ROUND, (rs.weak.length || rs.belowSkilled.length)) }),
      body: fmt(Q.questTrainBody, { boss: N.boss(boss) }),
      href: `/train/?theme=${theme.id}`,
      minutes: 5,
      // Recall +3 and a sentence +5 for each card in the round.
      exp: Math.min(TRAINING_ROUND, rs.weak.length || rs.belowSkilled.length) * 8,
      secondary: planNext,
    };
  else if (en && rs.recommended === "discovery" && rs.undiscovered > 0)
    quest = { eyebrow, kind: "learn", count: Math.min(DISCOVERY_BATCH, rs.undiscovered), regionName, title: fmt(Q.questDiscover, { theme: N.theme(theme), n: Math.min(DISCOVERY_BATCH, rs.undiscovered) }), body: Q.questDiscoverBody, href: "/", minutes: 3, exp: Math.min(DISCOVERY_BATCH, rs.undiscovered) * 5, secondary: planNext };
  else if (en && rs.gate.open && !rs.cleared)
    quest = { eyebrow, kind: "boss", count: undefined, regionName, title: fmt(Q.questGate, { boss: N.boss(boss) }), body: Q.questGateBody, href: `/boss/?id=${boss.id}`, minutes: 8, exp: 20, secondary: planNext };
  // The tutorial region is done: Discovery at the home base deals the IELTS pool next.
  else if (en && poolLeft > 0)
    quest = { eyebrow, kind: "learn", count: Math.min(DISCOVERY_BATCH, poolLeft), regionName: G_BASE, title: fmt(Q.questDiscover, { theme: "IELTS", n: Math.min(DISCOVERY_BATCH, poolLeft) }), body: Q.questDiscoverBody, href: "/", minutes: 3, exp: Math.min(DISCOVERY_BATCH, poolLeft) * 5, secondary: planNext };
  else if (grammarNext?.kind === "chapter")
    quest = { eyebrow, kind: "learn", count: undefined, regionName: t.grammar.region, title: fmt(t.grammar.questChapter, { chapter: N.en ? grammarNext.chapter.nameEn : grammarNext.chapter.name }), body: N.en ? grammarNext.chapter.loreEn : grammarNext.chapter.lore, href: `/grammar/play/?chapter=${grammarNext.chapter.id}`, minutes: 5, exp: 15, secondary: planNext };
  else if (next) quest = { eyebrow, kind: "learn", title: hintText(next.hint, t), body: Q.mainBody, href: next.href, minutes: 5, exp: 10 };

  // Each language world: level by source, and its Leitner state from the same rows the quest uses.
  const H = t.learn.home;
  const grammarAttempts = data.cardAttempts.filter((a) => isGrammarCardId(a.cardId));
  const grammarDue = japanese ? dueGrammar(grammarAttempts, today).length : 0;
  const leitnerFor = (languageId: string): LeitnerSummary => {
    const ms = data.vocabulary.filter((v) => v.languageId === languageId).map((v) => data.mastery.get(v.id));
    const placed = ms.filter((m) => m && !m.needsPlacement && m.attempts > 0);
    const vocabDue = data.cards.filter((c) => c.languageId === languageId && c.dueDate <= today && !(c.itemType === "vocabulary" && !data.mastery.get(c.itemId)?.attempts)).length;
    return {
      due: vocabDue + (languageId === "lang-ja" ? grammarDue : 0) + (languageId === "lang-en" ? egDue : 0),
      pending: ms.filter((m) => m?.needsPlacement).length,
      boxes: [1, 2, 3, 4, 5, 6, 7].map((l) => placed.filter((m) => m!.level === l).length),
    };
  };
  const grammarStates = grammarMastery(grammarAttempts);
  const realms: RealmInfo[] = [
    {
      lang: "en",
      href: "/",
      self: recordsFor(settings, "lang-en", "self").at(-1),
      exams: recordsFor(settings, "lang-en", "official"),
      placement: placementEstimate(data.vocabulary.filter((v) => v.languageId === "lang-en"), data.cardAttempts, cefr),
      leitner: leitnerFor("lang-en"),
      workshop: { grammarDone: egLearned(egAttempts).size, grammarTotal: EG_POINTS.length, grammarHref: "/english-grammar/" },
    },
    {
      lang: "ja",
      href: "/grammar/",
      self: recordsFor(settings, "lang-ja", "self").at(-1),
      exams: recordsFor(settings, "lang-ja", "official"),
      leitner: leitnerFor("lang-ja"),
      workshop: {
        grammarDone: [...grammarStates.values()].filter((m) => m.attempts > 0).length,
        grammarTotal: GRAMMAR_POINTS.length,
        grammarHref: "/grammar/",
        vocab: data.vocabulary.filter((v) => v.languageId === "lang-ja").length,
        vocabHref: "/grammar/words/",
        kana: true,
      },
    },
  ];

  // The next goal on the way to a boss (the full region list lives on the world map).
  const gateReq = (key: string) => rs.gate.requirements.find((r) => r.key === key);
  const collectReq = gateReq("collect");
  const trainedReq = gateReq("trained");
  const sinNext = sins.find((x) => x.cards.length > 0 && !x.gate.open);
  const nextGoal = !rs.cleared
    ? rs.gate.open
      ? { label: fmt(H.nextBoss, { boss: N.boss(boss) }), href: `/boss/?id=${boss.id}` }
      : collectReq && !collectReq.met
        ? { label: fmt(H.nextCollect, { region: regionName, have: collectReq.have, need: collectReq.need }), href: "/" }
        : { label: fmt(H.nextTrain, { region: regionName, have: trainedReq?.have ?? 0, need: trainedReq?.need ?? 0 }), href: `/train/?theme=${theme.id}` }
    : sinNext
      ? sinNext.gate.collect < SIN_GATE.collect
        ? { label: fmt(H.nextCollect, { region: N.sin(sinNext.sin), have: sinNext.gate.collect, need: SIN_GATE.collect }), href: "/" }
        : { label: fmt(H.nextTrain, { region: N.sin(sinNext.sin), have: sinNext.gate.atLevel, need: SIN_GATE.atLevel }), href: `/train/?theme=${sinNext.sin.id}` }
      : { label: H.nextDone, href: "/" };

  // Side quests: up to two small ways in beside the main one (the Core 30, grammar, sleeping cards, the boss gate).
  const side: SideQuest[] = [];
  if (en && core && core.left > 0)
    side.push({
      kind: "core",
      title: locale === "en" ? "The Core 30" : "英文核心 30 字",
      detail: locale === "en" ? `${core.left} of today's ${core.total} words left` : `今天還有 ${core.left} / ${core.total} 字`,
      href: "/core/",
    });
  if (en) {
    const done = egLearned(egAttempts).size;
    if (egDue > 0) side.push({ kind: "grammar", title: HG.title, detail: fmt(H.sideGrammarDue, { n: egDue }), href: "/english-grammar/play/?review=1" });
    else if (done < EG_POINTS.length) side.push({ kind: "grammar", title: HG.title, detail: fmt(H.sideGrammarNext, { done, total: EG_POINTS.length }), href: "/english-grammar/" });
  } else if (japanese) {
    const done = [...grammarStates.values()].filter((m) => m.attempts > 0).length;
    if (grammarDue > 0) side.push({ kind: "grammar", title: H.sideGrammar, detail: fmt(H.sideGrammarDue, { n: grammarDue }), href: "/grammar/play/?review=1" });
    else if (done < GRAMMAR_POINTS.length) side.push({ kind: "grammar", title: H.sideGrammar, detail: fmt(H.sideGrammarNext, { done, total: GRAMMAR_POINTS.length }), href: "/grammar/" });
  }
  const sleeping = sins.reduce((sum, x) => sum + x.pending, 0);
  if (en && sleeping > 0)
    side.push({
      kind: "sleep",
      title: fmt(H.sideSleeping, { n: sleeping }),
      detail: retest ? fmt(H.sideWake, { n: Math.min(PLACEMENT_ROUND, retest.left) }) : H.sideWakeTomorrow,
      href: retest ? `/train/?theme=${retest.sin.id}&retest=1` : "/collection/",
    });
  if (en && !rs.cleared)
    side.push({
      kind: "boss",
      title: H.sideBoss,
      detail: rs.gate.open
        ? H.sideBossOpen
        : collectReq && !collectReq.met
          ? fmt(H.sideBossCollect, { n: collectReq.need - collectReq.have })
          : fmt(H.sideBossTrain, { n: Math.max(0, (trainedReq?.need ?? 0) - (trainedReq?.have ?? 0)) }),
      href: rs.gate.open ? `/boss/?id=${boss.id}` : nextGoal.href,
    });
  // The main quest is not repeated as a side quest.
  // The retest day comes first, and isn't folded away by the daily time budget.
  if (retestOn && retestOn <= today)
    side.unshift({ kind: "retest", title: locale === "en" ? "Retest day" : "今天是重測日", detail: locale === "en" ? "Take the baseline test again: listening, reading, speaking" : "再做一次基準測試：聽力、閱讀、口說", href: "/baseline/" });
  let sideQuests = side.filter((x) => x.href !== quest?.href).slice(0, 2);
  // The daily time budget (settings.stopAtTarget): once today's study time reaches the target, nothing
  // more is offered today.
  const usedMinutes = Math.round(data.sessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0));
  const targetMinutes = settings.dailyTargetMinutes;
  const timeUp = settings.stopAtTarget !== false && targetMinutes > 0 && usedMinutes >= targetMinutes;
  if (timeUp) {
    quest = null;
    sideQuests = sideQuests.filter((x) => x.kind === "retest");
  }
  // For the rest state: what comes due tomorrow.
  const tomorrow = addDays(today, 1);
  const tomorrowDue = data.cards.filter((c) => activeIds.has(c.languageId) && c.dueDate > today && c.dueDate <= tomorrow && !(c.itemType === "vocabulary" && !data.mastery.get(c.itemId)?.attempts)).length;

  return { data, dateLabel, H, player, rest, realms, quest, hints, hasCards, sideQuests, tomorrowDue, nextGoal, activeLanguages, en, lang, settings, today, usedMinutes, targetMinutes, timeUp, retestOn: retestOn ?? null };
}

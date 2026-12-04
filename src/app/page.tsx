"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Coffee, Languages as LanguagesIcon } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { Card, Disclosure } from "@/components/ui";
import { Menu } from "@/components/ui/Menu";
import { TaskList } from "@/components/dashboard/TaskList";
import { TodayProgress } from "@/components/dashboard/TodayProgress";
import { type Quest } from "@/components/dashboard/Adventure";
import { Loading } from "@/components/ui/Loading";
import { HomeHeader, RealmCard, WorldProgress, type LeitnerSummary, type RealmInfo, type SideQuest, type WorldRow } from "@/components/dashboard/Realms";
import { StudyLog } from "@/components/dashboard/StudyLog";
import { hintText } from "@/components/dashboard/hintText";
import { bossById, DISCOVERY_BATCH, PLACEMENT_ROUND, REGIONS, SIN_GATE, themeById, TRAINING_ROUND } from "@/data/realms";
import { placedToday, placementQuest, sinStates } from "@/lib/cards/sins";
import { masteryMap } from "@/lib/cards/mastery";
import { regionState } from "@/lib/cards/region";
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
import { regenerateDailyPlan } from "@/lib/db/actions";
import { addDays, parseDateKey } from "@/lib/dates";
import { isRestDay } from "@/lib/scheduling/plan";
import { buildTaskHints } from "@/lib/review/hints";
import { countEvidence, taskEvidence } from "@/lib/evidence/tasks";
import { nextStep, quickHref } from "@/lib/evidence/start";

/**
 * Today answers one question: what should I do now? One primary action, a
 * review prompt only when something is due, a one-line progress, and the tasks.
 * Weekly charts and the study log live on the Progress page.
 */
export default function DashboardPage() {
  const { t, locale } = useI18n();
  const N = useNames();
  const HG = useHallText();
  const { settings, languages, today } = useAppData();
  const cefr = useCefr();
  // Today shows only the language of the portal chosen in the sidebar.
  const lang = useActiveLang();
  const en = lang === "en";
  // "⋯ → Log extra study" opens the plan with the log form (/?log=1).
  const [logOpen, setLogOpen] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("log")) setLogOpen(true);
  }, []);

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

  if (!data) return <Loading label={t.loading} rows={3} />;

  const activeLanguages = languages.filter((l) => l.isActive);
  const activeIds = new Set(activeLanguages.filter((l) => l.code === lang).map((l) => l.id));
  const rest = isRestDay(today, settings) && data.tasks.length === 0;
  const hints = buildTaskHints(languages, data.materials, data.units, data.cards, today, settings.newUnitsPerDay);
  const counts = countEvidence(data.reviewLogs, data.activities, today, data.cardAttempts);
  const evidence = new Map(data.tasks.map((task) => [task.id, taskEvidence(task, data.sessions, counts)]));
  const planned = data.tasks.filter((x) => x.status !== "skipped");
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
  const verified = planned.filter((x) => evidence.get(x.id)?.state === "verified").length;
  const goal = planned.reduce((sum, x) => sum + x.plannedMinutes, 0);

  // The region quest (cards and boss) and the daily plan feed one main quest (spec §12.3).
  const region = REGIONS.find((r) => r.available && r.themeId && r.bossId)!;
  const theme = themeById(region.themeId!)!;
  const boss = bossById(region.bossId!)!;
  const dueIds = new Set(data.cards.filter((c) => c.itemType === "vocabulary" && c.dueDate <= today && data.mastery.get(c.itemId)?.attempts).map((c) => c.itemId));
  const rs = regionState(theme, boss, data, dueIds, today);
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
    quest = { eyebrow, kind: "learn", count: Math.min(DISCOVERY_BATCH, rs.undiscovered), regionName, title: fmt(Q.questDiscover, { theme: N.theme(theme), n: Math.min(DISCOVERY_BATCH, rs.undiscovered) }), body: Q.questDiscoverBody, href: "/world/", minutes: 3, exp: Math.min(DISCOVERY_BATCH, rs.undiscovered) * 5, secondary: planNext };
  else if (en && rs.gate.open && !rs.cleared)
    quest = { eyebrow, kind: "boss", count: undefined, regionName, title: fmt(Q.questGate, { boss: N.boss(boss) }), body: Q.questGateBody, href: `/boss/?id=${boss.id}`, minutes: 8, exp: 20, secondary: planNext };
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
      href: "/world/",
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

  // World progress: the tutorial region with its boss, then the seven sins (their bosses are still being made).
  const gateReq = (key: string) => rs.gate.requirements.find((r) => r.key === key);
  const collectReq = gateReq("collect");
  const trainedReq = gateReq("trained");
  const worldRows: WorldRow[] = [
    {
      key: region.id,
      name: regionName,
      cards: rs.cards.length,
      explored: rs.cards.length > 0,
      boss: rs.cleared ? "cleared" : rs.gate.open ? "open" : "locked",
      progress: rs.cleared ? undefined : [collectReq, trainedReq].filter(Boolean).map((r) => `${r!.have}/${r!.need}`).join(" · "),
      href: rs.gate.open ? `/boss/?id=${boss.id}` : "/world/",
    },
    ...sins.map((x) => ({
      key: x.sin.id,
      name: `${N.sin(x.sin)} · ${x.sin.character}`,
      sin: x.sin,
      cards: x.cards.length,
      explored: x.cards.length > 0,
      boss: "notBuilt" as const,
      progress: x.cards.length ? `Lv.${SIN_GATE.level}+ ${x.gate.atLevel}/${SIN_GATE.atLevel}` : undefined,
      href: x.cards.length ? `/train/?theme=${x.sin.id}` : "/world/",
    })),
  ];
  const sinNext = sins.find((x) => x.cards.length > 0 && !x.gate.open);
  const nextGoal = !rs.cleared
    ? rs.gate.open
      ? { label: fmt(H.nextBoss, { boss: N.boss(boss) }), href: `/boss/?id=${boss.id}` }
      : collectReq && !collectReq.met
        ? { label: fmt(H.nextCollect, { region: regionName, have: collectReq.have, need: collectReq.need }), href: "/world/" }
        : { label: fmt(H.nextTrain, { region: regionName, have: trainedReq?.have ?? 0, need: trainedReq?.need ?? 0 }), href: `/train/?theme=${theme.id}` }
    : sinNext
      ? sinNext.gate.collect < SIN_GATE.collect
        ? { label: fmt(H.nextCollect, { region: N.sin(sinNext.sin), have: sinNext.gate.collect, need: SIN_GATE.collect }), href: "/world/" }
        : { label: fmt(H.nextTrain, { region: N.sin(sinNext.sin), have: sinNext.gate.atLevel, need: SIN_GATE.atLevel }), href: `/train/?theme=${sinNext.sin.id}` }
      : { label: H.nextDone, href: "/world/" };
  const collected = data.vocabulary.filter((v) => v.languageId === "lang-en").length;

  // Side quests: up to three small ways in beside the main one (grammar, sleeping cards, the boss gate).
  const side: SideQuest[] = [];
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
  const sideQuests = side.filter((x) => x.href !== quest?.href).slice(0, 3);
  // For the rest state: what comes due tomorrow.
  const tomorrow = addDays(today, 1);
  const tomorrowDue = data.cards.filter((c) => activeIds.has(c.languageId) && c.dueDate > today && c.dueDate <= tomorrow && !(c.itemType === "vocabulary" && !data.mastery.get(c.itemId)?.attempts)).length;
  const menu = (
    <Menu
      label={t.learn.today.pageMenu}
      items={[
        { label: t.dashboard.regenerate, onSelect: () => void regenerateDailyPlan(today) },
        { label: t.dashboard.logExtra, onSelect: () => {
          setLogOpen(true);
          requestAnimationFrame(() => document.getElementById("study-log")?.scrollIntoView({ block: "start" }));
        } },
      ]}
    />
  );

  if (activeLanguages.length === 0)
    return (
      <div className="mx-auto max-w-2xl">
        <EmptyState
          icon={<LanguagesIcon className="size-6" aria-hidden />}
          title={t.dashboard.noLanguagesTitle}
          body={t.dashboard.noLanguagesBody}
          action={
            <Link href="/languages/" className="text-sm font-medium text-primary hover:underline">
              {t.dashboard.goLanguages}
            </Link>
          }
        />
      </div>
    );

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="sr-only">
        {t.nav.explore} · {dateLabel}
      </h1>
      <HomeHeader player={player} name={settings.characterName?.trim() || H.defaultName} menu={menu} />
      {rest && (
        <div className="mt-4">
          <EmptyState icon={<Coffee className="size-6" aria-hidden />} title={t.dashboard.restDayTitle} body={t.dashboard.restDayBody} />
        </div>
      )}
      {/* The world of the portal chosen in the sidebar: its level by source and its review state. */}
      <div className="mt-5">
        {realms.filter((r) => r.lang === lang).map((r) => (
          <RealmCard key={r.lang} realm={r} quest={quest} quickHref={quickHref(hasCards, hints)} side={sideQuests} todayExp={player.today.total} today={today} tomorrowDue={tomorrowDue} />
        ))}
      </div>
      {en && (
        <div className="mt-5">
          <WorldProgress rows={worldRows} collected={collected} next={sideQuests.some((x) => x.kind === "boss") ? undefined : nextGoal} />
        </div>
      )}
      {/* The full plan and the extra-study log stay one tap away, not the first thing a procrastinator sees. */}
      <div className="mt-5">
        <Disclosure key={logOpen ? "open" : "closed"} open={logOpen} title={`${fmt(Q.fullPlan, { n: goal })} · ${verified}/${planned.length}`}>
          <div className="space-y-4">
            <TodayProgress goal={goal} sessions={data.sessions} verified={verified} total={planned.length} />
            <TaskList tasks={data.tasks} languages={languages} hints={hints} evidence={evidence} />
            <div id="study-log" className="scroll-mt-20">
              <StudyLog sessions={data.sessions} languages={languages} date={today} />
            </div>
          </div>
        </Disclosure>
      </div>
    </div>
  );
}

function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <Card className="flex flex-col items-center py-10 text-center">
      <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">{icon}</div>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </Card>
  );
}

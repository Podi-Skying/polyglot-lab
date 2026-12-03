"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Coffee, Languages as LanguagesIcon } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { Card, Disclosure } from "@/components/ui";
import { Menu } from "@/components/ui/Menu";
import { TaskList } from "@/components/dashboard/TaskList";
import { TodayProgress } from "@/components/dashboard/TodayProgress";
import { BossPanel, Hero, QuestCard, RecentCards, StatusBar, TodayTile, WorldMini, type Quest } from "@/components/dashboard/Adventure";
import { hintText } from "@/components/dashboard/hintText";
import { bossById, DISCOVERY_BATCH, PLACEMENT_ROUND, REGIONS, themeById, TRAINING_ROUND } from "@/data/realms";
import { placedToday, placementQuest, sinStates } from "@/lib/cards/sins";
import { masteryMap } from "@/lib/cards/mastery";
import { regionState } from "@/lib/cards/region";
import { playerProgress } from "@/lib/game/progress";
import { fmt, useI18n } from "@/i18n";
import { useNames } from "@/lib/names";
import { workshopNext } from "@/lib/japanese/progress";
import { isGrammarCardId } from "@/data/japanese";
import { getDB } from "@/lib/db";
import { regenerateDailyPlan } from "@/lib/db/actions";
import { parseDateKey } from "@/lib/dates";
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
  const { settings, languages, today } = useAppData();
  const router = useRouter();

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

  // The scene is in the first HTML, so the painting starts loading before the data is read.
  if (!data)
    return (
      <div aria-busy="true">
        <p className="sr-only">{t.loading}</p>
        <div className="h-12" aria-hidden />
        <div className="mt-5 grid gap-6 min-[1400px]:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
          <div className="@container min-w-0">
            <Hero />
          </div>
        </div>
      </div>
    );

  const activeLanguages = languages.filter((l) => l.isActive);
  const activeIds = new Set(activeLanguages.map((l) => l.id));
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
  const japanese = activeLanguages.find((l) => l.code === "ja");
  const grammarNext = japanese ? workshopNext(data.cardAttempts.filter((a) => isGrammarCardId(a.cardId)), today) : null;
  let quest: Quest | null = null;
  if (due > 0)
    quest = { eyebrow, title: fmt(Q.questRest, { n: due }), body: Q.questRestBody, href: "/review/?start=due", minutes: Math.max(2, Math.min(15, Math.ceil(due / 3))), exp: due * 5, secondary: planNext };
  else if (retest)
    quest = {
      eyebrow,
      regionName: `${N.sin(retest.sin)} · ${retest.sin.character}`,
      title: fmt(Q.questRetest, { sin: N.sin(retest.sin), n: Math.min(PLACEMENT_ROUND, retest.left) }),
      body: fmt(Q.questRetestBody, { n: retest.pending }),
      href: `/train/?theme=${retest.sin.id}&retest=1`,
      minutes: 5,
      exp: Math.min(PLACEMENT_ROUND, retest.left) * 3,
      secondary: planNext,
    };
  else if (grammarNext?.kind === "review")
    quest = { eyebrow, regionName: t.grammar.region, title: fmt(t.grammar.questReview, { n: grammarNext.due }), body: t.grammar.questReviewBody, href: "/grammar/play/?review=1", minutes: 5, exp: grammarNext.due * 3, secondary: planNext };
  else if (rs.recommended === "training" && (rs.weak.length > 0 || rs.belowSkilled.length > 0))
    quest = {
      eyebrow,
      regionName,
      title: fmt(Q.questTrain, { theme: N.theme(theme), n: Math.min(TRAINING_ROUND, (rs.weak.length || rs.belowSkilled.length)) }),
      body: fmt(Q.questTrainBody, { boss: N.boss(boss) }),
      href: `/train/?theme=${theme.id}`,
      minutes: 5,
      // Recall +3 and a sentence +5 for each card in the round.
      exp: Math.min(TRAINING_ROUND, rs.weak.length || rs.belowSkilled.length) * 8,
      secondary: planNext,
    };
  else if (rs.recommended === "discovery" && rs.undiscovered > 0)
    quest = { eyebrow, regionName, title: fmt(Q.questDiscover, { theme: N.theme(theme), n: Math.min(DISCOVERY_BATCH, rs.undiscovered) }), body: Q.questDiscoverBody, href: "/world/", minutes: 3, exp: Math.min(DISCOVERY_BATCH, rs.undiscovered) * 5, secondary: planNext };
  else if (rs.gate.open && !rs.cleared)
    quest = { eyebrow, regionName, title: fmt(Q.questGate, { boss: N.boss(boss) }), body: Q.questGateBody, href: `/boss/?id=${boss.id}`, minutes: 8, exp: 20, secondary: planNext };
  else if (grammarNext?.kind === "chapter")
    quest = { eyebrow, regionName: t.grammar.region, title: fmt(t.grammar.questChapter, { chapter: N.en ? grammarNext.chapter.nameEn : grammarNext.chapter.name }), body: N.en ? grammarNext.chapter.loreEn : grammarNext.chapter.lore, href: `/grammar/play/?chapter=${grammarNext.chapter.id}`, minutes: 5, exp: 15, secondary: planNext };
  else if (next) quest = { eyebrow, title: hintText(next.hint, t), body: Q.mainBody, href: next.href, minutes: 5, exp: 10 };

  const recent = [...data.vocabulary]
    .sort((a, b) => (data.mastery.get(b.id)?.lastPractisedAt ?? b.createdAt).localeCompare(data.mastery.get(a.id)?.lastPractisedAt ?? a.createdAt))
    .slice(0, 4);
  const menu = (
    <Menu
      label={t.learn.today.pageMenu}
      items={[
        { label: t.dashboard.regenerate, onSelect: () => void regenerateDailyPlan(today) },
        { label: t.dashboard.logExtra, onSelect: () => router.push("/stats/?log=1") },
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
    <div>
      <p className="sr-only">{dateLabel}</p>
      <StatusBar player={player} languages={activeLanguages} menu={menu} />
      {rest && (
        <div className="mt-4">
          <EmptyState icon={<Coffee className="size-6" aria-hidden />} title={t.dashboard.restDayTitle} body={t.dashboard.restDayBody} />
        </div>
      )}
      <div className="mt-5 grid gap-6 min-[1400px]:grid-cols-[minmax(0,1fr)_minmax(22rem,28rem)]">
        <div className="@container min-w-0">
          <Hero />
          {/* The quest card overlaps the bottom of the scene, as on the design board. */}
          <div className="relative z-10 -mt-12 sm:mx-4 sm:-mt-16">
            <QuestCard quest={quest} quickHref={quickHref(hasCards, hints)} />
          </div>
          <div className="mt-6 grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_11rem]">
            <RecentCards cards={recent} mastery={data.mastery} />
            <div className="@2xl:pt-10">
              <TodayTile verified={verified} total={planned.length} due={due} />
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-6 md:max-[1399px]:grid md:max-[1399px]:grid-cols-2 md:max-[1399px]:items-start md:max-[1399px]:gap-6 md:max-[1399px]:space-y-0">
          <WorldMini sins={sins} cleared={new Set(data.battleRuns.filter((r) => r.status === "victory").map((r) => r.bossId))} />
          <BossPanel boss={boss} theme={theme} region={rs} />
        </div>
      </div>
      <div className="mt-5 space-y-3">
        {/* The full plan is still here, just not the first thing a procrastinator sees. */}
        <Disclosure title={fmt(Q.fullPlan, { n: goal })}>
          <div className="space-y-4">
            <TodayProgress goal={goal} sessions={data.sessions} verified={verified} total={planned.length} />
            <TaskList tasks={data.tasks} languages={languages} hints={hints} evidence={evidence} />
          </div>
        </Disclosure>
        <Disclosure title={Q.howExp}>
          <p className="text-sm text-muted">{Q.howExpBody}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {Q.rules.map((r) => (
              <li key={r}>· {r}</li>
            ))}
          </ul>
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

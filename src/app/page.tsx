"use client";

import Link from "next/link";
import { Coffee, Languages as LanguagesIcon } from "lucide-react";
import { Card } from "@/components/ui";
import { Loading } from "@/components/ui/Loading";
import { HomeHeader, NextGoal, RealmCard } from "@/components/dashboard/Realms";
import { useToday } from "@/components/dashboard/useToday";
import { useI18n } from "@/i18n";
import { quickHref } from "@/lib/evidence/start";

/**
 * Today answers one question: what should I do now? One primary action, a
 * review prompt only when something is due, a one-line progress, and the tasks.
 * Weekly charts and the study log live on the Progress page.
 */
export default function DashboardPage() {
  const { t } = useI18n();
  const m = useToday();
  if (!m) return <Loading label={t.loading} rows={3} />;
  const { dateLabel, H, player, rest, realms, quest, hints, hasCards, sideQuests, tomorrowDue, nextGoal, activeLanguages, en, lang, settings, today } = m;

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
      <HomeHeader player={player} name={settings.characterName?.trim() || H.defaultName} />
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
      {en && !sideQuests.some((x) => x.kind === "boss") && (
        <div className="mt-4">
          <NextGoal label={nextGoal.label} href={nextGoal.href} />
        </div>
      )}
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

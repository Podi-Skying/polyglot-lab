"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Volume2, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { MASTERY_STAGES, type MasteryStage, type Vocabulary } from "@/types";
import { THEMES } from "@/data/realms";
import type { CardMastery } from "@/lib/cards/mastery";
import { CardTile, GameSwitch, Meter, RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { StageSigil } from "@/components/game/Art";
import { useGameData } from "@/components/game/useGameData";
import { useSpeech } from "@/hooks/useSpeech";

export default function CollectionPage() {
  const { t } = useI18n();
  const G = t.learn.game;
  const { data, dueIds } = useGameData();
  const [theme, setTheme] = useState<string>("all");
  const [stage, setStage] = useState<MasteryStage | "all">("all");
  const [open, setOpen] = useState<string | null>(null);

  if (!data) return <RealmFrame>{t.loading}</RealmFrame>;

  const themed = theme === "all" ? data.vocabulary : theme === "other" ? data.vocabulary.filter((v) => !v.themeIds?.length) : data.vocabulary.filter((v) => v.themeIds?.includes(theme));
  const cards = themed
    .filter((v) => stage === "all" || (data.mastery.get(v.id)?.stage ?? "encountered") === stage)
    .sort((a, b) => a.word.localeCompare(b.word));
  const counts = Object.fromEntries(MASTERY_STAGES.map((s) => [s, themed.filter((v) => (data.mastery.get(v.id)?.stage ?? "encountered") === s).length]));
  const opened = open ? data.vocabulary.find((v) => v.id === open) : undefined;
  const hasOther = data.vocabulary.some((v) => !v.themeIds?.length);

  return (
    <RealmFrame>
      <GameSwitch current="collection" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{G.collectionTitle}</h1>
          <p className="mt-1 text-sm text-muted">{fmt(G.cards, { n: data.vocabulary.length })}</p>
        </div>
        {data.vocabulary.length > 0 && (
          <Link href={`/train/${theme !== "all" && theme !== "other" ? `?theme=${theme}` : ""}`} className={realmPrimary}>
            {G.train}
          </Link>
        )}
      </div>

      {data.vocabulary.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-black/25 p-6 text-center">
          <p className="text-sm text-muted">{G.emptyCollection}</p>
          <Link href="/world/" className={`${realmPrimary} mt-4`}>
            {G.goWorld}
          </Link>
        </div>
      ) : (
        <>
          {(THEMES.length > 0 || hasOther) && (
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={G.region}>
              {[{ id: "all", name: G.filterAll }, ...THEMES.map((x) => ({ id: x.id, name: x.name })), ...(hasOther ? [{ id: "other", name: t.nav.library }] : [])].map((x) => (
                <Chip key={x.id} active={theme === x.id} onClick={() => setTheme(x.id)}>
                  {x.name}
                </Chip>
              ))}
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={G.abilities}>
            <Chip active={stage === "all"} onClick={() => setStage("all")}>
              {G.filterAll}
            </Chip>
            {MASTERY_STAGES.map((s) => (
              <Chip key={s} active={stage === s} onClick={() => setStage(s)}>
                <StageSigil stage={s} className="size-4" />
                {G.stages[s]} <span className="tabular-nums text-muted">{counts[s]}</span>
              </Chip>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {cards.map((c) => (
              <CardTile key={c.id} card={c} mastery={data.mastery.get(c.id)} due={dueIds.has(c.id)} onClick={() => setOpen(c.id)} compact />
            ))}
          </div>
        </>
      )}

      {opened && (
        <CardDetail
          card={opened}
          mastery={data.mastery.get(opened.id)}
          nextReview={data.reviewCards.find((r) => r.itemId === opened.id)?.dueDate}
          onClose={() => setOpen(null)}
        />
      )}
    </RealmFrame>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-transform duration-100 active:scale-[0.97] ${
        active ? "border-[var(--primary)]/70 bg-[var(--primary)]/10 text-text" : "border-white/10 text-muted hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

function CardDetail({ card, mastery, nextReview, onClose }: { card: Vocabulary; mastery?: CardMastery; nextReview?: string; onClose: () => void }) {
  const { t } = useI18n();
  const G = t.learn.game;
  const { canSpeak, speak } = useSpeech();
  const stage = mastery?.stage ?? "encountered";
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  const s = mastery?.scores;
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={card.word}
        className="realm realm-rise max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 p-6 sm:max-w-md sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <StageSigil stage={stage} className="size-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              {card.word}
              {canSpeak && (
                <button type="button" onClick={() => speak(card.word)} aria-label={G.speak} className="rounded-full p-1.5 text-[var(--primary)] hover:bg-white/5">
                  <Volume2 className="size-5" aria-hidden />
                </button>
              )}
            </h2>
            <p className="text-muted">
              {card.partOfSpeech && <span className="mr-1">{card.partOfSpeech}</span>}
              {card.translation}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.learn.common.close} className="rounded-full p-2 text-muted hover:bg-white/5">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <p className="mt-4">
          <StageLabel stage={stage} /> <span className="text-xs text-muted">· {G.stageHints[stage]}</span>
        </p>

        {card.exampleSentence && (
          <div className="mt-4 rounded-xl bg-black/25 p-3 text-sm">
            <p className="text-xs text-muted">{G.example}</p>
            <p className="mt-1">{card.exampleSentence}</p>
            {card.exampleTranslation && <p className="mt-0.5 text-muted">{card.exampleTranslation}</p>}
          </div>
        )}

        <div className="mt-5 space-y-3">
          <p className="text-sm font-medium">{G.abilities}</p>
          {(["recognition", "recall", "listening", "application", "retention"] as const).map((k) => (
            <Meter key={k} label={G.skills[k]} value={s?.[k] ?? 0} tone={k === "retention" ? "var(--gold)" : "var(--primary)"} />
          ))}
          <p className="text-xs text-muted">
            {fmt(G.evidence, { n: mastery?.attempts ?? 0, r: mastery?.successfulRecallCount ?? 0, d: mastery?.successfulDelayedRecallCount ?? 0 })}
            {nextReview && <> · {fmt(G.nextReviewOn, { date: nextReview })}</>}
          </p>
        </div>

        <Link href={`/train/?card=${encodeURIComponent(card.id)}`} className={`${realmSecondary} mt-5 w-full`}>
          {G.train}
        </Link>
      </div>
    </div>
  );
}

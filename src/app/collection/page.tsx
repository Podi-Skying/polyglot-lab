"use client";

import { glossOf, isEnglishCard } from "@/lib/cards/gloss";
import { Loading } from "@/components/ui/Loading";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { FileUp, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { useNames } from "@/lib/names";
import { MASTERY_LEVELS, type MasteryLevel, type Vocabulary } from "@/types";
import { SINS, THEMES } from "@/data/realms";
import type { CardMastery } from "@/lib/cards/mastery";
import { CardTile, CefrBadge, Meter, RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { StageSigil } from "@/components/game/Art";
import { useGameData } from "@/components/game/useGameData";
import { Pronounce } from "@/components/game/Pronounce";
import { LangSay } from "@/components/game/SayButton";
import { ImportSheet } from "@/components/game/ImportSheet";
import { langIdOf, useActiveLang, WORLD_HOME } from "@/lib/activeLang";
import { useAppData } from "@/components/layout/AppProvider";
import { useModal } from "@/hooks/useModal";
import { WordStudyPanel } from "@/components/learning/WordStudyPanel";
import { MnemonicField } from "@/components/learning/Mnemonic";
import { CEFR_LEVELS, useCefr, type CefrLevel } from "@/lib/cefr";

export default function CollectionPage() {
  const { t } = useI18n();
  const N = useNames();
  const G = t.learn.game;
  const { data, dueIds, english } = useGameData();
  // The card book of the chosen portal only: English words in English, Japanese words in Japanese.
  const lang = useActiveLang();
  const { languages } = useAppData();
  const langId = langIdOf(languages, lang);
  const [importing, setImporting] = useState(false);
  // /collection/?import=1 opens the importer (linked from the world map).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("import")) setImporting(true);
  }, []);
  const [theme, setTheme] = useState<string>("all");
  const [stage, setStage] = useState<MasteryLevel | "all">("all");
  const [band, setBand] = useState<CefrLevel | "none" | "all">("all");
  const cefr = useCefr();
  const [open, setOpen] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("learned");
  const [page, setPage] = useState(0);
  const perPage = usePageSize();
  // A new filter or sort starts again from page 1.
  useEffect(() => setPage(0), [theme, stage, band, sort]);

  if (!data) return <RealmFrame><Loading label={t.loading} /></RealmFrame>;
  const vocabulary = data.vocabulary.filter((v) => v.languageId === langId);

  const themed = theme === "all" ? vocabulary : theme === "other" ? vocabulary.filter((v) => !v.themeIds?.length) : vocabulary.filter((v) => v.themeIds?.includes(theme));
  const learned = (id: string) => (data.mastery.get(id)?.attempts ?? 0) > 0;
  const lv = (id: string) => data.mastery.get(id)?.level ?? 1;
  const byWord = (a: Vocabulary, b: Vocabulary) => a.word.localeCompare(b.word);
  const bandOf = (v: Vocabulary): CefrLevel | "none" => cefr?.(v.word, v.partOfSpeech)?.level ?? "none";
  const bandRank = (v: Vocabulary) => { const b = bandOf(v); return b === "none" ? CEFR_LEVELS.length : CEFR_LEVELS.indexOf(b); };
  const order: Record<SortKey, (a: Vocabulary, b: Vocabulary) => number> = {
    learned: (a, b) => Number(learned(b.id)) - Number(learned(a.id)) || lv(b.id) - lv(a.id) || byWord(a, b),
    az: byWord,
    level: (a, b) => lv(b.id) - lv(a.id) || byWord(a, b),
    cefr: (a, b) => bandRank(a) - bandRank(b) || byWord(a, b),
    due: (a, b) => Number(dueIds.has(b.id)) - Number(dueIds.has(a.id)) || (data.mastery.get(a.id)?.nextDue ?? "").localeCompare(data.mastery.get(b.id)?.nextDue ?? "") || byWord(a, b),
  };
  const cards = themed.filter((v) => (stage === "all" || lv(v.id) === stage) && (band === "all" || !cefr || bandOf(v) === band)).sort(order[sort]);
  const bandCounts = cefr ? themed.reduce<Record<string, number>>((n, v) => ((n[bandOf(v)] = (n[bandOf(v)] ?? 0) + 1), n), {}) : {};
  const pages = Math.max(1, Math.ceil(cards.length / perPage));
  const current = Math.min(page, pages - 1);
  const shown = cards.slice(current * perPage, (current + 1) * perPage);
  const shownLearned = shown.filter((c) => learned(c.id));
  const shownNew = shown.filter((c) => !learned(c.id));
  const counts = Object.fromEntries(MASTERY_LEVELS.map((s) => [s, themed.filter((v) => (data.mastery.get(v.id)?.level ?? 1) === s).length]));
  const opened = open ? vocabulary.find((v) => v.id === open) : undefined;
  const hasOther = vocabulary.some((v) => !v.themeIds?.length);
  const importer = importing && english ? <ImportSheet languageId={english.id} onClose={() => setImporting(false)} /> : null;

  return (
    <RealmFrame>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{G.collectionTitle}</h1>
          <p className="mt-1 text-sm text-muted">{fmt(G.cards, { n: vocabulary.length })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {lang === "en" && <button type="button" onClick={() => setImporting(true)} className={realmSecondary}>
            <FileUp className="size-4" aria-hidden />
            {G.import.open}
          </button>}
          {vocabulary.length > 0 && (
            <Link href={`/train/${theme !== "all" && theme !== "other" ? `?theme=${theme}` : ""}`} className={realmPrimary}>
              {G.train}
            </Link>
          )}
        </div>
      </div>

      {vocabulary.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-black/25 p-6 text-center">
          <p className="text-sm text-muted">{G.emptyCollection}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href={WORLD_HOME[lang]} className={realmPrimary}>
              {G.goWorld}
            </Link>
          </div>
        </div>
      ) : (
        <>
          {(THEMES.length > 0 || hasOther) && (
            <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label={G.region}>
              {[{ id: "all", name: G.filterAll }, ...THEMES.map((x) => ({ id: x.id, name: N.theme(x) })), ...SINS.filter((x) => vocabulary.some((v) => v.themeIds?.includes(x.id))).map((x) => ({ id: x.id, name: N.sin(x) })), ...(hasOther ? [{ id: "other", name: G.filterOther }] : [])].map((x) => (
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
            {MASTERY_LEVELS.filter((s) => counts[s] > 0 || stage === s).map((s) => (
              <Chip key={s} active={stage === s} onClick={() => setStage(s)}>
                <StageSigil level={s} className="size-4" />
                Lv.{s} {G.stages[s]} <span className="tabular-nums text-muted">{counts[s]}</span>
              </Chip>
            ))}
          </div>

          {cefr && (
            <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={G.cefrFilter}>
              <span className="text-xs text-muted">CEFR</span>
              <Chip active={band === "all"} onClick={() => setBand("all")}>
                {G.filterAll}
              </Chip>
              {[...CEFR_LEVELS, "none" as const].filter((b) => bandCounts[b] || band === b).map((b) => (
                <Chip key={b} active={band === b} onClick={() => setBand(b)}>
                  {b === "none" ? G.cefrNotListed : b} <span className="tabular-nums text-muted">{bandCounts[b] ?? 0}</span>
                </Chip>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label={G.sortLabel}>
            <span className="text-xs text-muted">{G.sortLabel}</span>
            {SORT_KEYS.map((k) => (
              <Chip key={k} active={sort === k} onClick={() => setSort(k)}>
                {G.sortBy[k]}
              </Chip>
            ))}
          </div>

          {/* Learned words are framed cards; words not met yet are just a speech bubble with the word. */}
          {shownLearned.length > 0 && (
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3">
              {shownLearned.map((c) => (
                <CardTile key={c.id} card={c} mastery={data.mastery.get(c.id)} due={dueIds.has(c.id)} onClick={() => setOpen(c.id)} compact framed />
              ))}
            </div>
          )}
          {shownNew.length > 0 && (
            <ul className={`flex flex-wrap gap-x-2.5 gap-y-3.5 ${shownLearned.length ? "mt-6" : "mt-5"}`} aria-label={G.notLearned}>
              {shownNew.map((c) => (
                <li key={c.id}>
                  <WordBubble word={c.word} onClick={() => setOpen(c.id)} />
                </li>
              ))}
            </ul>
          )}

          {pages > 1 && (
            <nav className="mt-5 flex items-center justify-center gap-3" aria-label={G.pages}>
              <button type="button" onClick={() => setPage(current - 1)} disabled={current === 0} aria-label={G.pagePrev} className={`${realmSecondary} disabled:opacity-40`}>
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <span className="text-sm tabular-nums text-muted">{fmt(G.pageOf, { n: current + 1, total: pages })}</span>
              <button type="button" onClick={() => setPage(current + 1)} disabled={current >= pages - 1} aria-label={G.pageNext} className={`${realmSecondary} disabled:opacity-40`}>
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </nav>
          )}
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
      {importer}
    </RealmFrame>
  );
}

const SORT_KEYS = ["learned", "az", "level", "cefr", "due"] as const;
type SortKey = (typeof SORT_KEYS)[number];

/** Seven rows a page: 2 columns on phones, 3 from the sm breakpoint. */
function usePageSize() {
  const [cols, setCols] = useState(2);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setCols(mq.matches ? 3 : 2);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return cols * 7;
}

/** A word not learned yet: only the English word, in a speech bubble. */
function WordBubble({ word, onClick }: { word: string; onClick: () => void }) {
  return (
    <button
      type="button"
      lang="en"
      onClick={onClick}
      className="relative inline-flex min-h-11 items-center rounded-2xl border border-white/15 bg-[#161c26] px-4 text-base text-text/85 transition-[transform,color,border-color] duration-100 hover:border-white/30 hover:text-text active:scale-[0.97] after:absolute after:-bottom-[5px] after:left-4 after:size-2.5 after:rotate-45 after:border-r after:border-b after:border-white/15 after:bg-[#161c26] hover:after:border-white/30"
    >
      {word}
    </button>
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
  const level = mastery?.level ?? 1;
  const dialog = useModal<HTMLDivElement>(onClose);
  const s = mastery?.scores;
  const cefr = useCefr();
  const match = cefr?.(card.word, card.partOfSpeech) ?? null;
  const cardLang = card.languageId === "lang-ja" ? "ja" : "en";
  return (
    <div className="realm-scrim fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center" onClick={onClose}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={card.word}
        className="realm realm-rise outline-none max-h-[85dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 p-6 sm:max-w-md sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <StageSigil level={level} className="size-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="flex items-center gap-2 text-2xl font-semibold">
              {card.word}
              {cefr && <CefrBadge level={match?.level ?? null} />}
            </h2>
            {match?.via === "form" && <p className="text-xs text-muted">{fmt(G.cefrFormOf, { base: match.base })}</p>}
            <Pronounce card={card} className="mt-1" />
            <p className="text-muted">
              {card.partOfSpeech && <span className="mr-1">{card.partOfSpeech}</span>}
              {glossOf(card)}
              {card.definitionSource === "auto" && !isEnglishCard(card) && <span className="ml-1 rounded bg-white/10 px-1.5 text-xs">{G.autoFilled}</span>}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.learn.common.close} className="rounded-full p-2 text-muted hover:bg-white/5">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        <p className="mt-4">
          <StageLabel level={level} placement={mastery?.needsPlacement} />{" "}
          <span className="text-xs text-muted">· {mastery?.needsPlacement ? G.placementHint : G.stageHints[level]}</span>
          {card.legacy && <span className="mt-1 block text-xs text-muted">{fmt(G.legacyLevel, { n: card.legacy.level })}{card.legacy.firstLearned ? ` · ${card.legacy.firstLearned}` : ""}{card.legacy.code ? ` · ${card.legacy.code}` : ""}</span>}
        </p>

        {cardLang === "en" ? (
          <WordStudyPanel word={card.word} pos={card.partOfSpeech} own={card.collocations} zh className="mt-4 rounded-xl bg-black/25 p-3 text-sm" />
        ) : (
          !!card.collocations?.length && (
          <div className="mt-4 rounded-xl bg-black/25 p-3 text-sm">
            <p className="text-xs text-muted">{G.collocations}</p>
            <ul className="mt-1 space-y-0.5">
              {card.collocations.map((c) => (
                <li key={c} className="flex items-center gap-1">
                  <span className="flex-1">{c}</span>
                  <LangSay text={c} lang={cardLang} className="-my-1.5 size-9" />
                </li>
              ))}
            </ul>
          </div>
          )
        )}

        {card.exampleSentence && (
          <div className="mt-4 rounded-xl bg-black/25 p-3 text-sm">
            <p className="text-xs text-muted">{G.example}</p>
            <div className="mt-1 flex items-start gap-1">
              <p lang={cardLang} className="flex-1">{card.exampleSentence}</p>
              <LangSay text={card.exampleSentence} lang={cardLang} className="-my-2 -mr-2" />
            </div>
            {card.exampleTranslation && !isEnglishCard(card) && <p className="mt-0.5 text-muted">{card.exampleTranslation}</p>}
          </div>
        )}

        <MnemonicField key={card.id} card={card} className="mt-4" />

        <div className="mt-5 space-y-3">
          <p className="text-sm font-medium">{G.abilities}</p>
          {(["recognition", "recall", "listening", "application", "retention"] as const).map((k) => (
            <Meter key={k} label={G.skills[k]} value={s?.[k] ?? 0} tone={k === "retention" ? "var(--gold)" : "var(--primary)"} />
          ))}
          <p className="text-xs text-muted">
            {fmt(G.evidence, { n: mastery?.attempts ?? 0, r: mastery?.successfulRecallCount ?? 0, d: mastery?.successfulDelayedRecallCount ?? 0 })}
            {nextReview && <> · {fmt(G.nextReviewOn, { date: nextReview })}</>}
          </p>
          {cefr && <p className="text-xs leading-snug text-muted/80">{G.cefrSource}</p>}
        </div>

        <Link href={`/train/?card=${encodeURIComponent(card.id)}`} className={`${realmSecondary} mt-5 w-full`}>
          {G.train}
        </Link>
      </div>
    </div>
  );
}

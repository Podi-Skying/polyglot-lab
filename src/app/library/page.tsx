"use client";

import { glossOf } from "@/lib/cards/gloss";
import { Loading } from "@/components/ui/Loading";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { CheckCircle2, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  CHUNK_CATEGORIES,
  MISTAKE_CATEGORIES,
  VOCAB_CATEGORIES,
  type Chunk,
  type Language,
  type Mistake,
  type ReviewCard,
  type Vocabulary,
} from "@/types";
import { langIdOf, useActiveLang } from "@/lib/activeLang";
import { useAppData } from "@/components/layout/AppProvider";
import { Badge, Button, Card, LanguageDot, PageHeader, Select, Tabs, inputClass } from "@/components/ui";
import { ChunkForm, MistakeForm, VocabularyForm } from "@/components/learning/forms";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { deleteChunk, deleteMistake, deleteVocabulary, setMistakeResolved } from "@/lib/db/learning";
import { reviewState, type ReviewState } from "@/lib/review/status";
import { SectionSwitch } from "@/components/layout/SectionSwitch";
import { ArchiveBack } from "@/components/game/ArchiveLandmark";
import { LangSay } from "@/components/game/SayButton";

type Tab = "chunks" | "vocabulary" | "mistakes";
const FILTER_FROM = 10;
type Editing = { kind: Tab; item?: Chunk | Vocabulary | Mistake } | null;

export default function LibraryPage() {
  const { t } = useI18n();
  const L = t.learn;
  const { languages, today } = useAppData();
  const [tab, setTab] = useState<Tab>("chunks");
  // Deep link from a battle result: /library/?tab=mistakes
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("tab");
    if (p === "chunks" || p === "vocabulary" || p === "mistakes") setTab(p);
  }, []);
  const [query, setQuery] = useState("");
  // Only the chosen portal's language.
  const lang = langIdOf(languages, useActiveLang()) ?? "all";
  const [category, setCategory] = useState("all");
  const [state, setState] = useState<"all" | ReviewState>("all");
  const [showResolved, setShowResolved] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);

  const data = useLiveQuery(async () => {
    const db = getDB();
    const [chunks, vocabulary, mistakes, cards, units, materials] = await Promise.all([
      db.chunks.toArray(),
      db.vocabulary.toArray(),
      db.mistakes.toArray(),
      db.reviewCards.where("itemType").anyOf("chunk", "vocabulary", "mistake").toArray(),
      db.learningUnits.toArray(),
      db.materials.toArray(),
    ]);
    return { chunks, vocabulary, mistakes, cards, units, materials };
  }, []);

  const cardOf = useMemo(() => {
    const m = new Map<string, ReviewCard>();
    data?.cards.forEach((c) => m.set(`${c.itemType}:${c.itemId}`, c));
    return m;
  }, [data]);

  if (!data) return <Loading label={t.loading} />;

  const langById = new Map(languages.map((l) => [l.id, l]));
  const unitLabel = (unitId?: string) => {
    const u = unitId ? data.units.find((x) => x.id === unitId) : undefined;
    if (!u) return null;
    const m = data.materials.find((x) => x.id === u.materialId);
    return { href: `/materials/unit/?id=${u.id}`, label: `${m?.title ?? ""} ${u.title}` };
  };

  const q = query.trim().toLowerCase();
  const matches = (...fields: (string | undefined)[]) => !q || fields.some((f) => f?.toLowerCase().includes(q));
  const common = (languageId: string, cat: string | undefined, type: "chunk" | "vocabulary" | "mistake", id: string) =>
    (lang === "all" || languageId === lang) &&
    (category === "all" || cat === category) &&
    (state === "all" || reviewState(cardOf.get(`${type}:${id}`), today) === state);

  const chunks = data.chunks
    .filter((c) => common(c.languageId, c.category, "chunk", c.id) && matches(c.expression, c.translation, c.notes, ...c.examples))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const words = data.vocabulary
    .filter((v) => common(v.languageId, v.category, "vocabulary", v.id) && matches(v.word, v.translation, v.pronunciation, v.exampleSentence, v.mnemonic))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const mistakes = data.mistakes
    .filter((m) => (showResolved || !m.resolved) && common(m.languageId, m.category, "mistake", m.id) && matches(m.original, m.correction, m.explanation))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const categoryOptions =
    tab === "chunks"
      ? CHUNK_CATEGORIES.map((c) => ({ value: c as string, label: L.chunkCategories[c] }))
      : tab === "vocabulary"
        ? VOCAB_CATEGORIES.map((c) => ({ value: c as string, label: L.vocabCategories[c] }))
        : MISTAKE_CATEGORIES.map((c) => ({ value: c as string, label: L.mistakeCategories[c] }));

  const addLabel = tab === "chunks" ? L.library.addChunk : tab === "vocabulary" ? L.library.addWord : L.library.addMistake;
  const closeForm = () => setEditing(null);

  const tabTotal = tab === "chunks" ? data.chunks.length : tab === "vocabulary" ? data.vocabulary.length : data.mistakes.length;

  return (
    <>
      <ArchiveBack />
      <SectionSwitch section="learn" current="/library/" />
      <PageHeader
        title={L.library.title}
        actions={
          <Button variant="primary" onClick={() => setEditing({ kind: tab })} disabled={languages.length === 0}>
            <Plus className="size-4" aria-hidden />
            {addLabel}
          </Button>
        }
      />

      <Tabs
        label={L.library.title}
        value={tab}
        onChange={(k) => {
          setTab(k);
          setCategory("all");
          setEditing(null);
        }}
        tabs={[
          { key: "chunks", label: L.library.tabs.chunks, count: data.chunks.length },
          { key: "vocabulary", label: L.library.tabs.vocabulary, count: data.vocabulary.length },
          { key: "mistakes", label: L.library.tabs.mistakes, count: data.mistakes.filter((m) => !m.resolved).length },
        ]}
      />

      {editing && (
        <Card className="mb-5" aria-label={addLabel}>
          <h2 className="mb-4 text-lg font-semibold">{editing.item ? L.common.edit : addLabel}</h2>
          {editing.kind === "chunks" && <ChunkForm languages={languages} today={today} initial={editing.item as Chunk | undefined} onDone={closeForm} />}
          {editing.kind === "vocabulary" && (
            <VocabularyForm languages={languages} today={today} initial={editing.item as Vocabulary | undefined} onDone={closeForm} />
          )}
          {editing.kind === "mistakes" && <MistakeForm languages={languages} today={today} initial={editing.item as Mistake | undefined} onDone={closeForm} />}
        </Card>
      )}

      {/* Search and filters only once there is enough to search through. */}
      {tabTotal >= FILTER_FROM && (
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input type="search" aria-label={L.common.search} placeholder={L.common.search} className={inputClass} value={query} onChange={(e) => setQuery(e.target.value)} />
          <Select
            ariaLabel={L.common.category}
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: `${L.common.category}: ${L.common.all}` }, ...categoryOptions]}
          />
          <Select
            ariaLabel={L.library.reviewFilter}
            value={state}
            onChange={setState}
            options={[
              { value: "all", label: `${L.library.reviewFilter}: ${L.common.all}` },
              ...(["new", "learning", "due", "stable"] as const).map((s) => ({ value: s, label: L.reviewStatus[s] })),
            ]}
          />
        </div>
      )}
      {tab === "mistakes" && data.mistakes.some((m) => m.resolved) && (
        <label className="mb-4 flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={showResolved} onChange={(e) => setShowResolved(e.target.checked)} />
          {L.library.showResolved}
        </label>
      )}

      <Card className="p-0 sm:p-0">
        {(() => {
          const list = tab === "chunks" ? chunks : tab === "vocabulary" ? words : mistakes;
          const total = tab === "chunks" ? data.chunks.length : tab === "vocabulary" ? data.vocabulary.length : data.mistakes.length;
          if (list.length === 0)
            return <p className="p-6 text-sm text-muted">{total === 0 ? L.common.empty : L.common.noResults}</p>;
          return (
            <>
              <p className="border-b border-border px-5 py-3 text-xs text-muted">{fmt(L.library.count, { n: list.length })}</p>
              <ul className="divide-y divide-border">
                {tab === "chunks" &&
                  chunks.map((c) => (
                    <Row
                      key={c.id}
                      lang={langById.get(c.languageId)}
                      title={c.expression}
                      say={c.expression}
                      subtitle={c.translation}
                      detail={c.examples[0]}
                      detailSay
                      badges={[L.chunkCategories[c.category]]}
                      card={cardOf.get(`chunk:${c.id}`)}
                      source={unitLabel(c.learningUnitId)}
                      onEdit={() => setEditing({ kind: "chunks", item: c })}
                      onDelete={() => window.confirm(L.common.confirmDelete) && deleteChunk(c.id)}
                    />
                  ))}
                {tab === "vocabulary" &&
                  words.map((v) => (
                    <Row
                      key={v.id}
                      lang={langById.get(v.languageId)}
                      title={v.pronunciation ? `${v.word}（${v.pronunciation}）` : v.word}
                      say={v.word}
                      subtitle={[v.partOfSpeech, glossOf(v)].filter(Boolean).join(" · ")}
                      detail={v.mnemonic ? `💡 ${v.mnemonic}` : v.exampleSentence}
                      detailSay={!v.mnemonic}
                      badges={[L.vocabCategories[v.category]]}
                      card={cardOf.get(`vocabulary:${v.id}`)}
                      source={unitLabel(v.learningUnitId)}
                      onEdit={() => setEditing({ kind: "vocabulary", item: v })}
                      onDelete={() => window.confirm(L.common.confirmDelete) && deleteVocabulary(v.id)}
                    />
                  ))}
                {tab === "mistakes" &&
                  mistakes.map((m) => (
                    <Row
                      key={m.id}
                      lang={langById.get(m.languageId)}
                      title={<span className="text-error line-through decoration-error/50">{m.original}</span>}
                      subtitle={<span className="text-success">→ {m.correction}</span>}
                      say={m.correction}
                      detail={m.explanation}
                      badges={[
                        m.category ? L.mistakeCategories[m.category] : undefined,
                        L.library.contexts[m.context as keyof typeof L.library.contexts] ?? m.context,
                      ]}
                      card={cardOf.get(`mistake:${m.id}`)}
                      resolved={m.resolved}
                      source={unitLabel(m.learningUnitId)}
                      extraAction={
                        <button
                          type="button"
                          onClick={() => setMistakeResolved(m, !m.resolved, today)}
                          title={m.resolved ? L.library.reopen : L.library.markResolved}
                          aria-label={m.resolved ? L.library.reopen : L.library.markResolved}
                          className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-success/10 hover:text-success"
                        >
                          {m.resolved ? <RotateCcw className="size-4" aria-hidden /> : <CheckCircle2 className="size-4" aria-hidden />}
                        </button>
                      }
                      onEdit={() => setEditing({ kind: "mistakes", item: m })}
                      onDelete={() => window.confirm(L.common.confirmDelete) && deleteMistake(m.id)}
                    />
                  ))}
              </ul>
            </>
          );
        })()}
      </Card>
    </>
  );
}

function Row({
  lang,
  title,
  say,
  subtitle,
  detail,
  detailSay,
  badges,
  card,
  source,
  resolved,
  extraAction,
  onEdit,
  onDelete,
}: {
  lang?: Language;
  title: React.ReactNode;
  /** The text read aloud for this row (the word, the expression, the correct form). */
  say?: string;
  subtitle?: React.ReactNode;
  detail?: string;
  /** The detail is an example sentence in the language: give it a read-aloud button too. */
  detailSay?: boolean;
  badges: (string | undefined)[];
  card?: ReviewCard;
  source: { href: string; label: string } | null;
  resolved?: boolean;
  extraAction?: React.ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const L = t.learn;
  const { today } = useAppData();
  const state = reviewState(card, today);
  const tone = state === "due" ? "warning" : state === "stable" ? "success" : state === "new" ? "primary" : "muted";
  const days = card ? Math.round((Date.parse(card.dueDate) - Date.parse(today)) / 86_400_000) : 0;

  return (
    <li className="flex items-start gap-3 px-4 py-3 sm:px-5">
      <LanguageDot color={lang?.color ?? "#94a3b8"} className="mt-2" />
      <div className="min-w-0 flex-1">
        <p className="font-medium break-words">{title}</p>
        {subtitle && <p className="text-sm break-words text-muted">{subtitle}</p>}
        {detail && (
          <p className="mt-0.5 flex items-center gap-1 text-sm break-words text-muted/80 italic">
            <span lang={detailSay ? lang?.code : undefined} className="min-w-0">{detail}</span>
            {detailSay && <LangSay text={detail} lang={lang?.code} className="size-9" />}
          </p>
        )}
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {badges.filter(Boolean).map((b) => (
            <Badge key={b}>{b}</Badge>
          ))}
          {resolved && <Badge tone="success">{L.library.resolved}</Badge>}
          {state && (
            <Badge tone={tone} className="tabular-nums">
              {L.reviewStatus[state]}
              {state !== "due" && card && card.reviewCount > 0 && ` · ${fmt(L.common.inDays, { n: days })}`}
            </Badge>
          )}
          {source && (
            <Link href={source.href} className="text-xs text-primary hover:underline">
              {L.library.linkedUnit}: {source.label}
            </Link>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center">
        {say && <LangSay text={say} lang={lang?.code} className="size-10" />}
        {extraAction}
        <button type="button" onClick={onEdit} aria-label={L.common.edit} title={L.common.edit} className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-text">
          <Pencil className="size-4" aria-hidden />
        </button>
        <button type="button" onClick={onDelete} aria-label={L.common.delete} title={L.common.delete} className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-error/10 hover:text-error">
          <Trash2 className="size-4" aria-hidden />
        </button>
      </div>
    </li>
  );
}

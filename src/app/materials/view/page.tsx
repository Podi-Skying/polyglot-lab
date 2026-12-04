"use client";

import { LangSay } from "@/components/game/SayButton";
import { JA_BOOK_COURSE, hasKana } from "@/lib/japanese/bookSentences";
import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, Archive, Pencil, Play, Plus, Star, Trash2, Upload } from "lucide-react";
import { UNIT_STATUSES, type LearningUnit, type Material, type ReviewCard, type UnitStatus } from "@/types";
import { useAppData } from "@/components/layout/AppProvider";
import { Badge, Button, Card, ExternalLink, LanguageDot, Notice, PageHeader, ProgressBar, Tabs, textareaClass } from "@/components/ui";
import { MaterialForm } from "@/components/materials/MaterialForm";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { addUnit, deleteMaterial, importUnits, updateMaterial } from "@/lib/db/learning";
import { getCourseFrame } from "@/data/courses";
import { mergeAnswerLines, pairedAnswers, parseNumberedLines, parsePairedBlocks, type PairedParse } from "@/lib/import/units";
import { pdfToText } from "@/lib/import/pdf-text";
import { isUnitReady } from "@/lib/scheduling/units";
import { coursePlan } from "@/lib/review/plan";

export default function MaterialViewPage() {
  return (
    <Suspense>
      <MaterialView />
    </Suspense>
  );
}

const STATUS_TONE: Record<UnitStatus, "muted" | "primary" | "warning" | "success"> = {
  new: "muted",
  learning: "primary",
  practising: "primary",
  reviewing: "warning",
  mastered: "success",
};

function MaterialView() {
  const { t } = useI18n();
  const L = t.learn;
  const { languages, settings, today } = useAppData();
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [filter, setFilter] = useState<"all" | UnitStatus>("all");

  const data = useLiveQuery(async () => {
    const db = getDB();
    const material = await db.materials.get(id);
    if (!material) return { material: null };
    const units = await db.learningUnits.where("materialId").equals(id).sortBy("unitNumber");
    const cards = await db.reviewCards.where("itemType").equals("unit").toArray();
    const dueLoad = await db.reviewCards.where("dueDate").belowOrEqual(today).filter((c) => c.languageId === material.languageId).count();
    return { material, units, cards, dueLoad };
  }, [id, today]);

  // The book course's Japanese side has its own staged page.
  const toSentences = data?.material?.courseKey === JA_BOOK_COURSE;
  useEffect(() => {
    if (toSentences) router.replace("/grammar/sentences/");
  }, [toSentences, router]);

  if (!data || toSentences) return <Loading label={t.loading} />;
  if (!data.material) {
    return (
      <Card>
        <p className="text-sm">{L.materials.notFound}</p>
        <Link href="/materials/" className="mt-3 inline-block text-sm text-primary hover:underline">
          ← {L.materials.title}
        </Link>
      </Card>
    );
  }

  const { material, units } = data;
  const unitCards = new Map<string, ReviewCard>(data.cards.filter((c) => units.some((u) => u.id === c.itemId)).map((c) => [c.itemId, c]));
  const lang = languages.find((l) => l.id === material.languageId);
  const ready = units.filter(isUnitReady);
  const plan = coursePlan(units, unitCards, today, settings.newUnitsPerDay, data.dueLoad);
  const frame = getCourseFrame(material.courseKey);
  const shown = units.filter((u) => filter === "all" || u.status === filter);
  const next = plan.dueUnits[0] ?? plan.newUnits[0];

  async function remove() {
    if (!window.confirm(fmt(L.materials.deleteConfirm, { title: material.title }))) return;
    await deleteMaterial(material.id);
    router.push("/materials/");
  }

  return (
    <>
      <Link href="/materials/" className="mb-3 inline-flex items-center gap-1 text-sm text-muted hover:text-text">
        <ArrowLeft className="size-4" aria-hidden />
        {L.materials.title}
      </Link>
      <PageHeader
        title={material.title}
        subtitle={material.description}
        actions={
          <>
            <Button size="sm" variant="ghost" onClick={() => updateMaterial(material.id, { isFavourite: !material.isFavourite })} aria-pressed={material.isFavourite}>
              <Star className={`size-4 ${material.isFavourite ? "fill-warning text-warning" : ""}`} aria-hidden />
              {material.isFavourite ? L.materials.unfavourite : L.materials.favourite}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing((e) => !e)}>
              <Pencil className="size-4" aria-hidden />
              {L.common.edit}
            </Button>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-sm">
          <LanguageDot color={lang?.color ?? "#94a3b8"} />
          {lang?.name}
        </span>
        <Badge>{L.materialTypes[material.type]}</Badge>
        {material.estimatedLevel && <Badge>{material.estimatedLevel}</Badge>}
        <Badge tone={material.status === "in_progress" ? "primary" : material.status === "completed" ? "success" : "muted"}>{L.materialStatuses[material.status]}</Badge>
        {material.learningMethods.map((m) => (
          <Badge key={m}>{t.methods[m]}</Badge>
        ))}
        {material.author && <span className="text-sm text-muted">{material.author}</span>}
        {material.sourceUrl && <ExternalLink href={material.sourceUrl} className="text-sm">{material.sourceUrl.replace(/^https?:\/\//, "").slice(0, 40)}</ExternalLink>}
      </div>

      {editing && (
        <Card className="mb-5">
          <MaterialForm languages={languages} initial={material} onDone={() => setEditing(false)} />
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button size="sm" variant="secondary" onClick={() => updateMaterial(material.id, { status: material.status === "archived" ? "in_progress" : "archived" })}>
              <Archive className="size-4" aria-hidden />
              {material.status === "archived" ? L.materials.unarchive : L.materials.archive}
            </Button>
            <Button size="sm" variant="danger" onClick={remove}>
              <Trash2 className="size-4" aria-hidden />
              {L.materials.deleteMaterial}
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted">{L.materials.statusAuto}</p>
        </Card>
      )}

      <div className="mb-5 grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" aria-labelledby="today-plan">
          <h2 id="today-plan" className="text-lg font-semibold">
            {L.materials.todayPlan}
          </h2>
          <p className="mt-1 text-sm">
            {plan.label.due && plan.label.range
              ? fmt(L.materials.todayPlanBody, { due: plan.label.due, range: plan.label.range })
              : plan.label.due
                ? fmt(L.materials.todayPlanDueOnly, { due: plan.label.due })
                : plan.label.range
                  ? fmt(L.materials.todayPlanNewOnly, { range: plan.label.range })
                  : L.materials.todayPlanNone}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {next && (
              <Link
                href={`/materials/unit/?id=${next.id}`}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-on-primary hover:opacity-90"
              >
                <Play className="size-4" aria-hidden />
                {L.materials.startNext} ({next.title})
              </Link>
            )}
            {plan.dueUnits.length > 0 && (
              <Link href={`/review/?lang=${material.languageId}`} className="inline-flex h-11 items-center rounded-xl border border-border px-4 text-sm font-medium hover:bg-surface-muted">
                {t.nav.review}
              </Link>
            )}
          </div>
        </Card>
        <Card className="lg:col-span-2" aria-labelledby="progress">
          <h2 id="progress" className="mb-3 text-lg font-semibold">
            {L.materials.progress}
          </h2>
          <ProgressBar value={units.filter((u) => u.status === "mastered").length} max={ready.length || 1} color={lang?.color} label={L.materials.progress} />
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-5">
            {UNIT_STATUSES.map((s) => (
              <div key={s} className="rounded-lg bg-surface-muted px-2 py-1.5">
                <dt className="text-xs text-muted">{L.unitStatuses[s]}</dt>
                <dd className="font-semibold tabular-nums">{units.filter((u) => u.status === s).length}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted">{fmt(L.materials.readyCount, { ready: ready.length, total: units.length })}</p>
        </Card>
      </div>

      <Card className="mb-5" aria-labelledby="import">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="import" className="text-lg font-semibold">
            {L.materials.import}
          </h2>
          <Button size="sm" variant={importing ? "ghost" : "secondary"} onClick={() => setImporting((v) => !v)} aria-expanded={importing}>
            <Upload className="size-4" aria-hidden />
            {importing ? L.common.close : L.materials.import}
          </Button>
        </div>
        {(importing || ready.length === 0) && (
          <ImportPanel
            material={material}
            promptLabel={frame ? frame.promptHint[settings.interfaceLanguage] : L.materials.prompts}
            answerLabel={frame ? frame.contentHint[settings.interfaceLanguage] : L.materials.answers}
            onStart={() => setImporting(true)}
            onDone={() => setImporting(false)}
          />
        )}
      </Card>

      <Card aria-labelledby="units">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 id="units" className="text-lg font-semibold">
            {L.materials.units} <span className="text-sm font-normal text-muted">{fmt(L.materials.unitsCount, { n: units.length })}</span>
          </h2>
          <Button size="sm" variant="ghost" onClick={async () => router.push(`/materials/unit/?id=${await addUnit(material)}`)}>
            <Plus className="size-4" aria-hidden />
            {L.materials.addUnit}
          </Button>
        </div>
        <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label={L.materials.filterStatus}>
          {(["all", ...UNIT_STATUSES] as const).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
              className={`min-h-9 rounded-full border px-3 text-xs font-medium ${filter === s ? "border-primary bg-primary/10 text-primary" : "border-border text-muted hover:text-text"}`}
            >
              {s === "all" ? L.common.all : L.unitStatuses[s]} <span className="tabular-nums">{s === "all" ? units.length : units.filter((u) => u.status === s).length}</span>
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="text-sm text-muted">{L.common.empty}</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
            {shown.map((u) => (
              <UnitRow key={u.id} unit={u} card={unitCards.get(u.id)} today={today} langCode={lang?.code} />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function UnitRow({ unit, card, today, langCode }: { unit: LearningUnit; card?: ReviewCard; today: string; langCode?: string }) {
  const { t } = useI18n();
  const L = t.learn;
  const due = card && card.dueDate <= today;
  return (
    <li className="flex items-center hover:bg-surface-muted">
      <Link href={`/materials/unit/?id=${unit.id}`} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-3 sm:pl-4">
        <span className="w-12 shrink-0 text-sm font-semibold tabular-nums text-muted">{unit.title}</span>
        <span className="min-w-0 flex-1">
          {hasKana(unit.prompt) && unit.content ? (
            // English practice of a book sentence: the English only, never its Japanese prompt.
            <span lang="en" className="block truncate text-sm">{unit.content}</span>
          ) : (
            <>
              <span className={`block truncate text-sm ${unit.prompt ? "" : "text-muted italic"}`}>{unit.prompt || L.materials.emptyUnit}</span>
              {unit.content && <span className="block truncate text-xs text-muted">{unit.content}</span>}
            </>
          )}
        </span>
        {due && <Badge tone="warning">{L.common.due}</Badge>}
        <Badge tone={STATUS_TONE[unit.status]}>{L.unitStatuses[unit.status]}</Badge>
      </Link>
      {/* The sentence in the language being learned, read aloud from the list. */}
      <span className="w-12 shrink-0 pr-1 sm:pr-2">{unit.content && <LangSay text={unit.content} lang={langCode} />}</span>
    </li>
  );
}

type ImportMode = "whole" | "separate";

function ImportPanel({ material, promptLabel, answerLabel, onStart, onDone }: { material: Material; promptLabel: string; answerLabel: string; onStart: () => void; onDone: () => void }) {
  const { t } = useI18n();
  const L = t.learn;
  const [mode, setMode] = useState<ImportMode>("whole");
  const [whole, setWhole] = useState("");
  const [paired, setPaired] = useState<PairedParse>({ prompts: new Map(), blocks: [] });
  const [prompts, setPrompts] = useState("");
  const [answers, setAnswers] = useState("");
  const [overwrite, setOverwrite] = useState(false);
  const [fileName, setFileName] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  const pairs = pairedAnswers(paired.blocks);
  const p = mode === "whole" ? paired.prompts : parseNumberedLines(prompts);
  const a = mode === "whole" ? pairs.answers : parseNumberedLines(answers);
  const first = p.get(Math.min(...p.keys())) ?? a.get(Math.min(...a.keys()));

  function setWholeText(text: string) {
    setWhole(text);
    setPaired(parsePairedBlocks(text));
  }

  function joinUp(blockIndex: number, lineIndex: number) {
    setPaired((prev) => ({ ...prev, blocks: prev.blocks.map((b, i) => (i === blockIndex ? mergeAnswerLines(b, lineIndex) : b)) }));
  }

  async function readFile(file: File, set: (s: string) => void) {
    setResult(null);
    setFileName(file.name);
    if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
      if (file.size > 30_000_000) return;
      setBusy(true);
      try {
        const text = await pdfToText(file);
        if (!text.trim()) setResult({ tone: "error", text: L.materials.pdfEmpty });
        set(text);
      } catch {
        setResult({ tone: "error", text: L.materials.pdfFailed });
      } finally {
        setBusy(false);
      }
      return;
    }
    if (file.size > 2_000_000) return;
    set(await file.text());
  }

  async function run() {
    if (p.size === 0 && a.size === 0) {
      setResult({ tone: "error", text: L.materials.importNothing });
      return;
    }
    // Keep the panel open while the result shows, even once units have content.
    onStart();
    const r = await importUnits(material, p, a, { overwrite, fileName });
    setResult({ tone: "success", text: fmt(L.materials.importDone, { ...r }) });
    setWholeText("");
    setPrompts("");
    setAnswers("");
    if (r.updated + r.created > 0) setTimeout(onDone, 2500);
  }

  const fileInput = (set: (s: string) => void, pdf: boolean) => (
    <label className="inline-flex cursor-pointer items-center gap-2 self-start text-xs text-primary hover:underline">
      <Upload className="size-3.5" aria-hidden />
      {pdf ? L.materials.choosePdf : L.materials.chooseFile} ({pdf ? ".pdf / " : ""}.txt / .md)
      <input
        type="file"
        accept={`${pdf ? ".pdf,application/pdf," : ""}.txt,.md,.markdown,text/plain,text/markdown`}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) readFile(file, set);
        }}
      />
    </label>
  );

  return (
    <div className="mt-4 space-y-4">
      <Tabs<ImportMode>
        label={L.materials.modeLabel}
        value={mode}
        onChange={(m) => {
          setMode(m);
          setResult(null);
        }}
        tabs={[
          { key: "whole", label: L.materials.modeWhole },
          { key: "separate", label: L.materials.modeSeparate },
        ]}
      />
      {mode === "whole" ? (
        <div className="space-y-3">
          <p className="text-sm text-muted">{L.materials.pdfHint}</p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="imp-w" className="text-sm font-medium">
              {L.materials.wholeLabel}
            </label>
            <textarea
              id="imp-w"
              className={`${textareaClass} min-h-48 font-mono text-xs`}
              value={whole}
              onChange={(e) => setWholeText(e.target.value)}
              placeholder={L.materials.wholePlaceholder}
            />
            {fileInput(setWholeText, true)}
            {busy && (
              <p className="text-sm text-muted" role="status">
                {L.materials.readingPdf}
              </p>
            )}
          </div>
          {pairs.mismatched.length > 0 && (
            <div className="space-y-3">
              {paired.blocks.map((b, bi) =>
                b.answers.length > 0 && b.answers.length !== b.numbers.length ? (
                  <Notice key={b.numbers[0]} tone="warning">
                    <p className="font-medium">
                      {fmt(L.materials.mismatchTitle, { from: b.numbers[0], to: b.numbers[b.numbers.length - 1], p: b.numbers.length, a: b.answers.length })}
                    </p>
                    <p className="mt-1 text-xs">{L.materials.mismatchHint}</p>
                    <ol className="mt-2 space-y-1 text-xs">
                      {b.answers.map((line, li) => (
                        <li key={li} className="flex items-start gap-2">
                          <span className="w-10 shrink-0 tabular-nums text-muted">{b.numbers[li] !== undefined ? `#${b.numbers[li]}` : "—"}</span>
                          <span className="min-w-0 flex-1 break-words">{line}</span>
                          {li > 0 && (
                            <button type="button" className="shrink-0 text-primary hover:underline" onClick={() => joinUp(bi, li)}>
                              {L.materials.joinUp}
                            </button>
                          )}
                        </li>
                      ))}
                    </ol>
                  </Notice>
                ) : null,
              )}
              <p className="text-xs text-muted">{L.materials.mismatchSkipped}</p>
            </div>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-muted">{L.materials.importHint}</p>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              { label: promptLabel, value: prompts, set: setPrompts, id: "imp-p" },
              { label: answerLabel, value: answers, set: setAnswers, id: "imp-a" },
            ].map((f) => (
              <div key={f.id} className="flex flex-col gap-1.5">
                <label htmlFor={f.id} className="text-sm font-medium">
                  {f.label}
                </label>
                <textarea id={f.id} className={`${textareaClass} min-h-40 font-mono text-xs`} value={f.value} onChange={(e) => f.set(e.target.value)} placeholder={"1. …\n2. …\n3. …"} />
                {fileInput(f.set, false)}
              </div>
            ))}
          </div>
        </>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={overwrite} onChange={(e) => setOverwrite(e.target.checked)} />
        {L.materials.overwrite}
      </label>
      {(p.size > 0 || a.size > 0) && (
        <p className="text-sm" aria-live="polite">
          {mode === "whole" ? fmt(L.materials.pairedSummary, { p: p.size, a: a.size }) : fmt(L.materials.preview, { p: p.size, a: a.size })}
          {first && (
            <span className="block truncate text-muted">
              {L.materials.previewFirst} {first}
            </span>
          )}
        </p>
      )}
      <Notice tone="info">{L.materials.copyright}</Notice>
      <Button variant="primary" onClick={run} disabled={busy || (p.size === 0 && a.size === 0)}>
        {L.materials.runImport}
      </Button>
      {result && <Notice tone={result.tone}>{result.text}</Notice>}
    </div>
  );
}

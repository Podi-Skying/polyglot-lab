"use client";

import { syncJapaneseBookSentences } from "@/lib/db/bookSentences";
import { JA_BOOK_COURSE } from "@/lib/japanese/bookSentences";
import { Loading } from "@/components/ui/Loading";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Plus, Star } from "lucide-react";
import { MATERIAL_STATUSES, MATERIAL_TYPES, type Material } from "@/types";
import { langIdOf, useActiveLang } from "@/lib/activeLang";
import { useAppData } from "@/components/layout/AppProvider";
import { Badge, Button, Card, LanguageDot, PageHeader, ProgressBar, Select, inputClass } from "@/components/ui";
import { MaterialForm } from "@/components/materials/MaterialForm";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { COURSE_FRAMES } from "@/data/courses";
import { createCourseFromFrame } from "@/lib/db/learning";
import { isUnitReady } from "@/lib/scheduling/units";
import { SectionSwitch } from "@/components/layout/SectionSwitch";
import { ArchiveBack } from "@/components/game/ArchiveLandmark";

export default function MaterialsPage() {
  const { t, locale } = useI18n();
  const L = t.learn;
  const { languages } = useAppData();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");
  // Only the chosen portal's language.
  const lang = langIdOf(languages, useActiveLang()) ?? "all";
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("active");
  const [favOnly, setFavOnly] = useState(false);

  // The book course's Japanese side appears in the Japanese materials once its sentences are imported.
  useEffect(() => {
    void syncJapaneseBookSentences();
  }, []);
  const data = useLiveQuery(async () => {
    const db = getDB();
    const [materials, units, activities] = await Promise.all([db.materials.toArray(), db.learningUnits.toArray(), db.learningActivities.toArray()]);
    return { materials, units, activities };
  }, []);

  if (!data) return <Loading label={t.loading} />;

  const langById = new Map(languages.map((l) => [l.id, l]));
  const q = query.trim().toLowerCase();
  const list = data.materials
    .filter((m) => (lang === "all" || m.languageId === lang) && (type === "all" || m.type === type))
    .filter((m) => (status === "active" ? m.status !== "archived" : status === "all" || m.status === status))
    .filter((m) => !favOnly || m.isFavourite)
    .filter((m) => !q || [m.title, m.author, m.description].some((f) => f?.toLowerCase().includes(q)))
    .sort((a, b) => Number(b.isFavourite) - Number(a.isFavourite) || b.updatedAt.localeCompare(a.updatedAt));

  const counts = MATERIAL_STATUSES.map((s) => ({ s, n: data.materials.filter((m) => (lang === "all" || m.languageId === lang) && m.status === s).length }));

  async function createCourse(key: string) {
    const frame = COURSE_FRAMES.find((f) => f.key === key)!;
    const target = languages.find((l) => l.code === frame.languageCode) ?? languages[0];
    if (!target) return;
    const id = await createCourseFromFrame(frame, target.id);
    router.push(`/materials/view/?id=${id}`);
  }

  return (
    <>
      <ArchiveBack />
      <SectionSwitch section="learn" current="/materials/" />
      <PageHeader
        title={L.materials.title}
        subtitle={L.materials.subtitle}
        actions={
          <Button variant="primary" onClick={() => setAdding(true)} disabled={languages.length === 0}>
            <Plus className="size-4" aria-hidden />
            {L.materials.add}
          </Button>
        }
      />

      {adding && (
        <Card className="mb-5" aria-label={L.materials.add}>
          <h2 className="mb-4 text-lg font-semibold">{L.materials.add}</h2>
          <MaterialForm
            languages={languages}
            onDone={(id) => {
              setAdding(false);
              if (id) router.push(`/materials/view/?id=${id}`);
            }}
          />
        </Card>
      )}

      <Card className="mb-5" aria-labelledby="frames">
        <h2 id="frames" className="text-lg font-semibold">
          {L.materials.courses}
        </h2>
        <p className="mb-4 text-sm text-muted">{L.materials.coursesHint}</p>
        <ul className="grid gap-3 md:grid-cols-2">
          {COURSE_FRAMES.map((f) => {
            const existing = data.materials.find((m) => m.courseKey === f.key);
            return (
              <li key={f.key} className="flex flex-col gap-3 rounded-xl border border-border p-4">
                <div>
                  <p className="font-semibold">{f.title}</p>
                  <p className="mt-1 text-sm text-muted">{f.description[locale]}</p>
                  <p className="mt-2 flex flex-wrap gap-1.5">
                    <Badge>{fmt(L.materials.unitsCount, { n: f.unitCount })}</Badge>
                    <Badge>{f.estimatedLevel}</Badge>
                  </p>
                </div>
                {existing ? (
                  <Link href={`/materials/view/?id=${existing.id}`} className="text-sm font-medium text-primary hover:underline">
                    {L.materials.openCourse} →
                  </Link>
                ) : (
                  <Button variant="secondary" size="sm" className="self-start" onClick={() => createCourse(f.key)}>
                    <BookOpen className="size-4" aria-hidden />
                    {L.materials.createCourse}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <dl className="mb-4 flex flex-wrap gap-2 text-sm">
        {counts.map(({ s, n }) => (
          <div key={s} className="rounded-lg bg-surface-muted px-3 py-1.5">
            <dt className="inline text-muted">{L.materialStatuses[s]} </dt>
            <dd className="inline font-semibold tabular-nums">{n}</dd>
          </div>
        ))}
      </dl>

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <input type="search" aria-label={L.common.search} placeholder={L.common.search} className={inputClass} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Select
          ariaLabel={L.materials.filterType}
          value={type}
          onChange={setType}
          options={[{ value: "all", label: `${L.materials.filterType}: ${L.common.all}` }, ...MATERIAL_TYPES.map((m) => ({ value: m, label: L.materialTypes[m] }))]}
        />
        <Select
          ariaLabel={L.materials.filterStatus}
          value={status}
          onChange={setStatus}
          options={[
            { value: "active", label: `${L.materials.filterStatus}: ${L.common.all}` },
            ...MATERIAL_STATUSES.map((s) => ({ value: s, label: L.materialStatuses[s] })),
          ]}
        />
      </div>
      <label className="mb-4 flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} />
        {L.materials.favourites}
      </label>

      {list.length === 0 ? (
        <Card>
          <p className="text-sm text-muted">{data.materials.length === 0 ? L.materials.noMaterials : L.common.noResults}</p>
        </Card>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((m) => (
            <MaterialCard key={m.id} material={m} units={data.units.filter((u) => u.materialId === m.id)} lastStudied={lastDate(data.activities, m.id)} langColor={langById.get(m.languageId)?.color} langName={langById.get(m.languageId)?.name} />
          ))}
        </ul>
      )}
    </>
  );
}

function lastDate(activities: { materialId: string; date: string }[], materialId: string): string | undefined {
  return activities.filter((a) => a.materialId === materialId).reduce<string | undefined>((max, a) => (!max || a.date > max ? a.date : max), undefined);
}

function MaterialCard({
  material,
  units,
  lastStudied,
  langColor,
  langName,
}: {
  material: Material;
  units: { status: string; prompt?: string; content?: string }[];
  lastStudied?: string;
  langColor?: string;
  langName?: string;
}) {
  const { t } = useI18n();
  const L = t.learn;
  const ready = units.filter(isUnitReady);
  const mastered = ready.filter((u) => u.status === "mastered").length;
  const started = ready.filter((u) => u.status !== "new").length;
  return (
    <li>
      <Link href={material.courseKey === JA_BOOK_COURSE ? "/grammar/sentences/" : `/materials/view/?id=${material.id}`} className="block h-full rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors hover:border-primary/50">
        <div className="mb-2 flex items-start gap-2">
          <LanguageDot color={langColor ?? "#94a3b8"} className="mt-2" />
          <p className="flex-1 font-semibold">{material.title}</p>
          {material.isFavourite && <Star className="size-4 fill-warning text-warning" aria-label={L.materials.favourite} />}
        </div>
        <div className="mb-3 flex flex-wrap gap-1.5">
          <Badge>{langName}</Badge>
          <Badge>{L.materialTypes[material.type]}</Badge>
          {material.estimatedLevel && <Badge>{material.estimatedLevel}</Badge>}
          <Badge tone={material.status === "in_progress" ? "primary" : material.status === "completed" ? "success" : "muted"}>{L.materialStatuses[material.status]}</Badge>
        </div>
        {units.length > 0 && (
          <>
            <ProgressBar value={mastered} max={ready.length || 1} color={langColor} label={L.materials.progress} />
            <p className="mt-1.5 text-xs text-muted tabular-nums">
              {L.unitStatuses.mastered} {mastered} · {L.unitStatuses.learning} {started - mastered} · {fmt(L.materials.readyCount, { ready: ready.length, total: units.length })}
            </p>
          </>
        )}
        <p className="mt-2 text-xs text-muted">
          {L.materials.lastStudied}: {lastStudied ?? L.materials.never}
        </p>
      </Link>
    </li>
  );
}

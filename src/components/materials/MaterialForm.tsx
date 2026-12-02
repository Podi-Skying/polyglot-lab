"use client";

import { useState } from "react";
import { LEARNING_METHODS, MATERIAL_TYPES, type Language, type LearningMethod, type Material, type MaterialType } from "@/types";
import { Button, Field, Select, inputClass, textareaClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { saveMaterial } from "@/lib/db/learning";

const DEFAULT_METHODS: Record<MaterialType, LearningMethod[]> = {
  textbook: ["chunks", "vocabulary"],
  listening: ["listening", "speaking"],
  reading: ["reading"],
  real_life: ["chunks", "speaking"],
  personal: ["chunks", "vocabulary"],
};

export function MaterialForm({ languages, initial, onDone }: { languages: Language[]; initial?: Material; onDone: (id?: string) => void }) {
  const { t } = useI18n();
  const L = t.learn;
  const F = L.materials.fields;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [languageId, setLanguageId] = useState(initial?.languageId ?? languages[0]?.id ?? "");
  const [type, setType] = useState<MaterialType>(initial?.type ?? "textbook");
  const [estimatedLevel, setLevel] = useState(initial?.estimatedLevel ?? "");
  const [sourceUrl, setUrl] = useState(initial?.sourceUrl ?? "");
  const [author, setAuthor] = useState(initial?.author ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [methods, setMethods] = useState<LearningMethod[]>(initial?.learningMethods ?? DEFAULT_METHODS.textbook);
  const urlOk = !sourceUrl.trim() || /^https?:\/\/\S+$/i.test(sourceUrl.trim());
  const valid = title.trim() && languageId && urlOk;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const url = sourceUrl.trim() || undefined;
    const id = await saveMaterial({
      id: initial?.id,
      title: title.trim().slice(0, 300),
      languageId,
      type,
      sourceType: initial?.sourceType ?? (url ? "url" : "manual"),
      sourceUrl: url,
      fileName: initial?.fileName,
      author: author.trim() || undefined,
      estimatedLevel: estimatedLevel.trim() || undefined,
      description: description.trim() || undefined,
      learningMethods: methods,
      status: initial?.status ?? "not_started",
      isFavourite: initial?.isFavourite ?? false,
      courseKey: initial?.courseKey,
    });
    onDone(id);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label={F.title} htmlFor="mat-title">
          <input id="mat-title" required maxLength={300} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
      </div>
      <Field label={L.common.language} htmlFor="mat-lang">
        <Select id="mat-lang" value={languageId} onChange={setLanguageId} options={languages.map((l) => ({ value: l.id, label: l.name }))} />
      </Field>
      <Field label={F.type} htmlFor="mat-type">
        <Select
          id="mat-type"
          value={type}
          onChange={(v) => {
            setType(v);
            if (!initial) setMethods(DEFAULT_METHODS[v]);
          }}
          options={MATERIAL_TYPES.map((m) => ({ value: m, label: L.materialTypes[m] }))}
        />
      </Field>
      <Field label={`${F.level} ${L.common.optional}`} htmlFor="mat-level">
        <input id="mat-level" maxLength={50} className={inputClass} value={estimatedLevel} onChange={(e) => setLevel(e.target.value)} />
      </Field>
      <Field label={`${F.author} ${L.common.optional}`} htmlFor="mat-author">
        <input id="mat-author" maxLength={200} className={inputClass} value={author} onChange={(e) => setAuthor(e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={`${F.url} ${L.common.optional}`} htmlFor="mat-url" hint={urlOk ? L.materials.urlNote : "https://…"}>
          <input id="mat-url" type="url" inputMode="url" maxLength={2000} className={inputClass} value={sourceUrl} onChange={(e) => setUrl(e.target.value)} aria-invalid={!urlOk} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={`${F.description} ${L.common.optional}`} htmlFor="mat-desc">
          <textarea id="mat-desc" maxLength={5000} className={`${textareaClass} min-h-16`} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className="mb-1.5 text-sm font-medium">{F.methods}</legend>
        <div className="flex flex-wrap gap-2">
          {LEARNING_METHODS.map((m) => {
            const on = methods.includes(m);
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                onClick={() => setMethods(on ? methods.filter((x) => x !== m) : [...methods, m])}
                className={`min-h-10 rounded-full border px-3 text-sm transition-colors ${on ? "border-primary bg-primary/10 text-primary" : "border-border text-muted hover:text-text"}`}
              >
                {t.methods[m]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" variant="primary" disabled={!valid}>
          {L.common.save}
        </Button>
        <Button variant="ghost" onClick={() => onDone()}>
          {L.common.cancel}
        </Button>
      </div>
    </form>
  );
}

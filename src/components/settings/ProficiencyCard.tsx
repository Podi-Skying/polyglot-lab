"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { AppSettings, ProficiencyRecord } from "@/types";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import { updateSettings } from "@/lib/db/actions";
import { recordsFor, removeProficiency, saveProficiency } from "@/lib/game/proficiency";
import { newId } from "@/lib/id";

const LANGS = [
  { id: "lang-en", name: "English", scale: "CEFR", exams: "IELTS" },
  { id: "lang-ja", name: "日本語", scale: "JLPT", exams: "JLPT" },
] as const;

/**
 * Character name and language level records. Self-assessment and exam results are separate records,
 * each with its own date; saving one never touches another. The placement estimate isn't entered here:
 * it is computed from re-test answers on the home page.
 */
export function ProficiencyCard({ settings }: { settings: AppSettings }) {
  const { t } = useI18n();
  const H = t.learn.home;
  const [name, setName] = useState(settings.characterName ?? "");
  return (
    <Card aria-labelledby="prof" className="lg:col-span-2">
      <h2 id="prof" className="mb-1 text-lg font-semibold">
        {H.profTitle}
      </h2>
      <p className="mb-4 text-sm text-muted">{H.profIntro}</p>
      <form
        className="mb-6 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void updateSettings({ characterName: name.trim() || undefined });
        }}
      >
        <div className="flex-1">
          <Field label={H.characterName} htmlFor="char-name" hint={H.characterHint}>
            <input id="char-name" className={inputClass} value={name} maxLength={40} placeholder={H.defaultName} onChange={(e) => setName(e.target.value)} />
          </Field>
        </div>
        <Button type="submit" className="mb-[1.375rem]">
          {H.profSave}
        </Button>
      </form>
      <div className="grid gap-6 md:grid-cols-2">
        {LANGS.map((l) => (
          <section key={l.id} aria-label={l.name} className="space-y-4">
            <h3 className="font-semibold">{l.name}</h3>
            <RecordForm key={`self-${l.id}`} title={H.profSelf} record={recordsFor(settings, l.id, "self").at(-1)} base={{ id: `prof-${l.id}-self`, languageId: l.id, source: "self", framework: l.scale }} />
            <div>
              <h4 className="mb-2 text-sm font-medium">{H.profExam}</h4>
              <ul className="mb-3 space-y-1 text-sm">
                {recordsFor(settings, l.id, "official").map((r) => (
                  <li key={r.id} className="flex items-center gap-2 rounded-lg bg-surface-muted px-3 py-1.5">
                    <span className="flex-1">
                      {r.framework} {r.value}
                      {(r.assessedOn || r.note) && <span className="ml-2 text-xs text-muted">{[r.assessedOn, r.note].filter(Boolean).join(" · ")}</span>}
                    </span>
                    <button type="button" aria-label={`${H.profRemove}: ${r.framework} ${r.value}`} onClick={() => void removeProficiency(r.id)} className="inline-flex size-9 items-center justify-center rounded-full text-muted hover:bg-white/5 hover:text-text">
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
              <RecordForm key={`exam-${l.id}-${recordsFor(settings, l.id, "official").length}`} title={H.profAddExam} base={{ id: "", languageId: l.id, source: "official", framework: l.exams }} />
            </div>
          </section>
        ))}
      </div>
    </Card>
  );
}

function RecordForm({ title, record, base }: { title: string; record?: ProficiencyRecord; base: Pick<ProficiencyRecord, "id" | "languageId" | "source" | "framework"> }) {
  const { t } = useI18n();
  const H = t.learn.home;
  const [framework, setFramework] = useState(record?.framework ?? base.framework);
  const [value, setValue] = useState(record?.value ?? "");
  const [date, setDate] = useState(record?.assessedOn ?? "");
  const [note, setNote] = useState(record?.note ?? "");
  const [saved, setSaved] = useState(false);
  const key = `${base.languageId}-${base.source}`;
  return (
    <form
      className="space-y-2 rounded-xl border border-border p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        void saveProficiency({
          id: base.id || `prof-${newId()}`,
          languageId: base.languageId,
          source: base.source,
          framework: framework.trim() || base.framework,
          value: value.trim(),
          assessedOn: date || undefined,
          note: note.trim() || undefined,
        }).then(() => setSaved(true));
      }}
    >
      <p className="text-sm font-medium">{title}</p>
      <div className="grid grid-cols-2 gap-2">
        <Field label={H.profFramework} htmlFor={`${key}-fw`}>
          <input id={`${key}-fw`} className={inputClass} value={framework} maxLength={20} onChange={(e) => (setFramework(e.target.value), setSaved(false))} />
        </Field>
        <Field label={H.profValue} htmlFor={`${key}-v`}>
          <input id={`${key}-v`} className={inputClass} value={value} maxLength={40} required onChange={(e) => (setValue(e.target.value), setSaved(false))} />
        </Field>
        <Field label={H.profDate} htmlFor={`${key}-d`}>
          <input id={`${key}-d`} type="date" className={inputClass} value={date} onChange={(e) => (setDate(e.target.value), setSaved(false))} />
        </Field>
        <Field label={H.profNote} htmlFor={`${key}-n`}>
          <input id={`${key}-n`} className={inputClass} value={note} maxLength={200} onChange={(e) => (setNote(e.target.value), setSaved(false))} />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm" disabled={!value.trim()}>
          {H.profSave}
        </Button>
        {saved && (
          <span role="status" className="text-xs text-[var(--success)]">
            {fmt(H.profSaved, {})}
          </span>
        )}
      </div>
    </form>
  );
}

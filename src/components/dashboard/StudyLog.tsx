"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  LEARNING_METHODS,
  type Language,
  type LearningMethod,
  type StudySession,
} from "@/types";
import { Button, Card, Field, LanguageDot, inputClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { deleteStudySession, logStudySession } from "@/lib/db/actions";

export function StudyLog({
  sessions,
  languages,
  date,
}: {
  sessions: StudySession[];
  languages: Language[];
  date: string;
}) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const active = languages.filter((l) => l.isActive);
  const [open, setOpen] = useState(false);
  const [languageId, setLanguageId] = useState(
    active[0]?.id ?? languages[0]?.id ?? "",
  );
  const [method, setMethod] = useState<LearningMethod>("listening");
  const [minutes, setMinutes] = useState(15);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  // Opened from Today's "⋯ → log extra study" (/stats/?log=1).
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("log")) {
      setOpen(true);
      cardRef.current?.scrollIntoView({ block: "start" });
    }
  }, []);

  const byId = new Map(languages.map((l) => [l.id, l]));
  const sorted = [...sessions].sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt),
  );
  const valid = languageId && minutes > 0 && minutes <= 600;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    await logStudySession({
      date,
      languageId,
      method,
      durationMinutes: Math.round(minutes),
      notes: notes.trim() || undefined,
    });
    setNotes("");
    setStatus(t.dashboard.extraLogged);
    setOpen(false);
    setTimeout(() => setStatus(null), 2500);
  }

  return (
    <div ref={cardRef}>
      <Card aria-labelledby="log-title">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="log-title" className="text-lg font-semibold">
            {t.dashboard.todaySessions}
          </h2>
          {!open && languages.length > 0 && (
            <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
              <Plus className="size-4" aria-hidden />
              {t.dashboard.logExtra}
            </Button>
          )}
        </div>

        {status && (
          <p role="status" className="mb-3 text-sm text-success">
            {status}
          </p>
        )}

        {open && (
          <form
            onSubmit={submit}
            className="mb-4 grid gap-3 rounded-xl bg-surface-muted p-4 sm:grid-cols-2"
          >
            <Field label={t.dashboard.language} htmlFor="log-lang">
              <select
                id="log-lang"
                className={inputClass}
                value={languageId}
                onChange={(e) => setLanguageId(e.target.value)}
              >
                {languages.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.dashboard.method} htmlFor="log-method">
              <select
                id="log-method"
                className={inputClass}
                value={method}
                onChange={(e) => setMethod(e.target.value as LearningMethod)}
              >
                {LEARNING_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {t.methods[m]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.dashboard.minutes} htmlFor="log-min">
              <input
                id="log-min"
                type="number"
                inputMode="numeric"
                min={1}
                max={600}
                className={inputClass}
                value={Number.isFinite(minutes) ? minutes : ""}
                onChange={(e) => setMinutes(e.target.valueAsNumber)}
              />
            </Field>
            <Field label={t.dashboard.notes} htmlFor="log-notes">
              <input
                id="log-notes"
                maxLength={500}
                className={inputClass}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <Button type="submit" variant="primary" disabled={!valid}>
                {t.dashboard.save}
              </Button>
              <Button variant="ghost" onClick={() => setOpen(false)}>
                {t.dashboard.cancel}
              </Button>
            </div>
          </form>
        )}

        {sorted.length === 0 ? (
          <p className="text-sm text-muted">—</p>
        ) : (
          <ul className="space-y-1">
            {sorted.map((s) => {
              const lang = byId.get(s.languageId);
              return (
                <li
                  key={s.id}
                  className="flex items-center gap-3 rounded-lg px-1 py-1.5 text-sm"
                >
                  <LanguageDot color={lang?.color ?? "#94a3b8"} />
                  <span className="min-w-0 flex-1 truncate">
                    {lang?.name} · {t.methods[s.method]}
                    {s.notes && (
                      <span className="text-muted"> — {s.notes}</span>
                    )}
                  </span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs ${s.source === "timer" ? "bg-success/10 text-success" : "bg-surface-muted text-muted"}`}
                  >
                    {s.source === "timer"
                      ? s.short
                        ? `${E.sourceTimer} · ${E.shortSession}`
                        : E.sourceTimer
                      : E.sourceSelf}
                  </span>
                  <span className="w-14 shrink-0 text-right tabular-nums text-muted">
                    {Math.round(s.durationMinutes * 10) / 10} {t.min}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteStudySession(s.id)}
                    aria-label={t.dashboard.deleteSession}
                    title={t.dashboard.deleteSession}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted hover:bg-error/10 hover:text-error"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

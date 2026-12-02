"use client";

import { useState } from "react";
import { ChevronDown, Pause, Play, Trash2 } from "lucide-react";
import { LEARNING_METHODS, type Language, type LearningMethod } from "@/types";
import { Button, Card, Field, LanguageDot, inputClass } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import { allocateMinutes } from "@/lib/scheduling/allocate";
import { deleteLanguage, renormaliseActive, requestReplan, saveLanguages } from "@/lib/db/actions";
import { DEFAULT_WEIGHTS_EN, DEFAULT_WEIGHTS_GENERIC, DEFAULT_WEIGHTS_JA } from "@/data/seed/defaults";

function defaultWeightsFor(code: string) {
  if (code === "en") return DEFAULT_WEIGHTS_EN;
  if (code === "ja") return DEFAULT_WEIGHTS_JA;
  return DEFAULT_WEIGHTS_GENERIC;
}

export function LanguageCard({ lang, dailyMinutes, today }: { lang: Language; dailyMinutes: number; today: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const perMethod = allocateMinutes(dailyMinutes, lang.methodWeights);
  const weightSum = LEARNING_METHODS.reduce((s, m) => s + lang.methodWeights[m], 0);

  const save = async (changes: Partial<Language>, replan = false) => {
    await saveLanguages([{ id: lang.id, changes }]);
    if (replan) requestReplan(today);
  };

  async function toggleActive() {
    await saveLanguages([{ id: lang.id, changes: { isActive: !lang.isActive } }]);
    await renormaliseActive();
    requestReplan(today, 0);
  }

  async function setWeight(method: LearningMethod, value: number) {
    if (!Number.isFinite(value)) return;
    await save({ methodWeights: { ...lang.methodWeights, [method]: Math.min(100, Math.max(0, Math.round(value))) } }, true);
  }

  async function remove() {
    if (!window.confirm(fmt(t.languages.removeConfirm, { name: lang.name }))) return;
    await deleteLanguage(lang.id);
    requestReplan(today, 0);
  }

  const id = (f: string) => `${lang.id}-${f}`;

  return (
    <Card as="article" aria-labelledby={id("title")} className={lang.isActive ? "" : "opacity-80"}>
      <div className="flex flex-wrap items-start gap-3">
        <div className="mt-1.5">
          <LanguageDot color={lang.color} className="size-3.5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={id("title")} className="text-lg font-semibold">
            {lang.name} <span className="text-sm font-normal text-muted">{lang.nativeName}</span>
          </h3>
          <p className="text-sm text-muted">
            {lang.isActive ? (
              <>
                {lang.priority}% · {dailyMinutes} {t.min} {t.languages.perDay}
              </>
            ) : (
              t.languages.pausedNote
            )}
          </p>
          {lang.goal && <p className="mt-1 text-sm">{lang.goal}</p>}
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${
            lang.isActive ? "bg-success/10 text-success" : "bg-surface-muted text-muted"
          }`}
        >
          {lang.isActive ? t.languages.active : t.languages.paused}
        </span>
      </div>

      {lang.isActive && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label={t.languages.methodSplit}>
          {LEARNING_METHODS.filter((m) => perMethod[m] > 0).map((m) => (
            <li key={m} className="rounded-lg bg-surface-muted px-2.5 py-1 text-xs">
              {t.methods[m]} <span className="font-semibold tabular-nums">{perMethod[m]}</span> {t.min}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" aria-expanded={open} aria-controls={id("panel")} onClick={() => setOpen((o) => !o)}>
          <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
          {open ? t.languages.done : t.languages.edit}
        </Button>
        <Button size="sm" variant="ghost" onClick={toggleActive}>
          {lang.isActive ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          {lang.isActive ? t.languages.pause : t.languages.resume}
        </Button>
      </div>

      {open && (
        <div id={id("panel")} className="mt-5 space-y-6 border-t border-border pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.languages.currentLevel} htmlFor={id("cur")}>
              <input id={id("cur")} maxLength={100} className={inputClass} defaultValue={lang.currentLevel}
                onBlur={(e) => e.target.value !== lang.currentLevel && save({ currentLevel: e.target.value.trim() })} />
            </Field>
            <Field label={t.languages.targetLevel} htmlFor={id("tgt")}>
              <input id={id("tgt")} maxLength={100} className={inputClass} defaultValue={lang.targetLevel}
                onBlur={(e) => e.target.value !== lang.targetLevel && save({ targetLevel: e.target.value.trim() })} />
            </Field>
            <Field label={t.languages.goal} htmlFor={id("goal")}>
              <input id={id("goal")} maxLength={300} className={inputClass} defaultValue={lang.goal}
                onBlur={(e) => e.target.value !== lang.goal && save({ goal: e.target.value.trim() })} />
            </Field>
            <Field label={t.languages.startDate} htmlFor={id("start")}>
              <input id={id("start")} type="date" className={inputClass} defaultValue={lang.startDate}
                onChange={(e) => e.target.value && save({ startDate: e.target.value })} />
            </Field>
          </div>

          <fieldset>
            <legend className="text-sm font-medium">{t.languages.methodSplit}</legend>
            <p className="mb-3 text-xs text-muted">{t.languages.methodSplitHint}</p>
            <div className="space-y-3">
              {LEARNING_METHODS.map((m) => (
                <div key={m} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[10rem_1fr_auto]">
                  <label htmlFor={id(`w-${m}`)} className="text-sm">
                    {t.methods[m]}
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    aria-hidden
                    tabIndex={-1}
                    value={lang.methodWeights[m]}
                    onChange={(e) => setWeight(m, e.target.valueAsNumber)}
                    className="order-last col-span-2 w-full sm:order-none sm:col-span-1"
                    style={{ accentColor: lang.color }}
                  />
                  <div className="flex items-center gap-1">
                    <input
                      id={id(`w-${m}`)}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      className={`${inputClass} h-9 w-16 text-right tabular-nums`}
                      value={lang.methodWeights[m]}
                      onChange={(e) => setWeight(m, e.target.valueAsNumber)}
                    />
                    <span className="w-4 text-xs text-muted">%</span>
                  </div>
                </div>
              ))}
            </div>
            {weightSum !== 100 && <p className="mt-3 text-xs text-warning">{fmt(t.languages.sumWarning, { sum: weightSum })}</p>}
            <Button size="sm" variant="ghost" className="mt-3" onClick={() => save({ methodWeights: { ...defaultWeightsFor(lang.code) } }, true)}>
              {t.languages.resetSplit}
            </Button>
          </fieldset>

          <div className="border-t border-border pt-4">
            <Button size="sm" variant="danger" onClick={remove}>
              <Trash2 className="size-4" aria-hidden />
              {t.languages.remove}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

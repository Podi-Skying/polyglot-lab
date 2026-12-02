"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import type { Language } from "@/types";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { DEFAULT_WEIGHTS_GENERIC, LANGUAGE_PRESETS } from "@/data/seed/defaults";
import { addLanguage, requestReplan } from "@/lib/db/actions";
import { newId } from "@/lib/id";

const CUSTOM = "__custom";

export function AddLanguage({ languages, today }: { languages: Language[]; today: string }) {
  const { t } = useI18n();
  const taken = new Set(languages.map((l) => l.code));
  const presets = LANGUAGE_PRESETS.filter((p) => !taken.has(p.code));
  const [choice, setChoice] = useState(presets[0]?.code ?? CUSTOM);
  const [customName, setCustomName] = useState("");
  const [customNative, setCustomNative] = useState("");

  const isCustom = choice === CUSTOM || !presets.some((p) => p.code === choice);
  const canAdd = isCustom ? customName.trim().length > 0 : true;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!canAdd) return;
    const now = new Date().toISOString();
    const preset = presets.find((p) => p.code === choice);
    const activeCount = languages.filter((l) => l.isActive).length;
    await addLanguage({
      id: newId(),
      code: preset?.code ?? `custom-${Date.now().toString(36)}`,
      name: preset?.name ?? customName.trim(),
      nativeName: preset?.nativeName ?? (customNative.trim() || customName.trim()),
      // Start with an even share; renormalisation rescales the others.
      priority: Math.round(100 / (activeCount + 1)),
      currentLevel: "Beginner",
      targetLevel: "",
      goal: "",
      isActive: true,
      startDate: today,
      color: preset?.color ?? "#64748B",
      methodWeights: { ...DEFAULT_WEIGHTS_GENERIC },
      order: Math.max(-1, ...languages.map((l) => l.order)) + 1,
      createdAt: now,
      updatedAt: now,
    });
    setCustomName("");
    setCustomNative("");
    requestReplan(today, 0);
  }

  return (
    <Card aria-labelledby="add-lang-title">
      <h2 id="add-lang-title" className="text-lg font-semibold">
        {t.languages.addLanguage}
      </h2>
      <p className="mb-4 text-sm text-muted">{t.languages.addLanguageHint}</p>
      <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t.dashboard.language} htmlFor="add-lang">
            <select id="add-lang" className={inputClass} value={isCustom ? CUSTOM : choice} onChange={(e) => setChoice(e.target.value)}>
              {presets.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name} · {p.nativeName}
                </option>
              ))}
              <option value={CUSTOM}>…</option>
            </select>
          </Field>
          {isCustom && (
            <>
              <Field label={t.dashboard.language} htmlFor="add-name">
                <input id="add-name" maxLength={50} className={inputClass} value={customName} onChange={(e) => setCustomName(e.target.value)} />
              </Field>
              <Field label="Native name" htmlFor="add-native">
                <input id="add-native" maxLength={50} className={inputClass} value={customNative} onChange={(e) => setCustomNative(e.target.value)} />
              </Field>
            </>
          )}
        </div>
        <Button type="submit" variant="primary" disabled={!canAdd}>
          <Plus className="size-4" aria-hidden />
          {t.languages.add}
        </Button>
      </form>
    </Card>
  );
}

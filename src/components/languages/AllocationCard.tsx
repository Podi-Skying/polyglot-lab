"use client";

import type { AppSettings, Language } from "@/types";
import { Card, LanguageDot, inputClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { languageMinutes } from "@/lib/scheduling/plan";
import { rebalancePriorities } from "@/lib/scheduling/priorities";
import { requestReplan, saveLanguages, updateSettings } from "@/lib/db/actions";

export function AllocationCard({ settings, languages, today }: { settings: AppSettings; languages: Language[]; today: string }) {
  const { t } = useI18n();
  const active = languages.filter((l) => l.isActive);
  const minutes = languageMinutes(settings.dailyTargetMinutes, active);

  async function setTotal(value: number) {
    if (!Number.isFinite(value)) return;
    await updateSettings({ dailyTargetMinutes: Math.min(600, Math.max(0, Math.round(value))) });
    requestReplan(today);
  }

  async function setPriority(id: string, value: number) {
    const next = rebalancePriorities(active, id, value);
    await saveLanguages(Object.entries(next).map(([lid, priority]) => ({ id: lid, changes: { priority } })));
    requestReplan(today);
  }

  return (
    <Card aria-labelledby="alloc-title">
      <h2 id="alloc-title" className="mb-4 text-lg font-semibold">
        {t.languages.allocation}
      </h2>

      <div className="mb-6">
        <div className="mb-2 flex items-center justify-between gap-3">
          <label htmlFor="daily-total" className="text-sm font-medium">
            {t.languages.dailyTotal}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={600}
              step={5}
              aria-label={t.languages.dailyTotal}
              className={`${inputClass} h-9 w-20 text-right tabular-nums`}
              value={settings.dailyTargetMinutes}
              onChange={(e) => setTotal(e.target.valueAsNumber)}
            />
            <span className="text-sm text-muted">{t.min}</span>
          </div>
        </div>
        <input
          id="daily-total"
          type="range"
          min={15}
          max={300}
          step={5}
          value={Math.min(300, Math.max(15, settings.dailyTargetMinutes))}
          onChange={(e) => setTotal(e.target.valueAsNumber)}
          className="w-full accent-[var(--primary)]"
        />
      </div>

      {active.length > 0 && (
        <>
          <div className="mb-5 flex h-3 overflow-hidden rounded-full" aria-hidden>
            {active.map((l) => (
              <div key={l.id} style={{ width: `${l.priority}%`, background: l.color }} className="transition-[width]" />
            ))}
          </div>
          <ul className="space-y-5">
            {active.map((l) => (
              <li key={l.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <label htmlFor={`prio-${l.id}`} className="flex items-center gap-2 font-medium">
                    <LanguageDot color={l.color} />
                    {l.name}
                  </label>
                  <span className="tabular-nums text-muted">
                    <span className="font-semibold text-text">{l.priority}%</span> · {minutes[l.id] ?? 0} {t.min}
                  </span>
                </div>
                <input
                  id={`prio-${l.id}`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={l.priority}
                  disabled={active.length < 2}
                  onChange={(e) => setPriority(l.id, e.target.valueAsNumber)}
                  className="w-full"
                  style={{ accentColor: l.color }}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { FileUp, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { SINS } from "@/data/realms";
import { applyImport, fillMissingDefinitions, planImport, type ImportPlan, type ImportResult } from "@/lib/import/leitner";
import { useModal } from "@/hooks/useModal";
import { useNames } from "@/lib/names";
import { realmGhost, realmPrimary, realmSecondary } from "./ui";
import { art } from "./Art";

/**
 * Import a Leitner word sheet (CSV from Google Sheets, or JSON). Shows what
 * will happen before anything is written; the data stays in this browser.
 */
export function ImportSheet({ languageId, onClose }: { languageId: string; onClose: () => void }) {
  const { t } = useI18n();
  const N = useNames();
  const I = t.learn.game.import;
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [fill, setFill] = useState<{ done: number; total: number; filled?: number } | null>(null);
  const abort = useRef<AbortController | null>(null);

  const dialog = useModal<HTMLDivElement>(onClose, busy);
  useEffect(() => () => abort.current?.abort(), []);

  const read = async (file: File) => {
    setError(null);
    setResult(null);
    try {
      const p = planImport(await file.text());
      if (p.rows.length === 0) setError(I.empty);
      setPlan(p);
    } catch {
      setError(I.unreadable);
      setPlan(null);
    }
  };

  const confirm = async () => {
    if (!plan) return;
    setBusy(true);
    try {
      setResult(await applyImport(plan.rows, languageId));
    } finally {
      setBusy(false);
    }
  };

  const fillIn = async () => {
    abort.current = new AbortController();
    setFill({ done: 0, total: plan?.missingDefinition ?? 0 });
    const filled = await fillMissingDefinitions(languageId, (done, total) => setFill({ done, total }), abort.current.signal);
    setFill((f) => (f ? { ...f, filled } : f));
  };

  return (
    <div className="realm-scrim fixed inset-0 z-40 flex items-end justify-center bg-black/60 backdrop-blur-[2px] sm:items-center" onClick={() => !busy && onClose()}>
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={I.title}
        className="realm realm-rise outline-none max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl border border-white/10 p-6 sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">{I.title}</h2>
            <p className="mt-1 text-sm text-muted">{I.body}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={t.learn.common.close} className="rounded-full p-2 text-muted hover:bg-white/5">
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {!result && (
          <label className={`${realmSecondary} mt-4 w-full cursor-pointer`}>
            <FileUp className="size-5" aria-hidden />
            {plan ? I.chooseAnother : I.choose}
            <input type="file" accept=".csv,.json,text/csv,application/json" className="sr-only" onChange={(e) => e.target.files?.[0] && void read(e.target.files[0])} />
          </label>
        )}
        {error && <p className="mt-3 rounded-xl bg-[var(--error)]/10 p-3 text-sm">{error}</p>}

        {plan && plan.rows.length > 0 && !result && (
          <div className="mt-4 space-y-3 text-sm">
            <p className="font-display text-lg">{fmt(I.found, { n: plan.rows.length })}</p>
            <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {SINS.map((s) => (
                <li key={s.id} className="rounded-lg bg-black/30 px-2 py-1.5">
                  <span style={{ color: s.color }}>{N.sin(s)}</span> <span className="tabular-nums text-muted">{plan.bySin[s.id] ?? 0}</span>
                </li>
              ))}
            </ul>
            <ul className="space-y-1 text-muted">
              {plan.unclassified.length > 0 && <li>{fmt(I.unclassified, { n: plan.unclassified.length, words: plan.unclassified.slice(0, 8).join("、") })}</li>}
              {plan.duplicates.length > 0 && <li>{fmt(I.duplicates, { n: plan.duplicates.length })}</li>}
              {plan.skipped > 0 && <li>{fmt(I.skipped, { n: plan.skipped })}</li>}
              {plan.missingDefinition > 0 && <li>{fmt(I.missing, { n: plan.missingDefinition })}</li>}
            </ul>
            <p className="rounded-xl bg-white/5 p-3 text-text/85">{I.retestNote}</p>
            <button type="button" onClick={() => void confirm()} disabled={busy} className={`${realmPrimary} w-full`}>
              {fmt(I.confirm, { n: plan.rows.length })}
            </button>
          </div>
        )}

        {result && (
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art("cat-retest")} alt="" aria-hidden draggable={false} className="h-24 w-auto shrink-0 select-none" />
              <p className="font-display text-lg text-[var(--success)]">{fmt(I.done, { added: result.added, merged: result.merged })}</p>
            </div>
            {plan && plan.missingDefinition > 0 && !fill && (
              <>
                <p className="text-muted">{fmt(I.fillAsk, { n: plan.missingDefinition })}</p>
                <button type="button" onClick={() => void fillIn()} className={`${realmSecondary} w-full`}>
                  {I.fill}
                </button>
              </>
            )}
            {fill && (
              <div>
                <p className="text-muted tabular-nums">{fill.filled === undefined ? fmt(I.filling, { done: fill.done, total: fill.total }) : fmt(I.filled, { n: fill.filled })}</p>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div className="h-full bg-[var(--mist)] transition-[width]" style={{ width: `${fill.total ? (fill.done / fill.total) * 100 : 100}%` }} />
                </div>
                {fill.filled === undefined && (
                  <button type="button" onClick={() => abort.current?.abort()} className={`${realmGhost} mt-2`}>
                    {I.stop}
                  </button>
                )}
              </div>
            )}
            <button type="button" onClick={onClose} className={`${realmPrimary} w-full`}>
              {I.toRetest}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

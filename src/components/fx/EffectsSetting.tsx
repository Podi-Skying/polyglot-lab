"use client";

import { setFxChoice, useFxChoice, type FxLevel } from "@/lib/fx";
import { useFxText } from "./text";

/** The global "visual effects: full / reduced" switch (kept in this browser). */
export function EffectsSetting() {
  const X = useFxText();
  const choice = useFxChoice();
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span id="fx-setting" className="text-sm font-medium">
          {X.fxLabel}
        </span>
        <div role="radiogroup" aria-labelledby="fx-setting" className="inline-flex rounded-xl border border-border p-1">
          {(["full", "reduced"] as FxLevel[]).map((level) => (
            <button
              key={level}
              type="button"
              role="radio"
              aria-checked={choice === level}
              onClick={() => setFxChoice(level)}
              className={`min-h-9 rounded-lg px-3 text-sm transition-colors ${choice === level ? "bg-[var(--primary)]/15 text-text" : "text-muted hover:text-text"}`}
            >
              {level === "full" ? X.fxFull : X.fxReduced}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-muted">{X.fxHint}</p>
    </div>
  );
}

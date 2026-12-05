"use client";

import { setFxChoice, useFxChoice, type FxLevel } from "@/lib/fx";
import { setSfxChoice, useSfxChoice, type SfxChoice } from "@/lib/sfx";
import { useFxText } from "./text";

function Segmented<T extends string>({ id, label, value, options, onPick }: { id: string; label: string; value: T; options: { value: T; label: string }[]; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span id={id} className="text-sm font-medium">
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="inline-flex rounded-xl border border-border p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onPick(o.value)}
            className={`min-h-9 rounded-lg px-3 text-sm transition-colors ${value === o.value ? "bg-[var(--primary)]/15 text-text" : "text-muted hover:text-text"}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The global "visual effects: full / reduced" and "sound effects: on / off" switches (kept in this browser). */
export function EffectsSetting() {
  const X = useFxText();
  const choice = useFxChoice();
  const sound = useSfxChoice();
  return (
    <div className="space-y-4">
      <div>
        <Segmented<FxLevel> id="fx-setting" label={X.fxLabel} value={choice} onPick={setFxChoice} options={[{ value: "full", label: X.fxFull }, { value: "reduced", label: X.fxReduced }]} />
        <p className="mt-1 text-xs text-muted">{X.fxHint}</p>
      </div>
      <div>
        <Segmented<SfxChoice> id="sfx-setting" label={X.sfxLabel} value={sound} onPick={setSfxChoice} options={[{ value: "on", label: X.sfxOn }, { value: "off", label: X.sfxOff }]} />
        <p className="mt-1 text-xs text-muted">{X.sfxHint}</p>
      </div>
    </div>
  );
}

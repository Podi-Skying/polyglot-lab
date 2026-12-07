"use client";

import { useState } from "react";
import { Check } from "lucide-react";

/**
 * After a missed or revealed typed answer: type the right answer once, right away, to fix it in memory
 * (Kai, 2026-12-07). Practice only: nothing is recorded and the question still counts as missed.
 * The box turns green while what's typed is on track and red as soon as it goes off; Enter moves on.
 */

/** English only: quizzes carry no Chinese. */
const T = { label: "Type it once to remember it (this doesn't count)", done: "That's it. Press Enter to go on." };

const norm = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trimStart();

/** How far a retyped answer has got: "on" while it's a start of the target, "off" once it isn't. Pure. */
export function retypeState(typed: string, target: string): "empty" | "on" | "off" | "done" {
  const t = norm(typed);
  const a = norm(target).trim();
  if (!t) return "empty";
  if (t.trim() === a) return "done";
  return a.startsWith(t) ? "on" : "off";
}

export function RetypeDrill({ target, lang, onDone, id = "retype-drill" }: { target: string; lang?: string; onDone?: () => void; id?: string }) {
  const [typed, setTyped] = useState("");
  const state = retypeState(typed, target);
  return (
    <div className="mt-3">
      <label htmlFor={id} className="mb-1.5 block text-sm text-muted" lang="en">
        {T.label}
      </label>
      <div className="relative">
        <input
          id={id}
          lang={lang}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            // Enter never submits the surrounding form by accident; it moves on once the word is right, or if the box was left empty.
            e.preventDefault();
            e.stopPropagation();
            if ((state === "done" || state === "empty") && onDone) onDone();
          }}
          placeholder={target}
          autoFocus
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby={`${id}-status`}
          // The focus ring takes the state's colour too, so red/green shows while typing.
          style={state === "done" || state === "off" ? { outlineColor: state === "done" ? "var(--success)" : "var(--error)" } : undefined}
          className={`h-12 w-full rounded-xl border bg-black/30 px-4 pr-11 text-lg text-text outline-none placeholder:text-muted/40 ${
            state === "done" ? "border-[var(--success)]" : state === "off" ? "border-[var(--error)]" : state === "on" ? "border-[var(--gold)]/60" : "border-white/15 focus:border-[var(--gold)]/60"
          }`}
        />
        {state === "done" && <Check className="pointer-events-none absolute top-1/2 right-3.5 size-5 -translate-y-1/2 text-[var(--success)]" aria-hidden />}
      </div>
      <p id={`${id}-status`} role="status" className="mt-1 min-h-5 text-xs text-[var(--success)]" lang="en">
        {state === "done" ? T.done : ""}
      </p>
    </div>
  );
}

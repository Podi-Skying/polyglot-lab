"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { newId } from "@/lib/id";
import { REASONS, reportsDB, type ReportReason } from "@/lib/reports";

/**
 * "Something's off?": flag the line on screen (lib/reports.ts). Opens a small form under the button:
 * pick a reason, add a note if you like, save. English only, like the questions it sits beside.
 */
export function ReportButton({ text, context, className = "" }: { text: string; context?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>("unnatural");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const save = async () => {
    await reportsDB().reports.add({
      id: newId(),
      createdAt: new Date().toISOString(),
      page: typeof location === "undefined" ? "" : location.pathname.replace(/^\/polyglot-lab/, ""),
      text,
      reason,
      note: note.trim() || undefined,
      context,
    });
    setSaved(true);
    setOpen(false);
  };

  if (saved)
    return (
      <p className={`text-xs text-muted ${className}`} lang="en" role="status">
        Thanks. Saved to your reports.
      </p>
    );

  return (
    <div className={className} lang="en">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs text-muted hover:bg-white/5 hover:text-text"
      >
        <Flag className="size-3.5" aria-hidden />
        Something&apos;s off?
      </button>
      {open && (
        <div className="mt-1 space-y-2 rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="What's wrong?">
            {(Object.keys(REASONS) as ReportReason[]).map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={reason === r}
                onClick={() => setReason(r)}
                className={`min-h-9 rounded-lg border px-2.5 text-xs ${reason === r ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]" : "border-white/10 text-text/80"}`}
              >
                {REASONS[r]}
              </button>
            ))}
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            aria-label="Note"
            maxLength={300}
            className="h-10 w-full rounded-lg border border-white/15 bg-black/30 px-2.5 text-sm outline-none focus:border-[var(--gold)]"
          />
          <div className="flex gap-2">
            <button type="button" onClick={() => void save()} className="min-h-9 rounded-lg bg-[var(--gold)] px-3 text-xs font-medium text-black">
              Save report
            </button>
            <button type="button" onClick={() => setOpen(false)} className="min-h-9 rounded-lg px-3 text-xs text-muted hover:text-text">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

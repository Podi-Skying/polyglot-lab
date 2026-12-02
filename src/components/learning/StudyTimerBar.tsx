"use client";

import { Pause, Play, Timer } from "lucide-react";
import type { TimerStatus } from "@/lib/evidence/timer";
import { useI18n } from "@/i18n";

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

/** Visible, honest study timer: shows what is being counted and why it paused. */
export function StudyTimerBar({ activeMs, status, onPause }: { activeMs: number; status: TimerStatus; onPause: (paused: boolean) => void }) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const message = status === "idle" ? E.timerIdle : status === "hidden" ? E.timerHidden : status === "paused" ? E.timerPaused : E.timerActive;
  return (
    <div className="mb-4 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm" role="status" aria-live="polite" title={E.timerNote}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="flex items-center gap-1.5 font-medium">
          <Timer className={`size-4 ${status === "active" ? "text-success" : "text-muted"}`} aria-hidden />
          {E.timer}
          <span className="tabular-nums">{clock(activeMs)}</span>
        </span>
        <span className={`min-w-0 flex-1 text-xs ${status === "active" ? "text-muted" : "text-warning"}`}>{status === "active" ? "" : message}</span>
        <button
          type="button"
          onClick={() => onPause(status !== "paused")}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:bg-surface-muted hover:text-text"
        >
          {status === "paused" ? <Play className="size-3.5" aria-hidden /> : <Pause className="size-3.5" aria-hidden />}
          {status === "paused" ? E.resume : E.pause}
        </button>
      </div>
      <p className="sr-only">{E.timerNote}</p>
    </div>
  );
}

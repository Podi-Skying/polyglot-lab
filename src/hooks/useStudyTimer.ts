"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LearningMethod, StudySession } from "@/types";
import { getDB } from "@/lib/db";
import { newId } from "@/lib/id";
import { activeMinutes, input, setPaused, startTimer, tick, timerStatus, type TimerState, type TimerStatus } from "@/lib/evidence/timer";

export interface TimerContext {
  languageId: string;
  method: LearningMethod;
  materialId?: string;
  learningUnitId?: string;
  short?: boolean;
}

interface Entry {
  id: string;
  ctx: TimerContext;
  date: string;
  startedAt: string;
  state: TimerState;
  savedActiveMs: number;
}

const FLUSH_EVERY_MS = 10_000;
// Real input only. Mouse movement on its own is not evidence of study (spec §3.2).
const INPUT_EVENTS = ["keydown", "pointerdown", "wheel", "touchstart", "input", "play", "seeked"] as const;

const keyOf = (c: TimerContext) => [c.languageId, c.method, c.materialId ?? "", c.learningUnitId ?? "", c.short ? "s" : ""].join("|");
const visibleNow = () => typeof document === "undefined" || document.visibilityState === "visible";

/**
 * Automatic study timer (spec §3). Counts active time on the current page and
 * saves it as "timer" study sessions every few seconds, so a refresh or a closed
 * tab loses at most a few seconds. Sessions are written with put() by id, so
 * re-saving never double-counts. Pass `null` to stop timing (e.g. a finished review).
 */
export function useStudyTimer(ctx: TimerContext | null, date: string, idleAfterMs: number) {
  const entries = useRef(new Map<string, Entry>());
  const current = useRef<string | null>(null);
  const [view, setView] = useState<{ activeMs: number; status: TimerStatus }>({ activeMs: 0, status: "active" });
  const ctxKey = ctx ? keyOf(ctx) : null;
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const settle = useCallback(
    (now: number) => {
      const e = current.current ? entries.current.get(current.current) : undefined;
      if (e) e.state = tick(e.state, now, visibleNow(), idleAfterMs);
    },
    [idleAfterMs],
  );

  const flush = useCallback(async () => {
    const now = Date.now();
    settle(now);
    const rows: StudySession[] = [];
    for (const e of entries.current.values()) {
      if (e.state.activeMs < 1_000 || e.state.activeMs === e.savedActiveMs) continue;
      e.savedActiveMs = e.state.activeMs;
      rows.push({
        id: e.id,
        date: e.date,
        languageId: e.ctx.languageId,
        method: e.ctx.method,
        durationMinutes: activeMinutes(e.state.activeMs),
        source: "timer",
        materialId: e.ctx.materialId,
        learningUnitId: e.ctx.learningUnitId,
        startedAt: e.startedAt,
        lastActiveAt: new Date(Math.min(now, e.state.lastInput + idleAfterMs)).toISOString(),
        activeSeconds: Math.round(e.state.activeMs / 1000),
        idleSeconds: Math.round(e.state.idleMs / 1000),
        short: e.ctx.short || undefined,
        completedAt: new Date(now).toISOString(),
      });
    }
    if (rows.length) await getDB().studySessions.bulkPut(rows);
  }, [settle, idleAfterMs]);

  // Switch the running session when the context changes (e.g. next review card in another language).
  useEffect(() => {
    const now = Date.now();
    settle(now);
    current.current = ctxKey;
    const c = ctxRef.current;
    if (ctxKey && c && !entries.current.has(ctxKey)) {
      entries.current.set(ctxKey, { id: newId(), ctx: c, date, startedAt: new Date(now).toISOString(), state: startTimer(now), savedActiveMs: 0 });
    } else if (ctxKey) {
      const e = entries.current.get(ctxKey)!;
      e.state = { ...e.state, lastTick: now };
    }
    if (!ctxKey) void flush();
  }, [ctxKey, date, settle, flush]);

  useEffect(() => {
    const onInput = () => {
      const e = current.current ? entries.current.get(current.current) : undefined;
      if (e) e.state = input(e.state, Date.now(), visibleNow(), idleAfterMs);
    };
    const onVisibility = () => {
      settle(Date.now());
      if (!visibleNow()) void flush();
    };
    const opts = { capture: true, passive: true } as const;
    INPUT_EVENTS.forEach((ev) => window.addEventListener(ev, onInput, opts));
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onVisibility);
    const tickId = setInterval(() => {
      const now = Date.now();
      settle(now);
      const e = current.current ? entries.current.get(current.current) : undefined;
      let total = 0;
      entries.current.forEach((x) => (total += x.state.activeMs));
      setView({ activeMs: total, status: e ? timerStatus(e.state, now, visibleNow(), idleAfterMs) : "paused" });
    }, 1_000);
    const flushId = setInterval(() => void flush(), FLUSH_EVERY_MS);
    return () => {
      INPUT_EVENTS.forEach((ev) => window.removeEventListener(ev, onInput, opts));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onVisibility);
      clearInterval(tickId);
      clearInterval(flushId);
      void flush();
    };
  }, [idleAfterMs, settle, flush]);

  const pause = useCallback(
    (paused: boolean) => {
      const e = current.current ? entries.current.get(current.current) : undefined;
      if (!e) return;
      e.state = setPaused(e.state, paused, Date.now(), visibleNow(), idleAfterMs);
      setView((v) => ({ ...v, status: paused ? "paused" : "active" }));
      if (paused) void flush();
    },
    [idleAfterMs, flush],
  );

  return { activeMs: view.activeMs, status: ctx ? view.status : ("paused" as TimerStatus), pause };
}

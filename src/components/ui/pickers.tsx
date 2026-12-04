"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n";

/*
 * The app's own dropdown and date picker, drawn in the realm's style. The browser's native <select> list and
 * date popup are painted by the operating system (grey, system font) and can't be styled, so they broke
 * the look on every form. These keep the native keyboard behaviour: arrows, Home/End, Enter, Escape and
 * type-to-find in the list; arrows, Page Up/Down and Enter in the calendar.
 */

const trigger =
  "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 text-left text-sm text-text transition-[border-color,box-shadow] duration-150 hover:border-[var(--gold)]/50 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 aria-expanded:border-[var(--gold)]/70 aria-expanded:shadow-[0_0_0_3px_color-mix(in_srgb,var(--gold)_15%,transparent)]";

const panel =
  "picker-panel fixed z-[80] overflow-hidden rounded-xl border border-[var(--gold)]/35 bg-[#131c2a]/95 text-sm text-text shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md";

/** Where to put the popup: under the trigger, or above it when there is no room below. */
function usePlacement(open: boolean, anchor: React.RefObject<HTMLElement | null>, height: number, minWidth = 0) {
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  const place = useCallback(() => {
    const el = anchor.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const width = Math.max(r.width, minWidth);
    const below = window.innerHeight - r.bottom;
    const up = below < height + 12 && r.top > below;
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    setPos({ left, top: up ? r.top - 6 : r.bottom + 6, width, up });
  }, [anchor, height, minWidth]);
  useLayoutEffect(() => {
    if (!open) return;
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open, place]);
  return pos;
}

/** Closes the popup on a press outside both the trigger and the popup. */
function useOutside(open: boolean, refs: React.RefObject<HTMLElement | null>[], close: () => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (refs.some((r) => r.current?.contains(e.target as Node))) return;
      close();
    };
    document.addEventListener("pointerdown", down, true);
    return () => document.removeEventListener("pointerdown", down, true);
  }, [open, refs, close]);
}

/* --------------------------------- Select --------------------------------- */

export interface SelectOption<V extends string> {
  value: V;
  label: string;
}

export function Select<V extends string>({
  id,
  value,
  onChange,
  options,
  className = "",
  ariaLabel,
  disabled,
  triggerClassName,
}: {
  id?: string;
  value: V;
  onChange: (v: V) => void;
  options: SelectOption<V>[];
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
  /** Replaces the trigger's own look (for inline dropdowns inside a sentence). */
  triggerClassName?: string;
}) {
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const typed = useRef({ text: "", at: 0 });
  const current = options.findIndex((o) => o.value === value);
  const height = Math.min(options.length * 40 + 8, 288);
  const pos = usePlacement(open, btn, height);
  const close = useCallback(() => setOpen(false), []);
  useOutside(open, [btn, list], close);

  const show = () => {
    if (disabled) return;
    setActive(Math.max(0, current));
    setOpen(true);
  };
  const pick = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    setOpen(false);
    btn.current?.focus();
  };
  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const find = (key: string) => {
    const now = Date.now();
    typed.current = { text: (now - typed.current.at < 700 ? typed.current.text : "") + key.toLowerCase(), at: now };
    const start = open ? active : Math.max(0, current);
    for (let k = 0; k < options.length; k++) {
      const i = (start + (typed.current.text.length > 1 ? 0 : 1) + k) % options.length;
      if (options[i].label.toLowerCase().startsWith(typed.current.text)) return i;
    }
    return -1;
  };

  const onKey = (e: React.KeyboardEvent) => {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
        const i = find(e.key);
        if (i >= 0) onChange(options[i].value);
      }
      return;
    }
    const go = (i: number) => {
      e.preventDefault();
      setActive(Math.min(last, Math.max(0, i)));
    };
    if (e.key === "ArrowDown") go(active + 1);
    else if (e.key === "ArrowUp") go(active - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(last);
    else if (e.key === "PageDown") go(active + 6);
    else if (e.key === "PageUp") go(active - 6);
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(active);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") setOpen(false);
    else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const i = find(e.key);
      if (i >= 0) setActive(i);
    }
  };

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
        className={`${triggerClassName ?? trigger} ${className}`}
      >
        <span className="min-w-0 truncate">{options[current]?.label ?? ""}</span>
        <ChevronDown className={`size-4 shrink-0 text-[var(--gold)]/80 transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      {open &&
        pos &&
        createPortal(
          <ul
            ref={list}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            tabIndex={-1}
            className={`${panel} max-h-72 overflow-y-auto p-1 ${pos.up ? "picker-up" : ""}`}
            style={{ left: pos.left, width: Math.max(pos.width, 160), ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }}
          >
            {options.map((o, i) => {
              const selected = i === current;
              return (
                <li
                  key={o.value}
                  id={`${listId}-${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={selected}
                  onPointerMove={() => setActive(i)}
                  onClick={() => pick(i)}
                  className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 ${i === active ? "bg-[var(--gold)]/15 text-text" : "text-text/85"} ${selected ? "font-semibold text-[var(--gold)]" : ""}`}
                >
                  <span className="min-w-0 flex-1">{o.label}</span>
                  {selected && <Check className="size-4 shrink-0 text-[var(--gold)]" aria-hidden />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
}

/* ------------------------------- DateInput -------------------------------- */

const TEXT = {
  "zh-Hant": { pick: "選擇日期", today: "今天", clear: "清除", prev: "上個月", next: "下個月" },
  en: { pick: "Pick a date", today: "Today", clear: "Clear", prev: "Previous month", next: "Next month" },
} as const;

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()));
};

/** A date field ("YYYY-MM-DD", or "" for none) with a calendar in the realm's style. */
export function DateInput({ id, value, onChange, className = "", ariaLabel, clearable = true }: { id?: string; value: string; onChange: (v: string) => void; className?: string; ariaLabel?: string; clearable?: boolean }) {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const tag = locale === "en" ? "en-GB" : "zh-TW";
  const auto = useId();
  const gridId = `${id ?? auto}-cal`;
  const btn = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const chosen = parse(value);
  const [focus, setFocus] = useState<Date>(() => chosen ?? new Date());
  const pos = usePlacement(open, btn, 360, 296);
  const close = useCallback(() => setOpen(false), []);
  useOutside(open, [btn, box], close);

  const today = iso(new Date());
  const shown = chosen ? new Intl.DateTimeFormat(tag, { year: "numeric", month: "long", day: "numeric", weekday: "short" }).format(chosen) : "";
  const monthTitle = new Intl.DateTimeFormat(tag, { year: "numeric", month: "long" }).format(focus);
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(tag, { weekday: "narrow" }).format(new Date(2026, 10, 1 + i))), [tag]); // 2026-11-01 is a Sunday
  const first = new Date(focus.getFullYear(), focus.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));

  useEffect(() => {
    if (open) box.current?.querySelector<HTMLElement>(`[data-day="${iso(focus)}"]`)?.focus();
  }, [open, focus]);

  const show = () => {
    setFocus(chosen ?? new Date());
    setOpen(true);
  };
  const pick = (d: Date | null) => {
    onChange(d ? iso(d) : "");
    setOpen(false);
    btn.current?.focus();
  };
  const onGridKey = (e: React.KeyboardEvent) => {
    const move: Record<string, () => Date> = {
      ArrowLeft: () => addDays(focus, -1),
      ArrowRight: () => addDays(focus, 1),
      ArrowUp: () => addDays(focus, -7),
      ArrowDown: () => addDays(focus, 7),
      PageUp: () => addMonths(focus, e.shiftKey ? -12 : -1),
      PageDown: () => addMonths(focus, e.shiftKey ? 12 : 1),
      Home: () => addDays(focus, -focus.getDay()),
      End: () => addDays(focus, 6 - focus.getDay()),
    };
    if (move[e.key]) {
      e.preventDefault();
      setFocus(move[e.key]());
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      btn.current?.focus();
    }
  };

  const nav = "inline-flex size-9 items-center justify-center rounded-full text-text/80 transition-colors hover:bg-white/10 hover:text-text";

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && !open) {
            e.preventDefault();
            show();
          }
        }}
        className={`${trigger} ${className}`}
      >
        <span className={`min-w-0 truncate ${shown ? "" : "text-muted"}`}>{shown || T.pick}</span>
        <CalendarDays className="size-4 shrink-0 text-[var(--gold)]/80" aria-hidden />
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={box}
            role="dialog"
            aria-modal="false"
            aria-label={ariaLabel ?? T.pick}
            className={`${panel} w-[296px] p-3 ${pos.up ? "picker-up" : ""}`}
            style={{ left: pos.left, ...(pos.up ? { bottom: window.innerHeight - pos.top } : { top: pos.top }) }}
            onKeyDown={(e) => e.key === "Escape" && (setOpen(false), btn.current?.focus())}
          >
            <div className="mb-2 flex items-center justify-between">
              <button type="button" className={nav} aria-label={T.prev} onClick={() => setFocus(addMonths(focus, -1))}>
                <ChevronLeft className="size-4" aria-hidden />
              </button>
              <span className="font-display text-base text-[var(--gold)]" aria-live="polite">
                {monthTitle}
              </span>
              <button type="button" className={nav} aria-label={T.next} onClick={() => setFocus(addMonths(focus, 1))}>
                <ChevronRight className="size-4" aria-hidden />
              </button>
            </div>
            <div role="grid" id={gridId} aria-label={monthTitle} onKeyDown={onGridKey}>
              <div role="row" className="grid grid-cols-7 text-center text-xs text-muted">
                {weekdays.map((w, i) => (
                  <span role="columnheader" key={i} className="py-1">
                    {w}
                  </span>
                ))}
              </div>
              {Array.from({ length: 6 }, (_, w) => (
                <div role="row" key={w} className="grid grid-cols-7">
                  {days.slice(w * 7, w * 7 + 7).map((d) => {
                    const key = iso(d);
                    const inMonth = d.getMonth() === focus.getMonth();
                    const isChosen = key === value;
                    const isToday = key === today;
                    const isFocus = key === iso(focus);
                    return (
                      <span role="gridcell" key={key} aria-selected={isChosen}>
                        <button
                          type="button"
                          data-day={key}
                          tabIndex={isFocus ? 0 : -1}
                          onClick={() => pick(d)}
                          aria-label={new Intl.DateTimeFormat(tag, { dateStyle: "full" }).format(d)}
                          aria-current={isToday ? "date" : undefined}
                          className={`mx-auto flex size-9 items-center justify-center rounded-full text-sm tabular-nums transition-[background-color,transform] duration-100 active:scale-90 motion-reduce:active:scale-100 ${
                            isChosen
                              ? "bg-[var(--gold)] font-semibold text-[var(--on-primary)]"
                              : isToday
                                ? "text-[var(--gold)] ring-1 ring-[var(--gold)]/60 hover:bg-white/10"
                                : inMonth
                                  ? "text-text hover:bg-white/10"
                                  : "text-text/30 hover:bg-white/5"
                          } focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--mist)]`}
                        >
                          {d.getDate()}
                        </button>
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between border-t border-white/10 pt-2">
              {clearable ? (
                <button type="button" onClick={() => pick(null)} className="min-h-9 rounded-full px-3 text-sm text-muted hover:bg-white/5 hover:text-text">
                  {T.clear}
                </button>
              ) : (
                <span />
              )}
              <button type="button" onClick={() => pick(new Date())} className="min-h-9 rounded-full px-3 text-sm text-[var(--gold)] hover:bg-[var(--gold)]/10">
                {T.today}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

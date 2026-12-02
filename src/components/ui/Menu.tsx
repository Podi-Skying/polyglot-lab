"use client";

import { useEffect, useRef } from "react";
import { MoreHorizontal } from "lucide-react";

/** Small "⋯" menu for secondary actions, so they don't crowd the main ones. Closes on choice, outside click or Escape. */
export function Menu({ label, items }: { label: string; items: { label: string; onSelect: () => void; tone?: "danger" }[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (!el?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={ref} className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
      <summary
        aria-label={label}
        title={label}
        className="flex size-11 cursor-pointer list-none items-center justify-center rounded-full text-muted transition-transform hover:bg-surface-muted hover:text-text active:scale-95 [&::-webkit-details-marker]:hidden"
      >
        <MoreHorizontal className="size-5" aria-hidden />
      </summary>
      <div role="menu" className="absolute right-0 z-30 mt-1 min-w-44 origin-top-right rounded-xl border border-border bg-surface p-1 shadow-lg">
        {items.map((item) => (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={() => {
              if (ref.current) ref.current.open = false;
              item.onSelect();
            }}
            className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-muted ${item.tone === "danger" ? "text-error" : ""}`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </details>
  );
}

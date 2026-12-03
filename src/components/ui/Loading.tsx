"use client";

import { useEffect, useState } from "react";

/**
 * The one loading state every page uses: a quiet skeleton in the shape of a page (a title and two panels).
 * It appears only after 250 ms, so a fast local read never flashes; screen readers hear the label once.
 * The shimmer stops under reduced motion (globals.css).
 */
export function Loading({ label, rows = 2, className = "" }: { label: string; rows?: number; className?: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShown(true), 250);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden className={`space-y-4 transition-opacity duration-300 ease-out ${shown ? "opacity-100" : "opacity-0"}`}>
        <div className="skeleton h-8 w-48 rounded-lg" />
        <div className="skeleton h-4 w-72 max-w-full rounded-md" />
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="skeleton h-32 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { fxLevel } from "@/lib/fx";

export type PortalLang = "en" | "ja";
const EVENT = "pl:portal";

export interface PortalTrip {
  lang: PortalLang;
  /** The element you stepped into (a portal picture, a sidebar portal): the page is drawn into its centre. */
  from?: Element | null;
  /** Where the portal leads. Navigation happens while the page is hidden, never in view. */
  href?: string;
  /** Runs while the page is hidden, before the new world appears (switching the active language). */
  onCovered?: () => void;
}

/** Walk through a portal: the page is drawn into the portal, the switch happens out of sight, the new world settles in. */
export function openPortal(trip: PortalTrip) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent<PortalTrip>(EVENT, { detail: trip }));
}

const RUNES: Record<PortalLang, string[]> = {
  en: ["Æ", "Þ", "Ω", "ð", "Σ", "ℵ", "A", "ſ", "Ψ", "Ð", "Λ", "Φ"],
  ja: ["あ", "言", "の", "葉", "ん", "工", "語", "を", "は", "学", "に", "房"],
};

/** Pull-in, then arrival. No flash: the brightest thing on screen is the thin gold ring. */
const PULL = 460;
const ARRIVE = 380;
const REDUCED = 140;
/** A slow page load never keeps the player in the dark for long. */
const NAV_WAIT = 1500;

type Phase = "pull" | "arrive";

/**
 * The language portal. The current page shrinks and dims into the portal you touched while runes and
 * motes spiral in; the language switch (and navigation) happens only once the page is out of sight;
 * then the new world eases in from slightly larger, as if you came out the other side. Everything is
 * dark-on-dark: no white light, no full-screen brightness jump. About 0.85 s, any tap or key skips
 * ahead. Reduced effects: a short cross-fade with the same out-of-sight switch.
 */
export function PortalTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [run, setRun] = useState<{ trip: PortalTrip; id: number; reduced: boolean; phase: Phase; x: number; y: number } | null>(null);
  const waitingFor = useRef<{ from: string; done: () => void } | null>(null);

  // Arrival waits for the new page when the portal navigates.
  useEffect(() => {
    const w = waitingFor.current;
    if (w && pathname !== w.from) {
      waitingFor.current = null;
      w.done();
    }
  }, [pathname]);

  useEffect(() => {
    const start = (e: Event) => {
      const trip = (e as CustomEvent<PortalTrip>).detail;
      const r = trip.from?.getBoundingClientRect();
      const x = r ? r.left + r.width / 2 : window.innerWidth / 2;
      const y = r ? r.top + r.height / 2 : window.innerHeight / 2;
      setRun({ trip, id: Date.now(), reduced: fxLevel() === "reduced", phase: "pull", x, y });
    };
    window.addEventListener(EVENT, start);
    return () => window.removeEventListener(EVENT, start);
  }, []);

  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);
  const crossed = useRef<number | null>(null);
  const cross = useCallback(() => {
    const cur = runRef.current;
    if (!cur || cur.phase !== "pull" || crossed.current === cur.id) return;
    crossed.current = cur.id;
    const { trip } = cur;
    const arrive = () => setRun((c) => (c && c.id === cur.id ? { ...c, phase: "arrive" } : c));
    trip.onCovered?.();
    const target = trip.href?.split("?")[0];
    if (target && (pathname ?? "").replace(/\/$/, "") !== target.replace(/\/$/, "")) {
      // Arrive when the new page is in; a slow load never keeps the player waiting in the dark.
      waitingFor.current = { from: pathname ?? "", done: arrive };
      router.push(trip.href!);
      window.setTimeout(() => {
        if (waitingFor.current?.done !== arrive) return;
        waitingFor.current = null;
        arrive();
      }, NAV_WAIT);
      return;
    }
    if (trip.href) router.push(trip.href);
    arrive();
  }, [pathname, router]);

  // Page classes drive the pull and the arrival of <main>; the overlay only adds the portal itself.
  useEffect(() => {
    const root = document.documentElement;
    if (!run) return;
    root.style.setProperty("--portal-x", `${run.x}px`);
    root.style.setProperty("--portal-y", `${run.y}px`);
    const cls = run.reduced ? `portal-${run.phase}-reduced` : `portal-${run.phase}`;
    root.classList.add(cls);
    return () => root.classList.remove(cls);
  }, [run]);

  useEffect(() => {
    if (!run) return;
    const t = window.setTimeout(run.phase === "pull" ? cross : () => setRun(null), run.phase === "pull" ? (run.reduced ? REDUCED : PULL) : run.reduced ? REDUCED + 40 : ARRIVE);
    // Skippable: a tap or key during the pull crosses at once; during the arrival it ends it.
    const skip = () => (run.phase === "pull" ? cross() : setRun(null));
    const arm = window.setTimeout(() => {
      window.addEventListener("pointerdown", skip, { once: true });
      window.addEventListener("keydown", skip, { once: true });
    }, 80);
    return () => {
      window.clearTimeout(t);
      window.clearTimeout(arm);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [run, cross]);

  if (!run || run.reduced) return null;
  const { lang } = run.trip;
  return (
    <div key={run.id} className={`portal portal--${lang} portal--${run.phase}`} style={{ ["--x" as string]: `${run.x}px`, ["--y" as string]: `${run.y}px` }} aria-hidden>
      <div className="portal__veil" />
      <div className="portal__anchor">
        <svg className="portal__ring" viewBox="-160 -160 320 320">
          <circle r="128" className="portal__circle" />
          <circle r="112" className="portal__circle portal__circle--thin" />
          {RUNES[lang].map((g, i) => {
            const a = (i / RUNES[lang].length) * Math.PI * 2 - Math.PI / 2;
            return (
              <text key={i} x={Math.cos(a) * 120} y={Math.sin(a) * 120} className="portal__rune" style={{ animationDelay: `${i * 22}ms` }}>
                {g}
              </text>
            );
          })}
        </svg>
        <div className="portal__motes">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ ["--a" as string]: `${i * 45 + 20}deg`, animationDelay: `${i * 18}ms` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

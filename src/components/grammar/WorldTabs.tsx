"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";
import { art } from "@/components/game/Art";

/**
 * The world map has one gate per language: the seven sins (English) and the Word Workshop (Japanese).
 * Each gate is a place you walk through, not a tab. Until the painted portal-en / portal-ja art arrives,
 * both use the stone gate, tinted to the language's colours.
 */
export function WorldTabs({ current }: { current: "en" | "ja" }) {
  const { t } = useI18n();
  const g = t.grammar;
  const gates = [
    { key: "en", href: "/world/", label: g.tabEnglish, sub: g.portalEn, tint: "", glow: "rgba(120,200,220,0.45)" },
    { key: "ja", href: "/grammar/", label: g.tabJapanese, sub: g.region, tint: "hue-rotate(-40deg) saturate(1.3)", glow: "rgba(240,150,170,0.45)" },
  ] as const;
  return (
    <nav aria-label={t.nav.worldMap} className="mb-6 grid grid-cols-2 gap-3">
      {gates.map(({ key, href, label, sub, tint, glow }) => {
        const here = current === key;
        return (
          <Link
            key={key}
            href={href}
            aria-current={here ? "page" : undefined}
            className={`group relative flex min-h-20 items-center gap-3 overflow-hidden rounded-2xl border p-3 transition-[border-color,transform,opacity] duration-150 active:scale-[0.98] ${
              here ? "border-[var(--gold)]/70 bg-black/30" : "border-white/10 bg-black/20 opacity-75 hover:border-white/25 hover:opacity-100"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={art("stone-gate")}
              alt=""
              aria-hidden
              draggable={false}
              className="h-16 w-12 shrink-0 object-contain"
              style={{ filter: `${tint} drop-shadow(0 0 12px ${here ? glow : "transparent"})` }}
            />
            <span className="min-w-0">
              <span className="block font-semibold">{label}</span>
              <span className="block truncate text-xs text-muted">{sub}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

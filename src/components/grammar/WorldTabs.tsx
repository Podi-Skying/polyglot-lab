"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";
import { art } from "@/components/game/Art";
import { openPortal } from "@/components/fx/PortalTransition";

/**
 * The world map has one gate per language: the seven sins (English) and the Word Workshop (Japanese).
 * Each gate is a place you walk through, not a tab: Kai's painted portal-en (gothic arch) and portal-ja (torii).
 * The screen behind it changes with the language too (RealmFrame).
 */
export function WorldTabs({ current }: { current: "en" | "ja" }) {
  const { t } = useI18n();
  const g = t.grammar;
  const gates = [
    { key: "en", href: "/world/", label: g.tabEnglish, sub: g.portalEn, glow: "rgba(150,210,200,0.5)" },
    { key: "ja", href: "/grammar/", label: g.tabJapanese, sub: g.region, glow: "rgba(242,179,198,0.55)" },
  ] as const;
  return (
    <nav aria-label={t.nav.worldMap} className="mb-6 grid grid-cols-2 gap-3">
      {gates.map(({ key, href, label, sub, glow }) => {
        const here = current === key;
        return (
          <Link
            key={key}
            href={href}
            aria-current={here ? "page" : undefined}
            onClick={() => !here && openPortal(key)}
            className={`group relative flex min-h-20 items-center gap-3 overflow-hidden rounded-2xl border p-3 transition-[border-color,transform,opacity] duration-150 active:scale-[0.98] ${
              here ? "border-[var(--primary)]/70 bg-black/30" : "border-white/10 bg-black/20 opacity-75 hover:border-white/25 hover:opacity-100"
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={art(`portal-${key}`)}
              alt=""
              aria-hidden
              draggable={false}
              className="h-20 w-16 shrink-0 object-contain transition-transform duration-200 group-hover:scale-105"
              style={{ filter: `drop-shadow(0 0 14px ${here ? glow : "transparent"})${here ? "" : " saturate(0.7)"}` }}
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

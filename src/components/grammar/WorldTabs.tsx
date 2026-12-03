"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";

/** The world map has one side per language: the seven sins (English) and the Word Workshop (Japanese). */
export function WorldTabs({ current }: { current: "en" | "ja" }) {
  const { t } = useI18n();
  const items = [
    { key: "en", href: "/world/", label: t.grammar.tabEnglish },
    { key: "ja", href: "/grammar/", label: t.grammar.tabJapanese },
  ] as const;
  return (
    <nav aria-label={t.nav.worldMap} className="mb-5 ml-2 inline-flex rounded-xl bg-black/30 p-1 ring-1 ring-white/5">
      {items.map(({ key, href, label }) => (
        <Link
          key={key}
          href={href}
          aria-current={current === key ? "page" : undefined}
          className={`flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-[color,background-color,transform] active:scale-[0.97] ${
            current === key ? "bg-surface-muted text-text" : "text-muted hover:text-text"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

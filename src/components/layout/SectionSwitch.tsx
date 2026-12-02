"use client";

import Link from "next/link";
import { useI18n } from "@/i18n";

type Section = "learn" | "gear";

const SECTIONS = {
  learn: [
    { href: "/materials/", key: "materials" },
    { href: "/library/", key: "library" },
  ],
  gear: [
    { href: "/settings/", key: "settings" },
    { href: "/languages/", key: "languages" },
  ],
} as const;

/** Segmented switch between the pages that share one navigation place (Learn: materials + library; gear: settings + languages). */
export function SectionSwitch({ section, current }: { section: Section; current: string }) {
  const { t } = useI18n();
  return (
    <nav aria-label={section === "learn" ? t.nav.learn : t.nav.settings} className="mb-4 inline-flex rounded-xl bg-surface-muted p-1">
      {SECTIONS[section].map(({ href, key }) => {
        const active = href === current;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-[color,background-color,transform] active:scale-[0.97] ${
              active ? "bg-surface text-text shadow-sm" : "text-muted hover:text-text"
            }`}
          >
            {t.nav[key]}
          </Link>
        );
      })}
    </nav>
  );
}

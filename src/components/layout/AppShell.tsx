"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarCheck, Languages, Settings } from "lucide-react";
import { useI18n } from "@/i18n";

const NAV = [
  { href: "/", key: "today", icon: CalendarCheck },
  { href: "/languages/", key: "languages", icon: Languages },
  { href: "/stats/", key: "stats", icon: BarChart3 },
  { href: "/settings/", key: "settings", icon: Settings },
] as const;

function isActive(pathname: string, href: string) {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return href === "/" ? p === "/" : p.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { t } = useI18n();

  return (
    <div className="min-h-dvh md:flex">
      {/* Sidebar: tablet & desktop */}
      <aside className="hidden shrink-0 border-r border-border bg-surface md:sticky md:top-0 md:flex md:h-dvh md:w-20 md:flex-col lg:w-60">
        <div className="flex h-16 items-center gap-2 px-4 lg:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icon.svg" alt="" width={32} height={32} className="rounded-lg" />
          <span className="hidden text-base font-semibold lg:inline">{t.appName}</span>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-2 py-2 lg:px-3">
          {NAV.map(({ href, key, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                title={t.nav[key]}
                className={`flex items-center justify-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors lg:justify-start ${
                  active ? "bg-primary/10 text-primary" : "text-muted hover:bg-surface-muted hover:text-text"
                }`}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="sr-only lg:not-sr-only">{t.nav[key]}</span>
              </Link>
            );
          })}
        </nav>
        <p className="hidden px-6 pb-5 text-xs leading-relaxed text-muted lg:block">{t.tagline}</p>
      </aside>

      <main className="min-w-0 flex-1 pb-24 md:pb-0">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>

      {/* Bottom navigation: mobile */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV.map(({ href, key, icon: Icon }) => {
          const active = isActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? "text-primary" : "text-muted"
              }`}
            >
              <Icon className="size-5" aria-hidden />
              {t.nav[key]}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

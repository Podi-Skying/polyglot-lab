"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, CalendarCheck, Compass, Settings } from "lucide-react";
import { useI18n } from "@/i18n";
import { BASE_PATH } from "@/lib/basePath";

// Four places, named for what you do there. Review opens from Today; the library sits
// under Learn next to materials; languages and settings share the gear (spec: fewer choices).
const NAV = [
  { href: "/", key: "today", icon: CalendarCheck, match: ["/", "/review/"] },
  { href: "/world/", key: "adventure", icon: Compass, match: ["/world/", "/collection/", "/train/", "/boss/", "/battle/"] },
  { href: "/materials/", key: "learn", icon: BookOpen, match: ["/materials/", "/library/"] },
  { href: "/stats/", key: "progress", icon: BarChart3, match: ["/stats/"] },
] as const;
const GEAR = { href: "/settings/", key: "settings", match: ["/settings/", "/languages/"] } as const;

function isActive(pathname: string, match: readonly string[]) {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return match.some((m) => (m === "/" ? p === "/" : p.startsWith(m)));
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { t } = useI18n();

  return (
    <div className="min-h-dvh md:flex">
      {/* Sidebar: tablet & desktop */}
      <aside className="hidden shrink-0 border-r border-border md:sticky md:top-0 md:flex md:h-dvh md:w-20 md:flex-col lg:w-60 md:bg-black/25 md:backdrop-blur">
        <div className="flex h-16 items-center gap-2 px-4 lg:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/icon.svg`} alt="" width={32} height={32} className="rounded-lg" />
          <span className="hidden text-base font-semibold lg:inline">{t.appName}</span>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-2 py-2 lg:px-3">
          {[...NAV, { ...GEAR, icon: Settings }].map(({ href, key, icon: Icon, match }) => {
            const active = isActive(pathname, match);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                title={t.nav[key]}
                className={`flex items-center justify-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors active:scale-[0.98] lg:justify-start ${
                  key === "settings" ? "mt-auto mb-4" : ""
                } ${active ? "bg-primary/10 text-primary ring-1 ring-primary/40" : "text-muted hover:bg-surface-muted hover:text-text"}`}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className="sr-only lg:not-sr-only">{t.nav[key]}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Top bar: mobile. The gear holds languages and settings; the bottom bar holds the three places. */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur md:hidden">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/icon.svg`} alt="" width={28} height={28} className="rounded-lg" />
          {t.appName}
        </Link>
        <Link
          href={GEAR.href}
          aria-label={t.nav.settings}
          aria-current={isActive(pathname, GEAR.match) ? "page" : undefined}
          className={`flex size-11 items-center justify-center rounded-full ${isActive(pathname, GEAR.match) ? "text-primary" : "text-muted hover:text-text"}`}
        >
          <Settings className="size-5" aria-hidden />
        </Link>
      </header>

      <main className="min-w-0 flex-1 pb-24 md:pb-0">
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>

      {/* Bottom navigation: mobile */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV.map(({ href, key, icon: Icon, match }) => {
          const active = isActive(pathname, match);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-transform active:scale-95 ${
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

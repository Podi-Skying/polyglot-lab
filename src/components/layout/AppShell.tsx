"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Map as MapIcon, Settings, SquareLibrary } from "lucide-react";
import { useI18n } from "@/i18n";
import { BASE_PATH } from "@/lib/basePath";
import { Divider, PlantSilhouette } from "@/components/game/Ornament";
import { WorldBackdrop, worldFor } from "./WorldBackdrop";
import { useEffect, useState } from "react";
import { AmbientMotes } from "@/components/fx/AmbientMotes";
import { PortalTransition } from "@/components/fx/PortalTransition";
import { LevelUpWatcher } from "@/components/fx/LevelUpWatcher";
import { SpeechCheck } from "@/components/speech/SpeechCheck";
import { applyFxAttribute } from "@/lib/fx";
import { openPortal } from "@/components/fx/PortalTransition";
import { art } from "@/components/game/Art";
import { langOfPath, setActiveLang, useActiveLang, WORLD_HOME, type ActiveLang } from "@/lib/activeLang";

// One list of places for the sidebar and the bottom bar, named as on the design board.
const SIDE = [
  // Home is the world map (docs/SITE_MAP.md): every place in it counts as being on the map.
  { href: "/", key: "worldMap", icon: MapIcon, match: ["/", "/world/", "/review/", "/train/", "/boss/", "/battle/", "/grammar/", "/english-grammar/", "/schemas/", "/patterns/", "/reading/", "/materials/", "/library/", "/restaurant/", "/animals/", "/core/", "/baseline/"] },
  { href: "/collection/", key: "cardBook", icon: SquareLibrary, match: ["/collection/"] },
  { href: "/stats/", key: "growth", icon: BarChart3, match: ["/stats/"] },
] as const;
const GEAR = { href: "/settings/", key: "settings", match: ["/settings/", "/languages/", "/reports/"] } as const;

function isActive(pathname: string, match: readonly string[]) {
  const p = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return match.some((m) => (m === "/" ? p === "/" : p.startsWith(m)));
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { t } = useI18n();
  // Training and battles are focus screens: no tab bar to tap by mistake, the screen has its own way out.
  const focus = ["/train", "/battle", "/grammar/play", "/grammar/battle", "/english-grammar/play"].some((p) => pathname.startsWith(p));
  // Walking through a language portal changes the whole page's backdrop to that world.
  // Drifting dust only where you look around (home, world map, workshop hub), never behind a question.
  const ambient = !focus && (pathname === "/" || pathname.startsWith("/world") || pathname === "/grammar/" || pathname === "/grammar");
  useEffect(() => applyFxAttribute(), []);
  // The portal picked in the sidebar decides which language every shared page shows.
  const lang = useActiveLang();
  // Opening a page that belongs to one language (a link, a bookmark) walks you into that portal.
  useEffect(() => {
    const own = langOfPath(pathname);
    if (own) setActiveLang(own);
  }, [pathname]);
  // The portal you touched lights at once; the page itself switches only once the portal has drawn it in.
  const [going, setGoing] = useState<ActiveLang | null>(null);
  const choose = (next: ActiveLang, from?: Element) => {
    if (next === (going ?? lang)) return;
    setGoing(next);
    const own = langOfPath(pathname);
    openPortal({
      lang: next,
      from,
      // Inside the other language's world, step out to the new world's own map.
      href: own && own !== next ? WORLD_HOME[next] : undefined,
      onCovered: () => {
        setActiveLang(next);
        setGoing(null);
      },
    });
  };
  const world = worldFor(pathname) ?? lang;
  const nav = SIDE.map((x) => (x.key === "worldMap" ? { ...x, href: WORLD_HOME[lang] } : x));

  return (
    <div className="relative isolate min-h-dvh md:flex" data-world={world ?? undefined}>
      {/* Keyboard users jump past the navigation straight to the page. */}
      <a href="#main" className="sr-only z-50 rounded-xl bg-[var(--primary)] px-4 py-3 font-semibold text-[var(--on-primary)] focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        {t.nav.skip}
      </a>
      {/* Decorative layer: mist, light motes and plant silhouettes in the bottom corners. */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
        <WorldBackdrop lang={world} quiet={focus} />
        <div className="realm-mist-layer absolute inset-0" />
        <div className="realm-motes absolute inset-0" />
        {ambient && <AmbientMotes className="absolute inset-0" />}
        <PlantSilhouette className="absolute -bottom-4 left-0 h-56 w-48 opacity-90 md:left-20 lg:left-64" />
        <PlantSilhouette flip className="absolute -right-2 -bottom-4 h-48 w-40 opacity-90" />
      </div>

      {/* Sidebar: tablet & desktop */}
      <aside className={`hidden shrink-0 border-r border-[var(--gold)]/15 md:sticky md:top-0 md:flex md:h-dvh md:w-20 md:flex-col lg:w-64 md:bg-[#0b111c]/70 md:backdrop-blur ${focus ? "md:hidden!" : ""}`}>
        <Link href="/" className="flex items-center gap-3 px-4 pt-6 pb-3 lg:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/art/avatar-cat.webp`} alt="" width={44} height={44} className="size-11 rounded-full ring-1 ring-[var(--gold)]/50 shadow-[0_0_14px_-4px_rgba(235,201,143,0.6)]" />
          <span className="hidden leading-tight lg:block">
            <span className="font-display block text-xl text-text">{t.appName}</span>
            <span className="block text-xs text-muted">{t.nav.tagline}</span>
          </span>
        </Link>
        <Divider className="mb-4 hidden px-6 lg:block" />
        <PortalSwitch lang={going ?? lang} onChoose={choose} label={t.nav.portals} names={{ en: t.nav.portalEn, ja: t.nav.portalJa }} subs={{ en: t.nav.portalEnSub, ja: t.nav.portalJaSub }} />
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1.5 px-2 py-2 lg:px-4">
          {[...nav, { ...GEAR, icon: Settings }].map(({ href, key, icon: Icon, match }) => {
            const active = isActive(pathname, match);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                title={t.nav[key]}
                className={`relative flex items-center justify-center gap-3 rounded-xl px-3 py-3 text-[0.95rem] font-medium transition-colors active:scale-[0.98] lg:justify-start lg:px-4 ${
                  key === "settings" ? "mt-auto mb-6" : ""
                } ${
                  active
                    ? "border border-[var(--gold)]/70 bg-gradient-to-r from-[#3a2f1c]/80 via-[#2a2416]/70 to-[#1a1f2a]/60 text-[#f7e6c4] shadow-[0_0_18px_-6px_rgba(235,201,143,0.6),inset_0_0_0_3px_rgba(14,21,34,0.7),inset_0_0_0_4px_rgba(235,201,143,0.25)]"
                    : "border border-transparent text-muted hover:bg-white/5 hover:text-text"
                }`}
              >
                {active && <span className="absolute top-1/2 -left-1.5 hidden size-2.5 -translate-y-1/2 rotate-45 border border-[var(--gold)] bg-[#0e1522] lg:block" aria-hidden />}
                <Icon className={`size-5 shrink-0 ${active ? "text-[var(--gold)]" : ""}`} aria-hidden />
                <span className="sr-only lg:not-sr-only">{t.nav[key]}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Top bar: mobile. The gear holds languages and settings; the bottom bar holds the three places. */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-[#0b111c]/90 px-4 backdrop-blur md:hidden">
        <Link href="/" className="font-display flex min-h-11 items-center gap-2 text-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE_PATH}/art/avatar-cat.webp`} alt="" width={32} height={32} className="size-8 rounded-full ring-1 ring-[var(--gold)]/50" />
          {t.appName}
        </Link>
        <div className="flex items-center gap-1">
        <PortalSwitch compact lang={going ?? lang} onChoose={choose} label={t.nav.portals} names={{ en: t.nav.portalEn, ja: t.nav.portalJa }} subs={{ en: t.nav.portalEnSub, ja: t.nav.portalJaSub }} />
        <Link
          href={GEAR.href}
          aria-label={t.nav.settings}
          aria-current={isActive(pathname, GEAR.match) ? "page" : undefined}
          className={`flex size-11 items-center justify-center rounded-full ${isActive(pathname, GEAR.match) ? "text-primary" : "text-muted hover:text-text"}`}
        >
          <Settings className="size-5" aria-hidden />
        </Link>
        </div>
      </header>

      <main id="main" tabIndex={-1} className={`min-w-0 outline-none flex-1 md:pb-0 ${focus ? "pb-[env(safe-area-inset-bottom)]" : "pb-24"}`}>
        <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
      <SpeechCheck />

      {/* Bottom navigation: mobile */}
      {!focus && (
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-[var(--gold)]/20 bg-[#0b111c]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {/* The phone's bar: the map, the card book, growth, and settings (docs/SITE_MAP.md). */}
        {[...nav, { ...GEAR, icon: Settings }].map(({ href, key, icon: Icon, match }) => {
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
      )}
      <PortalTransition />
      <LevelUpWatcher />
    </div>
  );
}

const GLOW: Record<ActiveLang, string> = { en: "rgba(150,210,200,0.55)", ja: "rgba(242,179,198,0.6)" };

/**
 * The two language portals at the top of the sidebar (a pair of small gates in the phone's top bar).
 * One is always chosen, English unless the player walked into Japanese; picking the other plays the
 * portal transition and switches every shared page to that language.
 */
function PortalSwitch({
  lang,
  onChoose,
  label,
  names,
  subs,
  compact,
}: {
  lang: ActiveLang;
  onChoose: (l: ActiveLang, from?: Element) => void;
  label: string;
  names: Record<ActiveLang, string>;
  subs: Record<ActiveLang, string>;
  compact?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className={compact ? "flex gap-1" : "flex flex-col gap-1.5 px-2 pb-3 lg:grid lg:grid-cols-2 lg:gap-2 lg:px-4"}>
      {(["en", "ja"] as const).map((key) => {
        const here = lang === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={here}
            aria-label={compact ? names[key] : undefined}
            title={names[key]}
            onClick={(e) => onChoose(key, e.currentTarget.querySelector("img") ?? e.currentTarget)}
            className={`group relative flex items-center justify-center rounded-xl border transition-[border-color,background-color,opacity,transform] duration-150 active:scale-[0.97] ${
              compact ? "size-11" : "flex-col gap-1 px-1 py-2 lg:py-2.5"
            } ${here ? "border-[var(--gold)]/70 bg-[#2a2416]/60" : "border-transparent opacity-60 hover:border-white/15 hover:opacity-100"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={art(`portal-${key}`)}
              alt=""
              aria-hidden
              draggable={false}
              className={`${compact ? "h-9 w-7" : "h-12 w-10 lg:h-16 lg:w-12"} object-contain transition-transform duration-200 group-hover:scale-105`}
              style={{ filter: here ? `drop-shadow(0 0 10px ${GLOW[key]})` : "saturate(0.6)" }}
            />
            {!compact && (
              <span className="hidden text-center leading-tight lg:block">
                <span className={`block text-xs font-semibold ${here ? "text-[#f7e6c4]" : "text-muted"}`}>{names[key]}</span>
                <span className="block text-xs text-muted">{subs[key]}</span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

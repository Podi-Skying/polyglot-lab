"use client";

import { art } from "@/components/game/Art";

export type WorldLang = "en" | "ja";

/** Which language world a page belongs to: the seven sins are English, the Word Workshop is Japanese. */
export function worldFor(pathname: string): WorldLang | null {
  if (pathname.startsWith("/grammar")) return "ja";
  if (["/world", "/train", "/boss", "/battle"].some((p) => pathname.startsWith(p))) return "en";
  return null;
}

/*
 * The scene seen through each language's portal (world-en: a rainy gothic town of floating books;
 * world-ja: a moonlit pagoda among cherry blossom), laid behind the whole page once you walk through
 * that portal. Both stay mounted inside a language world so switching portals crossfades.
 */
const WORLDS: Record<WorldLang, { tint: string }> = {
  en: { tint: "linear-gradient(180deg, rgba(12,19,32,0.35) 0%, rgba(12,19,32,0.6) 55%, rgba(12,19,32,0.85) 100%)" },
  ja: { tint: "linear-gradient(180deg, rgba(26,14,30,0.3) 0%, rgba(20,14,28,0.6) 55%, rgba(18,14,28,0.85) 100%)" },
};

const PETALS = Array.from({ length: 14 }, (_, i) => i);

export function WorldBackdrop({ lang }: { lang: WorldLang | null }) {
  if (!lang) return null;
  return (
    <>
      {(Object.keys(WORLDS) as WorldLang[]).map((key) => (
        <div
          key={key}
          className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${key === lang ? "opacity-100" : "opacity-0"}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(`world-${key}`)} alt="" decoding="async" className="absolute inset-0 size-full object-cover opacity-90" />
          <div className="absolute inset-0" style={{ background: WORLDS[key].tint }} />
        </div>
      ))}
      {lang === "ja" && (
        <div className="world-petals absolute inset-0">
          {PETALS.map((i) => (
            <span
              key={i}
              style={{
                left: `${(i * 37 + 11) % 100}%`,
                animationDelay: `${-((i * 1.7) % 14)}s`,
                animationDuration: `${11 + (i % 5) * 2}s`,
                scale: `${0.6 + (i % 4) * 0.2}`,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
}

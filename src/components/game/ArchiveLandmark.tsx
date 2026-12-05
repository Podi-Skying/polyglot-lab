"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { Library } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { art } from "@/components/game/Art";
import { getDB } from "@/lib/db";
import { langIdOf, useActiveLang, WORLD_HOME } from "@/lib/activeLang";
import { useAppData } from "@/components/layout/AppProvider";

/** The Archive's words, in the interface language. */
const TEXT = {
  "zh-Hant": {
    title: "書庫",
    titleEn: "The Archive",
    body: "你的教材與句庫：課本、課程和自己加的內容都收在這裡。",
    active: "{n} 份進行中",
    none: "還沒有進行中的教材",
    last: "上次：{title}",
    enter: "進入書庫",
    back: "回到世界地圖",
  },
  en: {
    title: "The Archive",
    titleEn: "",
    body: "Your materials and sentence library: textbooks, courses and everything you add yourself.",
    active: "{n} in progress",
    none: "No materials in progress yet",
    last: "Last: {title}",
    enter: "Enter the Archive",
    back: "Back to the world map",
  },
} as const;

export function useArchiveText() {
  const { locale } = useI18n();
  return TEXT[locale === "en" ? "en" : "zh-Hant"];
}

/** How many materials of this portal's language are in progress, and the one touched last. */
export function useArchiveInfo() {
  const { languages } = useAppData();
  const langId = langIdOf(languages, useActiveLang());
  return useLiveQuery(async () => {
    const all = await getDB().materials.toArray();
    const mine = all.filter((m) => !langId || m.languageId === langId);
    const active = mine.filter((m) => m.status === "in_progress");
    const last = [...mine].filter((m) => m.status !== "archived").sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    return { active: active.length, last: last?.title };
  }, [langId]);
}

/**
 * The Archive on each world map: the place where the learning materials and the sentence library live,
 * so they are part of the world instead of a separate menu entry. Shows what is in progress in this
 * portal's language and where you left off.
 */
export function ArchiveLandmark() {
  const T = useArchiveText();
  const info = useArchiveInfo();

  return (
    <Link href="/materials/" className="group relative mt-6 flex min-h-32 items-center gap-4 overflow-hidden rounded-2xl border border-[var(--gold)]/30 p-4 transition-[border-color,transform] duration-150 hover:border-[var(--gold)]/60 active:scale-[0.99] motion-reduce:active:scale-100 sm:p-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art("scene-archive")} alt="" aria-hidden className="absolute inset-0 size-full object-cover brightness-[0.55] transition-[filter] duration-300 group-hover:brightness-[0.7]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0e1522]/95 via-[#0e1522]/70 to-transparent" aria-hidden />
      <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--gold)]/50 bg-[#0e1522]/70 text-[var(--gold)]">
        <Library className="size-5" aria-hidden />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block font-display text-lg">
          {T.title} {T.titleEn && <span className="text-sm font-normal text-muted">{T.titleEn}</span>}
        </span>
        <span className="block text-sm text-text/85">{T.body}</span>
        {info && (
          <span className="mt-1 block text-sm text-muted">
            {info.active > 0 ? fmt(T.active, { n: info.active }) : T.none}
            {info.last && ` · ${fmt(T.last, { title: info.last })}`}
          </span>
        )}
      </span>
      <span className="relative hidden shrink-0 rounded-full bg-[var(--gold)]/15 px-4 py-2 text-sm font-medium text-[var(--gold)] sm:inline">{T.enter} ›</span>
    </Link>
  );
}

/** The way back from the Archive to this portal's world map. */
export function ArchiveBack() {
  const T = useArchiveText();
  const lang = useActiveLang();
  return (
    <Link href={WORLD_HOME[lang]} className="mb-3 flex w-fit min-h-9 items-center gap-1 text-sm text-muted hover:text-text">
      ‹ {T.back}
    </Link>
  );
}

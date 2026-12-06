"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Languages as LanguagesIcon } from "lucide-react";
import { Card } from "@/components/ui";
import { Loading } from "@/components/ui/Loading";
import { useAppData } from "@/components/layout/AppProvider";
import { WorldMap } from "@/components/world/WorldMap";
import { useI18n } from "@/i18n";
import { useActiveLang } from "@/lib/activeLang";

/**
 * Home is the world map (docs/SITE_MAP.md): every page opens from a place on it, and today's quest is
 * its bounty poster. The Japanese portal has no map yet, so its home is the Word Workshop.
 */
export default function HomePage() {
  const { t } = useI18n();
  const lang = useActiveLang();
  const router = useRouter();
  const { languages } = useAppData();
  useEffect(() => {
    if (lang === "ja") router.replace("/grammar/");
  }, [lang, router]);

  if (lang === "ja") return <Loading label={t.loading} rows={3} />;
  // A first visit with no language yet: choose one before the map means anything.
  if (!languages.some((l) => l.isActive))
    return (
      <div className="mx-auto max-w-2xl">
        <Card className="flex flex-col items-center py-10 text-center">
          <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <LanguagesIcon className="size-6" aria-hidden />
          </div>
          <h1 className="text-lg font-semibold">{t.dashboard.noLanguagesTitle}</h1>
          <p className="mt-1 max-w-sm text-sm text-muted">{t.dashboard.noLanguagesBody}</p>
          <Link href="/languages/" className="mt-4 text-sm font-medium text-primary hover:underline">
            {t.dashboard.goLanguages}
          </Link>
        </Card>
      </div>
    );
  return <WorldMap />;
}

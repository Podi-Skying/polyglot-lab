"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loading } from "@/components/ui/Loading";

/** The world map moved to the home page (docs/SITE_MAP.md); old links and bookmarks land there. */
export default function WorldRedirect() {
  const router = useRouter();
  useEffect(() => router.replace(`/${window.location.search}`), [router]);
  return <Loading label="…" rows={3} />;
}

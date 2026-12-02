"use client";

import { useEffect, useState } from "react";
import { todayKey } from "@/lib/dates";

/** Local date key that rolls over at midnight while the app is open. */
export function useToday(): string {
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    const id = setInterval(() => {
      const now = todayKey();
      setToday((prev) => (prev === now ? prev : now));
    }, 60_000);
    const onVisible = () => document.visibilityState === "visible" && setToday(todayKey());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return today;
}

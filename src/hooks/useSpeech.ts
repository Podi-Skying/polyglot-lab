"use client";

import { useCallback, useEffect, useState } from "react";

/** The browser's own text-to-speech (free, offline on most systems). Absent → listening questions are skipped. */
export function useSpeech(lang = "en-US") {
  const [canSpeak, setCanSpeak] = useState(false);
  useEffect(() => {
    setCanSpeak(typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined");
  }, []);
  const speak = useCallback(
    (text: string) => {
      if (!canSpeak) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    },
    [canSpeak, lang],
  );
  return { canSpeak, speak };
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { deviceSupported } from "@/lib/speech/device";
import { speak as speakAny } from "@/lib/speech/speak";

/**
 * Read-aloud for one language, through the app's one `speak()` (lib/speech/speak). `canSpeak` is false where
 * the browser has no speech at all (listening questions are then skipped).
 */
export function useSpeech(lang = "en-GB") {
  const [canSpeak, setCanSpeak] = useState(false);
  useEffect(() => setCanSpeak(deviceSupported()), []);
  const code = lang.toLowerCase().startsWith("ja") ? "ja" : "en";
  const speak = useCallback(async (text: string, auto = false) => (await speakAny({ text, lang: code, auto })).ok, [code]);
  return { canSpeak, speak };
}

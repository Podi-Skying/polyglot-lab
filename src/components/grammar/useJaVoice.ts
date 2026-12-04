"use client";

import { useCallback } from "react";
import { speak } from "@/lib/speech/speak";

/**
 * Japanese read-aloud for the workshop: a pre-recorded clip when the line has one, else the device's Japanese
 * voice. A thin wrapper over the app's one `speak()` (lib/speech/speak), which also records each attempt for
 * the read-aloud check.
 */
export function useJaVoice() {
  const say = useCallback(async (text: string, auto = false): Promise<boolean> => (await speak({ text, lang: "ja", auto })).ok, []);
  return { canSpeak: true, speak: say };
}

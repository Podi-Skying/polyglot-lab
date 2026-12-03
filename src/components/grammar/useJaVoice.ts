"use client";

import { useCallback, useRef } from "react";
import { BASE_PATH } from "@/lib/basePath";
import { audioKey } from "@/lib/japanese/audio";
import { JA_AUDIO_LINES } from "@/data/japaneseAudio";
import { useSpeech } from "@/hooks/useSpeech";

/**
 * Japanese read-aloud. Lines the workshop says are pre-recorded clips (works on
 * every device, no account, no network service); anything else falls back to
 * the browser's ja-JP voice when the device has one.
 */
export function useJaVoice() {
  const browser = useSpeech("ja-JP");
  const audio = useRef<HTMLAudioElement | null>(null);

  const speak = useCallback(
    async (text: string): Promise<boolean> => {
      if (JA_AUDIO_LINES.has(text)) {
        audio.current?.pause();
        // Created and played inside the tap, so iOS Safari allows it.
        const a = new Audio(`${BASE_PATH}/audio/ja/${audioKey(text)}.mp3`);
        audio.current = a;
        try {
          await a.play();
          return true;
        } catch {
          // fall through to the browser voice
        }
      }
      return browser.speak(text);
    },
    [browser],
  );

  return { canSpeak: true, speak };
}

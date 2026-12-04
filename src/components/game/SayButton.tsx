"use client";

import { useState } from "react";
import { LoaderCircle, Volume2 } from "lucide-react";
import { useI18n } from "@/i18n";
import { useSpeech } from "@/hooks/useSpeech";
import { naturalActive, speakNatural, unlockAudio, useNaturalVoice } from "@/lib/speech/natural";

/**
 * Reads an English sentence aloud: the natural on-device voice when it is ready, the device voice otherwise
 * (and as the fallback). A blank written as "______" is read as a short pause.
 */
/** `label` overrides the UI-language label (quizzes keep their own language). */
export function SayButton({ text, className = "", label }: { text: string; className?: string; label?: string }) {
  const { t } = useI18n();
  const device = useSpeech("en-GB");
  const voice = useNaturalVoice();
  const [busy, setBusy] = useState(false);
  const spoken = text.replace(/_{2,}/g, "…");
  if (!device.canSpeak && !naturalActive()) return null;

  const say = () => {
    unlockAudio();
    setBusy(true);
    const naturalFirst = naturalActive() && (voice.state === "ready" || !device.canSpeak);
    void (naturalFirst ? speakNatural(spoken).then((ok) => ok || device.speak(spoken)) : device.speak(spoken).then((ok) => ok || speakNatural(spoken))).finally(() => setBusy(false));
  };

  return (
    <button
      type="button"
      onClick={say}
      aria-label={label ?? t.learn.game.readAloud}
      title={label ?? t.learn.game.readAloud}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--primary)] transition-transform duration-100 hover:bg-white/5 active:scale-95 ${className}`}
    >
      {busy ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
    </button>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Volume2, VolumeX } from "lucide-react";
import { useI18n } from "@/i18n";
import { canSpeak, speak, warmUp, type SpeakFailure, type SpeechLang } from "@/lib/speech/speak";
import { registerSpeechButton } from "@/lib/speech/check";
import { useSpeechReasonText } from "@/components/speech/speechText";

/**
 * The read-aloud button, for every language and page: it goes through `speak()` (lib/speech/speak), shows a
 * spinner while the voice gets ready, and says why when it stayed silent instead of failing quietly.
 * `label` overrides the UI-language label (quizzes keep their own language).
 */
export function SpeakButton({ text, lang, className = "", label }: { text: string; lang: SpeechLang; className?: string; label?: string }) {
  const { t } = useI18n();
  const R = useSpeechReasonText();
  const ref = useRef<HTMLButtonElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [why, setWhy] = useState<SpeakFailure | undefined>();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(canSpeak(lang)), [lang]);
  useEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;
    return registerSpeechButton(el, { text, lang });
  }, [text, lang, ready]);
  // A new line on the same button starts clean.
  useEffect(() => {
    setState("idle");
    ref.current?.removeAttribute("data-speech-result");
  }, [text]);
  if (!ready) return null;

  const say = () => {
    setState("busy");
    void speak({ text, lang }).then((r) => {
      ref.current?.setAttribute("data-speech-result", r.ok ? "ok" : "fail");
      ref.current?.setAttribute("data-speech-engine", r.engine ?? r.reason ?? "");
      setWhy(r.reason);
      setState(r.ok ? "idle" : "failed");
    });
  };
  const name = label ?? t.learn.game.readAloud;
  const failed = state === "failed";

  return (
    <button
      ref={ref}
      type="button"
      onClick={say}
      onPointerEnter={() => warmUp(text, lang)}
      onFocus={() => warmUp(text, lang)}
      aria-label={name}
      title={failed && why ? R.reasons[why] : name}
      data-speech-button={lang}
      className={`relative inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-transform duration-100 hover:bg-white/5 active:scale-95 ${failed ? "text-[var(--error)]" : "text-[var(--primary)]"} ${className}`}
    >
      {state === "busy" ? <LoaderCircle className="size-5 animate-spin motion-reduce:animate-none" aria-hidden /> : failed ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
      {failed && why && (
        <span role="status" className="sr-only">
          {R.reasons[why]}
        </span>
      )}
    </button>
  );
}

/** Reads an English sentence aloud. */
export function SayButton({ text, className, label }: { text: string; className?: string; label?: string }) {
  return <SpeakButton text={text} lang="en" className={className} label={label} />;
}

/** A read-aloud button in the text's own language: English and Japanese; nothing for other languages yet. */
export function LangSay({ text, lang, className, label }: { text?: string; lang?: string; className?: string; label?: string }) {
  if (!text?.trim()) return null;
  if (lang === "ja") return <SpeakButton text={text} lang="ja" className={className} label={label} />;
  if (!lang || lang === "en") return <SpeakButton text={text} lang="en" className={className} label={label} />;
  return null;
}

"use client";

import { useSpeechTarget } from "@/lib/speech/check";
import { ExternalLink, LoaderCircle, Volume2 } from "lucide-react";
import type { Vocabulary } from "@/types";
import { fmt, useI18n } from "@/i18n";
import { useWordAudio } from "@/hooks/useWordAudio";
import { cambridgeUrl } from "@/lib/dictionary";

/**
 * IPA, a play button and a link to the Cambridge Dictionary (see useWordAudio
 * for how the recording and the en-GB voice are chosen).
 */
export function Pronounce({ card, className = "" }: { card: Vocabulary; className?: string }) {
  const { t } = useI18n();
  const G = t.learn.game;
  const { ipa, english, canPlay, play, silent, busy, voice } = useWordAudio(card);
  const target = useSpeechTarget<HTMLButtonElement>(card.word, card.languageId === "lang-ja" ? "ja" : "en");

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ${className}`}>
      {canPlay && (
        <button ref={target} type="button" onClick={() => play()} aria-label={G.speak} className="inline-flex size-9 items-center justify-center rounded-full text-[var(--primary)] hover:bg-white/5 active:scale-95">
          {busy ? <LoaderCircle className="size-5 animate-spin" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
        </button>
      )}
      {english && <span className="text-xs font-semibold text-muted">{voice.voice === "af_heart" ? "US" : "UK"}</span>}
      {ipa && <span className="font-mono text-text/85">{ipa}</span>}
      {english && (
        <a
          href={cambridgeUrl(card.word)}
          target="_blank"
          rel="noopener noreferrer"
          title={G.cambridgeHint}
          className="ml-auto inline-flex h-8 items-center gap-1 rounded-full border border-white/15 px-3 text-xs text-text/85 hover:border-[var(--gold)]/60"
        >
          {G.cambridge}
          <ExternalLink className="size-3.5" aria-hidden />
        </a>
      )}
      {english && voice.state === "loading" && voice.progress < 100 && <span className="w-full text-xs text-muted">{fmt(G.voiceLoading, { n: voice.progress })}</span>}
      {silent && <span className="w-full text-xs text-[var(--warning)]">{G.noVoice}</span>}
    </div>
  );
}

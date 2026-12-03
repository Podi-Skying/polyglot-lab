"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Volume2 } from "lucide-react";
import type { Vocabulary } from "@/types";
import { useI18n } from "@/i18n";
import { useSpeech } from "@/hooks/useSpeech";
import { cambridgeUrl, lookupWord } from "@/lib/dictionary";
import { getDB } from "@/lib/db";

/**
 * IPA, a play button and a link to the Cambridge Dictionary. The first time a
 * card is shown, its IPA and UK recording are looked up once and kept on the
 * card (an empty IPA marks "looked up, nothing found"). Without a UK recording
 * the browser's en-GB voice reads the word.
 */
export function Pronounce({ card, className = "" }: { card: Vocabulary; className?: string }) {
  const { t } = useI18n();
  const G = t.learn.game;
  const { canSpeak, speak } = useSpeech("en-GB");
  const [ipa, setIpa] = useState(card.pronunciation);
  const [audio, setAudio] = useState(card.audioUrl);
  const english = card.languageId === "lang-en";

  useEffect(() => {
    setIpa(card.pronunciation);
    setAudio(card.audioUrl);
    if (!english || card.pronunciation !== undefined) return;
    const ctrl = new AbortController();
    void lookupWord(card.word, ctrl.signal).then(async (entry) => {
      if (ctrl.signal.aborted) return;
      // Offline or a network error: try again next time rather than recording "nothing found".
      if (entry === null && !navigator.onLine) return;
      const pronunciation = entry?.phonetic ?? "";
      setIpa(pronunciation);
      setAudio(entry?.audioUk);
      await getDB().vocabulary.update(card.id, { pronunciation, ...(entry?.audioUk ? { audioUrl: entry.audioUk } : {}) });
    });
    return () => ctrl.abort();
  }, [card.id, card.word, card.pronunciation, card.audioUrl, english]);

  const play = () => {
    if (audio) {
      const a = new Audio(audio);
      a.play().catch(() => canSpeak && speak(card.word));
    } else if (canSpeak) speak(card.word);
  };

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-sm ${className}`}>
      {(audio || canSpeak) && (
        <button type="button" onClick={play} aria-label={G.speak} className="inline-flex size-9 items-center justify-center rounded-full text-[var(--primary)] hover:bg-white/5 active:scale-95">
          <Volume2 className="size-5" aria-hidden />
        </button>
      )}
      {english && <span className="text-xs font-semibold text-muted">UK</span>}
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
      {audio && <span className="w-full text-[0.7rem] text-muted">{G.audioCredit}</span>}
    </div>
  );
}

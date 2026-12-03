"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Vocabulary } from "@/types";
import { useSpeech } from "./useSpeech";
import { enrichCard } from "@/lib/dictionary/enrich";

/**
 * A card's pronunciation. The first time a card is shown it is looked up once in the public dictionary
 * (enrichCard), which keeps its IPA and English facts on the card (an empty IPA marks "nothing found"). `play()` has the browser's en-GB voice read the word,
 * right inside the tap so Safari and iOS allow it. The dictionary's recording links are not used: they
 * started answering 403 in December 2026, and a failed recording left the voice outside the tap, so silent.
 * `silent` turns true when the device didn't speak, so the page can say why.
 */
export function useWordAudio(card: Vocabulary | undefined) {
  const { canSpeak, speak } = useSpeech("en-GB");
  const [ipa, setIpa] = useState(card?.pronunciation);
  const [silent, setSilent] = useState(false);
  const english = card?.languageId === "lang-en";

  const id = card?.id;
  const word = card?.word ?? "";
  const pronunciation = card?.pronunciation;
  const looked = !!card?.dictionary;
  const cardRef = useRef(card);
  cardRef.current = card;

  useEffect(() => {
    setIpa(pronunciation);
    const c = cardRef.current;
    if (!c || !english || looked) return;
    const ctrl = new AbortController();
    void enrichCard(c, ctrl.signal).then((next) => {
      if (next && !ctrl.signal.aborted) setIpa(next.pronunciation);
    });
    return () => ctrl.abort();
  }, [id, word, pronunciation, looked, english]);

  useEffect(() => setSilent(false), [id]);

  const play = useCallback(
    /** `auto`: played without a tap (a listening question opening); a browser may refuse that, so no warning. */
    (text?: string, auto = false) => {
      void speak(text ?? word).then((ok) => !auto && setSilent(!ok));
    },
    [word, speak],
  );

  return { ipa, english, canPlay: canSpeak, play, silent };
}

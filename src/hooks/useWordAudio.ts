"use client";

import { useCallback, useEffect, useState } from "react";
import type { Vocabulary } from "@/types";
import { useSpeech } from "./useSpeech";
import { lookupWord } from "@/lib/dictionary";
import { getDB } from "@/lib/db";

/**
 * A card's pronunciation. Its IPA is looked up once, the first time the card is shown, and kept on the card
 * (an empty IPA marks "looked up, nothing found"). `play()` has the browser's en-GB voice read the word,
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

  useEffect(() => {
    setIpa(pronunciation);
    if (!id || !english || pronunciation !== undefined) return;
    const ctrl = new AbortController();
    void lookupWord(word, ctrl.signal).then(async (entry) => {
      if (ctrl.signal.aborted) return;
      // Offline or a network error: try again next time rather than recording "nothing found".
      if (entry === null && !navigator.onLine) return;
      const found = entry?.phonetic ?? "";
      setIpa(found);
      await getDB().vocabulary.update(id, { pronunciation: found });
    });
    return () => ctrl.abort();
  }, [id, word, pronunciation, english]);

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

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Vocabulary } from "@/types";
import { useSpeech } from "./useSpeech";
import { enrichCard } from "@/lib/dictionary/enrich";
import { naturalActive, prefetchNatural, preloadNatural, speakNatural, unlockAudio, useNaturalVoice } from "@/lib/speech/natural";

/**
 * A card's pronunciation. The first time a card is shown it is looked up once in the public dictionary
 * (enrichCard), which keeps its IPA and English facts on the card (an empty IPA marks "nothing found"). `play()` reads
 * English with the natural on-device voice (lib/speech/natural, Kokoro); while that model is still downloading,
 * or where it can't run, the browser's en-GB voice reads it instead, right inside the tap so Safari and iOS allow it. The dictionary's recording links are not used: they
 * started answering 403 in December 2026, and a failed recording left the voice outside the tap, so silent.
 * `silent` turns true when the device didn't speak, so the page can say why.
 */
export function useWordAudio(card: Vocabulary | undefined) {
  const { canSpeak, speak } = useSpeech("en-GB");
  const [ipa, setIpa] = useState(card?.pronunciation);
  const [silent, setSilent] = useState(false);
  const [busy, setBusy] = useState(false);
  const voice = useNaturalVoice();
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
  useEffect(() => {
    if (english) preloadNatural();
  }, [english]);
  // Make this card's clip while the learner reads it, so the tap plays at once.
  useEffect(() => {
    if (english && word && voice.state === "ready") prefetchNatural(word);
  }, [english, word, voice.state, voice.voice]);

  const play = useCallback(
    /** `auto`: played without a tap (a listening question opening); a browser may refuse that, so no warning. */
    (text?: string, auto = false) => {
      const say = text ?? word;
      if (!auto) unlockAudio();
      // Natural voice once its model is ready; the device voice meanwhile, so the first taps aren't silent.
      // If the device voice stays silent while the model downloads, wait for the model instead.
      if (english && naturalActive()) {
        const naturalFirst = voice.state === "ready" || !canSpeak;
        setBusy(true);
        void (naturalFirst ? speakNatural(say).then((ok) => ok || speak(say)) : speak(say).then((ok) => ok || speakNatural(say)))
          .then((ok) => !auto && setSilent(!ok))
          .finally(() => setBusy(false));
        return;
      }
      void speak(say).then((ok) => !auto && setSilent(!ok));
    },
    [word, speak, english, voice.state, canSpeak],
  );

  return { ipa, english, canPlay: canSpeak || (english && naturalActive()), play, silent, busy, voice };
}

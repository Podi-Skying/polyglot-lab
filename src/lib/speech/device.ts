/**
 * The browser's own text-to-speech (Web Speech API), shared by the whole app.
 *
 * Browsers are fussy about it: Safari and iOS only speak when `speak()` runs inside the tap itself, Chrome can
 * drop a `speak()` that comes straight after `cancel()`, Chrome can sit paused after the tab was in the
 * background, voices load late, and an utterance can be garbage-collected mid-sentence. So: one voice list for
 * the app, a real voice for the language once voices arrive, resume first, speak in the tap unless something
 * had to be cancelled, keep the utterance referenced until it ends, and never read Japanese with an English
 * voice (that is silent or gibberish): report "no voice" instead.
 */

export type SpeechLang = "en" | "ja";
const TAG: Record<SpeechLang, string> = { en: "en-GB", ja: "ja-JP" };

let voices: SpeechSynthesisVoice[] = [];
let watching = false;
const listeners = new Set<() => void>();

export function deviceSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

function load() {
  if (!deviceSupported()) return;
  voices = window.speechSynthesis.getVoices();
  listeners.forEach((l) => l());
}

function watch() {
  if (watching || !deviceSupported()) return;
  watching = true;
  load();
  window.speechSynthesis.addEventListener("voiceschanged", load);
}

/** Calls `l` whenever the device's voice list changes. */
export function onVoicesChanged(l: () => void) {
  watch();
  listeners.add(l);
  return () => listeners.delete(l);
}

const norm = (l: string) => l.replace("_", "-").toLowerCase();

/** Whether the device has listed its voices yet (Chrome fills the list a moment after load). */
export function voicesKnown() {
  watch();
  return voices.length > 0;
}

/**
 * Voices known to read well, best first; and Apple's novelty voices (Eddy, Flo, Grandma…), which macOS lists
 * first for every language but which read oddly and in Chrome can stay silent.
 */
const PREFER: Record<SpeechLang, RegExp[]> = {
  en: [/^Daniel/, /Google UK English/, /^(Serena|Kate|Arthur|Martha)/, /Microsoft (Libby|Sonia|Ryan)/, /^Samantha/, /Google US English/],
  ja: [/^Kyoko/, /^O-?ren/i, /^Otoya/, /^Hattori/, /Google 日本語/, /Microsoft (Nanami|Haruka|Ayumi|Ichiro|Sayaka|Keita)/],
};
const NOVELTY = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley|Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph|Fred|Kathy)\b/;

/** The device voice for a language: a known good voice, then a local exact match, then any voice of it. */
export function deviceVoice(lang: SpeechLang): SpeechSynthesisVoice | null {
  watch();
  const want = norm(TAG[lang]);
  const mine = voices.filter((v) => norm(v.lang) === lang || norm(v.lang).startsWith(`${lang}-`));
  if (!mine.length) return null;
  for (const re of PREFER[lang]) {
    const v = mine.find((x) => re.test(x.name));
    if (v) return v;
  }
  const usual = mine.filter((v) => !NOVELTY.test(v.name));
  const pool = usual.length ? usual : mine;
  return pool.find((v) => norm(v.lang) === want && v.localService) ?? pool.find((v) => norm(v.lang) === want) ?? pool[0];
}

/** Every device voice of a language, for the check panel. */
export function deviceVoices(lang: SpeechLang) {
  watch();
  return voices.filter((v) => norm(v.lang) === lang || norm(v.lang).startsWith(`${lang}-`));
}

export type DeviceFailure = "unsupported" | "no-voice" | "silent" | "error";

let current: SpeechSynthesisUtterance | null = null;

/**
 * Speaks with the device voice. Resolves once speech starts (ok) or fails (with the reason); `onEnd` runs when
 * it finishes. Call it inside the tap where possible.
 */
export function speakDevice(text: string, lang: SpeechLang, onEnd?: () => void): Promise<{ ok: true } | { ok: false; reason: DeviceFailure }> {
  return new Promise((resolve) => {
    if (!deviceSupported()) return resolve({ ok: false, reason: "unsupported" });
    watch();
    const voice = deviceVoice(lang);
    // Voices listed and none speaks this language: an English voice would read Japanese as silence.
    if (!voice && voicesKnown() && lang !== "en") return resolve({ ok: false, reason: "no-voice" });
    const synth = window.speechSynthesis;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = TAG[lang];
    try {
      if (voice) u.voice = voice;
    } catch {
      // A voice object the browser won't take: the language alone still picks one.
    }
    u.rate = 0.9;
    let settled = false;
    const done = (r: { ok: true } | { ok: false; reason: DeviceFailure }) => {
      if (settled) return;
      settled = true;
      resolve(r);
    };
    u.onstart = () => done({ ok: true });
    u.onerror = (e) => {
      // "interrupted"/"canceled": another line took over; that one counts, this one ended.
      done({ ok: false, reason: "error" });
      if (e.error === "interrupted" || e.error === "canceled") onEnd?.();
    };
    u.onend = () => {
      if (current === u) current = null;
      done({ ok: true });
      onEnd?.();
    };
    current = u;
    synth.resume();
    if (synth.speaking || synth.pending) {
      synth.cancel();
      // Chrome drops a speak() that follows cancel() in the same tick.
      window.setTimeout(() => synth.speak(u), 60);
    } else synth.speak(u);
    // No start within four seconds: silent (Chrome stuck, no audio device, or the voice failed).
    window.setTimeout(() => {
      if (settled) return;
      if (synth.speaking) return done({ ok: true });
      done({ ok: false, reason: "silent" });
      onEnd?.();
    }, 4000);
  });
}

export function stopDevice() {
  if (deviceSupported() && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel();
}

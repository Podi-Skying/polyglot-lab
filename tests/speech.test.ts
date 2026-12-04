import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A stand-in for the browser's speechSynthesis: records what was spoken and lets the test fire events. */
function fakeSpeech(voices: { name: string; lang: string; localService?: boolean }[]) {
  const spoken: { text: string; lang: string; voice?: { name: string } }[] = [];
  let last: { onstart?: () => void; onend?: () => void } | null = null;
  const synth = {
    speaking: false,
    pending: false,
    getVoices: () => voices,
    addEventListener: () => {},
    resume: () => {},
    cancel: vi.fn(),
    speak: vi.fn((u: { text: string; lang: string; voice?: { name: string } } & { onstart?: () => void; onend?: () => void }) => {
      spoken.push({ text: u.text, lang: u.lang, voice: u.voice });
      last = u;
    }),
  };
  class Utterance {
    text: string;
    lang = "";
    voice?: { name: string };
    rate = 1;
    onstart?: () => void;
    onend?: () => void;
    onerror?: () => void;
    constructor(text: string) {
      this.text = text;
    }
  }
  vi.stubGlobal("window", { speechSynthesis: synth, setTimeout, clearTimeout });
  vi.stubGlobal("SpeechSynthesisUtterance", Utterance);
  return { synth, spoken, start: () => last?.onstart?.(), end: () => last?.onend?.() };
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("device speech", () => {
  it("won't read Japanese with an English voice: reports no voice", async () => {
    const f = fakeSpeech([{ name: "Daniel", lang: "en-GB" }]);
    const { speakDevice } = await import("@/lib/speech/device");
    await expect(speakDevice("食べます", "ja")).resolves.toEqual({ ok: false, reason: "no-voice" });
    expect(f.synth.speak).not.toHaveBeenCalled();
  });

  it("uses the device's Japanese voice and resolves when speech starts", async () => {
    const f = fakeSpeech([
      { name: "Daniel", lang: "en-GB" },
      { name: "Kyoko", lang: "ja-JP", localService: true },
    ]);
    const { speakDevice } = await import("@/lib/speech/device");
    const p = speakDevice("食べます", "ja");
    f.start();
    await expect(p).resolves.toEqual({ ok: true });
    expect(f.spoken[0]).toMatchObject({ text: "食べます", lang: "ja-JP", voice: { name: "Kyoko" } });
  });

  it("calls it silent when speech never starts", async () => {
    fakeSpeech([{ name: "Daniel", lang: "en-GB" }]);
    const { speakDevice } = await import("@/lib/speech/device");
    const p = speakDevice("Hello", "en");
    vi.advanceTimersByTime(4100);
    await expect(p).resolves.toEqual({ ok: false, reason: "silent" });
  });

  it("waits a moment after cancelling, so Chrome doesn't drop the new line", async () => {
    const f = fakeSpeech([{ name: "Daniel", lang: "en-GB" }]);
    f.synth.speaking = true;
    const { speakDevice } = await import("@/lib/speech/device");
    void speakDevice("Hello", "en");
    expect(f.synth.cancel).toHaveBeenCalled();
    expect(f.synth.speak).not.toHaveBeenCalled();
    vi.advanceTimersByTime(100);
    expect(f.synth.speak).toHaveBeenCalledTimes(1);
  });
});

describe("speak()", () => {
  it("records each attempt with its engine or reason", async () => {
    const f = fakeSpeech([{ name: "Daniel", lang: "en-GB" }]);
    vi.stubGlobal("performance", { now: () => 0 });
    const s = await import("@/lib/speech/speak");
    const r = await s.speak({ text: "これは録音のない文です。", lang: "ja" });
    expect(r).toMatchObject({ ok: false, reason: "no-voice", tried: ["device"] });
    expect(f.synth.speak).not.toHaveBeenCalled();
  });

  it("reads an English blank as a pause", async () => {
    const f = fakeSpeech([{ name: "Daniel", lang: "en-GB" }]);
    vi.stubGlobal("performance", { now: () => 0 });
    const s = await import("@/lib/speech/speak");
    const p = s.speak({ text: "I ______ coffee.", lang: "en", auto: true });
    await Promise.resolve();
    f.start();
    await expect(p).resolves.toMatchObject({ ok: true, engine: "device" });
    expect(f.spoken[0].text).toBe("I … coffee.");
  });
});

describe("voice choice", () => {
  it("prefers a known good voice over the novelty voices macOS lists first", async () => {
    fakeSpeech([
      { name: "Eddy (日文（日本）)", lang: "ja-JP", localService: true },
      { name: "Flo (日文（日本）)", lang: "ja-JP", localService: true },
      { name: "Kyoko", lang: "ja-JP", localService: true },
      { name: "Eddy (English (UK))", lang: "en-GB", localService: true },
      { name: "Daniel", lang: "en-GB", localService: true },
    ]);
    const { deviceVoice } = await import("@/lib/speech/device");
    expect(deviceVoice("ja")?.name).toBe("Kyoko");
    expect(deviceVoice("en")?.name).toBe("Daniel");
  });
  it("skips novelty voices when no known voice is there", async () => {
    fakeSpeech([
      { name: "Eddy (日文（日本）)", lang: "ja-JP", localService: true },
      { name: "Some Voice", lang: "ja-JP", localService: true },
    ]);
    const { deviceVoice } = await import("@/lib/speech/device");
    expect(deviceVoice("ja")?.name).toBe("Some Voice");
  });
});

// Natural English speech, generated on this device with Kokoro-82M (see vendor/kokoro/README.md).
// Messages in: {type:"load"} | {type:"speak", id, text, voice}. Out: progress, ready, failed, audio.
import { KokoroTTS, env } from "./vendor/kokoro/kokoro.web.js";

env.wasmPaths = new URL("./vendor/kokoro/", import.meta.url).href;

let loading = null;
function load() {
  if (!loading) {
    loading = KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
      dtype: "q8",
      device: "wasm",
      progress_callback: (p) => {
        if (p.status === "progress" && typeof p.file === "string" && p.file.endsWith(".onnx")) postMessage({ type: "progress", value: Math.round(p.progress ?? 0) });
      },
    }).catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

onmessage = async ({ data }) => {
  if (data.type === "load") {
    try {
      await load();
      postMessage({ type: "ready" });
    } catch (e) {
      postMessage({ type: "failed", error: String(e) });
    }
  } else if (data.type === "speak") {
    try {
      const tts = await load();
      const out = await tts.generate(data.text, { voice: data.voice, speed: data.speed ?? 1 });
      const pcm = out.audio;
      postMessage({ type: "audio", id: data.id, pcm, rate: out.sampling_rate }, [pcm.buffer]);
    } catch (e) {
      postMessage({ type: "audio", id: data.id, error: String(e) });
    }
  }
};

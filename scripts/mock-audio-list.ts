/**
 * Lists the mock listening tests' parts for recording: one clip per part, the narrator's intro first.
 * Run: npx vite-node --config vitest.config.ts scripts/mock-audio-list.ts > /tmp/mock-parts.json
 * then: v/bin/python scripts/mock_audio.py /tmp/mock-parts.json <model.onnx> <voices.bin> public/audio/mock
 */
import { LISTENING_TESTS } from "@/data/mockTests";
import { NARRATOR } from "@/data/mockTests/listening1";

console.log(
  JSON.stringify(
    LISTENING_TESTS.flatMap((t) => t.parts.map((p) => ({ file: `${t.id}-${p.id}`, turns: [{ voice: NARRATOR, text: p.intro }, ...p.script] }))),
    null,
    1,
  ),
);

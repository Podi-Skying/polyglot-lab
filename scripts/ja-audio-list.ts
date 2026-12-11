/**
 * Lists every Japanese line the workshop reads aloud (model sentences and forge
 * forms), with a phonetic kana version for the speech engine.
 * Run: npx vite-node --config vitest.config.ts scripts/ja-audio-list.ts > /tmp/ja-lines.json
 */
import { GRAMMAR_POINTS, MISSIONS, VERBS } from "@/data/japanese";
import { canonical, renderSentence } from "@/lib/japanese/sentence";
import { FORGE_FORMS, conjugate, specFromKey } from "@/lib/japanese/verbs";
import { audioKey } from "@/lib/japanese/audio";
import { STORIES } from "@/data/stories";
import { lineSpoken, lineText, parseLine } from "@/lib/japanese/story";

const lines = new Map<string, string>();
const PHONETIC: Record<string, string> = { は: "わ", へ: "え", を: "お" };

for (const m of MISSIONS) {
  const a = canonical(m);
  // Kana with particles spelled as spoken, so the engine can't misread kanji or は.
  const phon = renderSentence({ ...a, parts: a.parts.map((p) => ({ ...p, particle: (PHONETIC[p.particle] ?? p.particle) as typeof p.particle })) }, true);
  lines.set(renderSentence(a), phon);
}
for (const g of GRAMMAR_POINTS) if (g.exampleKana && !lines.has(g.example)) lines.set(g.example, g.exampleKana);
for (const v of VERBS) {
  lines.set(v.dict, v.kana);
  for (const f of FORGE_FORMS) {
    const c = conjugate(v, specFromKey(f));
    lines.set(c.surface, c.kana);
  }
}
// Picture stories: every scene line and recall question (read-aloud buttons).
for (const st of STORIES)
  for (const l of [...st.scenes.flatMap((sc) => sc.lines.map(([ja]) => ja)), ...st.recall.map((r) => r.qJa)]) {
    const t = parseLine(l);
    lines.set(lineText(t), lineSpoken(t));
  }
console.log(JSON.stringify([...lines].map(([text, kana]) => ({ text, kana, file: audioKey(text) })), null, 1));

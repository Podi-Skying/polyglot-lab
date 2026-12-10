import type { PassageGap, TrainingQuestion } from "@/lib/cards/training";
import { acceptedForms } from "@/lib/japanese/vocab";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A chunk's own examples with the chunk as a gap (one card, so one answer however many gaps). */
export function chunkPassage(id: string, expression: string, examples: string[], ja: boolean): NonNullable<TrainingQuestion["passage"]> | null {
  const picked: { before: string; form: string; after: string }[] = [];
  for (const ex of examples) {
    const s = ex.trim();
    const at = ja ? s.indexOf(expression) : s.search(new RegExp(`(?<![\\p{L}])${esc(expression)}(?![\\p{L}])`, "iu"));
    if (at < 0) continue;
    picked.push({ before: s.slice(0, at), form: s.slice(at, at + expression.length), after: s.slice(at + expression.length) });
    if (picked.length === 3) break;
  }
  if (!picked.length) return null;
  const many = picked.length > 1;
  const gaps: PassageGap[] = picked.map((x) => ({ cardId: id, answer: x.form, ...(ja ? { accepted: acceptedForms(x.form, x.form) } : {}), skill: "recall", activity: "sentence_application" }));
  const segments = picked.flatMap((x, i) => [`${i ? "\n" : ""}${many ? `${i + 1}. ` : ""}${x.before}`, i, x.after]);
  return { segments, gaps };
}

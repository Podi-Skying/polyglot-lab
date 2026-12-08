/** Typed-answer checking for single words and short phrases. Pure, no AI. */

export const normalizeAnswer = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}'\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export type AnswerVerdict = "correct" | "synonym" | "typo" | "wrong";

/**
 * Exact match against any accepted form. A one-letter slip on a longer word is
 * reported as "typo" so the feedback can say so, but it still isn't correct:
 * spelling is part of knowing the word.
 *
 * `synonyms` are other words that fit the same sentence (data/synonyms.ts): typed exactly, they are
 * "synonym", right but not the card's word, so they cost nothing and gain nothing.
 */
export function checkAnswer(input: string, accepted: string[], synonyms: string[] = []): AnswerVerdict {
  const a = normalizeAnswer(input);
  if (!a) return "wrong";
  const targets = accepted.map(normalizeAnswer).filter(Boolean);
  if (targets.includes(a)) return "correct";
  const near = synonyms.map(normalizeAnswer).filter((s) => s && !targets.includes(s));
  if (near.includes(a)) return "synonym";
  if (targets.some((t) => t.length >= 5 && editDistance(a, t) === 1)) return "typo";
  return "wrong";
}

/** Replace the first whole-word occurrence of the word (or a listed form) with a blank. */
export function blankOut(sentence: string, forms: string[]): string | null {
  for (const f of [...forms].sort((x, y) => y.length - x.length)) {
    const re = new RegExp(`\\b${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (re.test(sentence)) return sentence.replace(re, "______");
  }
  return null;
}

export const fillBlank = (prompt: string, word: string) => prompt.replace("______", word);

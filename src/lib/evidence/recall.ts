/**
 * Automatic scoring of a typed recall attempt against the reference answer.
 * This is a transparent word-overlap check, not a grammar judge: a correct
 * paraphrase can score low, so the learner's own grade is kept separately.
 */

import type { RecallVerdict } from "@/types";

export { RECALL_VERDICTS, type RecallVerdict } from "@/types";

export interface RecallScore {
  /** 0–1, F1 of the longest common word sequence. */
  score: number;
  verdict: RecallVerdict;
  /** Reference words (normalised) that the answer did not contain, in order. */
  missing: string[];
  /** Answer words (normalised) not found in the reference, in order. */
  extra: string[];
}

export const CORRECT_AT = 0.97;
export const ALMOST_AT = 0.6;

const CONTRACTIONS: [RegExp, string][] = [
  [/\bcan't\b/g, "cannot"],
  [/\bwon't\b/g, "will not"],
  [/\bshan't\b/g, "shall not"],
  [/\bcan not\b/g, "cannot"],
  [/n't\b/g, " not"],
  [/'re\b/g, " are"],
  [/'m\b/g, " am"],
  [/'ll\b/g, " will"],
  [/'ve\b/g, " have"],
  [/'d\b/g, " would"],
];

const CJK = /[぀-ヿ㐀-鿿가-힯]/;

/** Lower-case, expand English contractions, drop punctuation, split into words (or characters for CJK). */
export function tokenize(text: string): string[] {
  let s = text.normalize("NFKC").toLowerCase().replace(/[’‘`]/g, "'");
  for (const [re, to] of CONTRACTIONS) s = s.replace(re, to);
  s = s.replace(/'s\b/g, "s").replace(/[^\p{L}\p{N}\s]/gu, " ");
  const out: string[] = [];
  for (const word of s.split(/\s+/).filter(Boolean)) {
    if (CJK.test(word)) out.push(...Array.from(word));
    else out.push(word);
  }
  return out;
}

/** Indices of a longest common subsequence of two token lists. */
function lcs(a: string[], b: string[]): { inA: boolean[]; inB: boolean[]; length: number } {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const inA = new Array<boolean>(a.length).fill(false);
  const inB = new Array<boolean>(b.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      inA[i++] = true;
      inB[j++] = true;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { inA, inB, length: dp[0][0] };
}

export function scoreRecall(answer: string, reference: string): RecallScore {
  const a = tokenize(answer);
  const r = tokenize(reference);
  if (a.length === 0 || r.length === 0) return { score: 0, verdict: "incorrect", missing: r, extra: a };
  const { inA, inB, length } = lcs(a, r);
  const precision = length / a.length;
  const recall = length / r.length;
  const score = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  const rounded = Math.round(score * 100) / 100;
  return {
    score: rounded,
    verdict: score >= CORRECT_AT ? "correct" : score >= ALMOST_AT ? "almost" : "incorrect",
    missing: r.filter((_, i) => !inB[i]),
    extra: a.filter((_, i) => !inA[i]),
  };
}

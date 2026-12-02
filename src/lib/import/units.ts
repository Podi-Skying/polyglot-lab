/**
 * Parse a pasted or uploaded list of numbered lines into { number → text }.
 * Accepts "1. text", "1) text", "1、text", "001 text", "(1) text", "１．text" (full-width),
 * and lines that continue the previous item. Blank lines and page numbers are ignored.
 * Unnumbered lists fall back to line order.
 */
export function parseNumberedLines(raw: string): Map<number, string> {
  const normalised = raw
    .replace(/\r\n?/g, "\n")
    // full-width digits and punctuation → ASCII
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, (c, offset, str) => (/\d/.test(str[offset - 1] ?? "") ? "." : c));

  const lines = normalised.split("\n").map((l) => l.trim());
  const numbered = /^\(?(\d{1,4})\s*[.)、:：\]]?\s+|^\(?(\d{1,4})[.)、:：\]]\s*/;
  const out = new Map<number, string>();
  let current: number | null = null;
  let sawNumber = false;

  for (const line of lines) {
    if (!line || /^\d{1,4}$/.test(line)) continue; // blank line or bare page number
    const m = line.match(numbered);
    // A new item must be the next number, or a larger one written with punctuation ("12." / "12)").
    // That keeps wrapped lines such as "30 秒で…" or "3 回も…" as continuations.
    const n = m ? Number(m[1] ?? m[2]) : NaN;
    const hasPunct = m ? /[.)、:：\]]/.test(m[0]) : false;
    const prev: number = current ?? 0;
    if (m && (n === prev + 1 || (hasPunct && n > prev))) {
      const text = line.slice(m[0].length).trim();
      if (text) {
        current = n;
        sawNumber = true;
        out.set(n, text);
        continue;
      }
    }
    if (current !== null) {
      out.set(current, `${out.get(current)}${needsSpace(out.get(current)!, line) ? " " : ""}${line}`);
    } else if (!sawNumber) {
      out.set(out.size + 1, line);
    }
  }
  return out;
}

/** Latin text joins with a space; CJK text joins directly. */
function needsSpace(prev: string, next: string): boolean {
  return /[A-Za-z0-9,.;:!?'"]$/.test(prev) && /^[A-Za-z0-9"'(]/.test(next);
}

export interface PairedBlock {
  /** Prompt numbers in this block, in order. */
  numbers: number[];
  /** Answer lines found after the block, wrapped lines already joined where obvious. */
  answers: string[];
}

export interface PairedParse {
  prompts: Map<number, string>;
  blocks: PairedBlock[];
}

const LATIN = /[A-Za-z]/g;
const CJK = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;

function isMostlyLatin(line: string): boolean {
  const latin = line.match(LATIN)?.length ?? 0;
  const cjk = line.match(CJK)?.length ?? 0;
  return latin > 0 && latin >= cjk * 3;
}

/** A line ending in a word that can't end a sentence ("…because he had a") was wrapped. */
const DANGLING = /\b(a|an|the|of|to|and|but|or|in|on|at|for|with|from|by|my|your|our|their|its|than|very)$/i;

/** A line opening with a linking adverb continues the previous answer's second sentence. */
const CONNECTIVE = /^(However|Therefore|Moreover|Besides|Otherwise|Instead|Nevertheless)\s*,/

const tidy = (s: string) => s.replace(/\s+([.,!?;:])/g, "$1").replace(/\s+/g, " ").trim();

/**
 * Parse a "drill book" layout where a block of numbered prompts (e.g. Japanese)
 * is followed by the same number of unnumbered answers (e.g. English), in order:
 *
 *   1. 日本語の文…
 *   2. 日本語の文…
 *   English answer one.
 *   English answer two that wraps
 *   onto a second line.
 *   3. …
 *
 * Answer lines that start with a lowercase letter are joined to the previous
 * line. Remaining ambiguity (a wrapped line starting with a capital) shows up
 * as a block with more answers than prompts, which the learner fixes in the
 * review step with mergeAnswerLines().
 */
export function parsePairedBlocks(raw: string): PairedParse {
  const prompts = new Map<number, string>();
  const blocks: PairedBlock[] = [];

  const lines = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim());

  let block: PairedBlock | null = null;
  let lastPrompt: number | null = null;
  let inAnswers = false;

  for (const line of lines) {
    if (!line || /^\d{1,4}$/.test(line)) continue;
    const m = line.match(/^(\d{1,4})\s*[.)、．:：]\s*(.+)$/);
    const n = m ? Number(m[1]) : NaN;
    if (m && !isMostlyLatin(m[2]) && (lastPrompt === null || n > lastPrompt)) {
      if (!block || inAnswers) {
        block = { numbers: [], answers: [] };
        blocks.push(block);
        inAnswers = false;
      }
      prompts.set(n, m[2].trim());
      block.numbers.push(n);
      lastPrompt = n;
      continue;
    }
    if (block && isMostlyLatin(line)) {
      const prev = block.answers[block.answers.length - 1];
      const wrapped = prev !== undefined && (/^[a-z(]/.test(line) || DANGLING.test(prev) || CONNECTIVE.test(line));
      if (inAnswers && wrapped) block.answers[block.answers.length - 1] = `${prev} ${line}`;
      else block.answers.push(line);
      inAnswers = true;
      continue;
    }
    // An unnumbered CJK line before any answers continues the previous prompt.
    if (!inAnswers && lastPrompt !== null) prompts.set(lastPrompt, `${prompts.get(lastPrompt)}${line}`);
  }

  for (const b of blocks) b.answers = b.answers.map(tidy);
  return { prompts, blocks };
}

/** Join answer line `index` onto the line before it (fixing a wrapped line). */
export function mergeAnswerLines(block: PairedBlock, index: number): PairedBlock {
  if (index <= 0 || index >= block.answers.length) return block;
  const answers = [...block.answers];
  answers.splice(index - 1, 2, tidy(`${answers[index - 1]} ${answers[index]}`));
  return { ...block, answers };
}

/** Answers for blocks whose counts match. Mismatched blocks are left out rather than shifted. */
export function pairedAnswers(blocks: PairedBlock[]): { answers: Map<number, string>; mismatched: PairedBlock[] } {
  const answers = new Map<number, string>();
  const mismatched: PairedBlock[] = [];
  for (const b of blocks) {
    if (b.answers.length !== b.numbers.length) {
      if (b.answers.length > 0) mismatched.push(b);
      continue;
    }
    b.numbers.forEach((n, i) => answers.set(n, b.answers[i]));
  }
  return { answers, mismatched };
}

/**
 * Kana → Hepburn romaji, for the reading line under Japanese words.
 * Particles are read as spoken: は → wa, へ → e, を → o.
 */

const BASE: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", を: "o", ん: "n",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
};

const YOON: Record<string, string> = { ゃ: "a", ゅ: "u", ょ: "o" };

/** Katakana → hiragana (ー stays). */
export const toHiragana = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

export function toRomaji(kana: string): string {
  const s = toHiragana(kana);
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const next = s[i + 1];
    if (c === "っ") {
      // Doubles the next consonant: きって → kitte, まっちゃ → matcha.
      const r = romajiAt(s, i + 1);
      out += r.text.startsWith("ch") ? "t" : (r.text[0] ?? "");
      continue;
    }
    if (c === "ー") {
      // Long vowel: repeat the previous vowel (コーヒー → koohii).
      const v = out.match(/[aeiou]$/)?.[0];
      if (v) out += v;
      continue;
    }
    if (next && YOON[next] && BASE[c]?.endsWith("i")) {
      const head = BASE[c].slice(0, -1);
      out += (head === "sh" || head === "ch" || head === "j" ? head : `${head}y`) + YOON[next];
      i++;
      continue;
    }
    if (c === "ん" && next && /[aiueoy]/.test(BASE[next]?.[0] ?? "")) {
      out += "n'";
      continue;
    }
    out += BASE[c] ?? c;
  }
  return out;
}

function romajiAt(s: string, i: number): { text: string } {
  const c = s[i];
  const next = s[i + 1];
  if (next && YOON[next] && BASE[c]?.endsWith("i")) {
    const head = BASE[c].slice(0, -1);
    return { text: (head === "sh" || head === "ch" || head === "j" ? head : `${head}y`) + YOON[next] };
  }
  return { text: BASE[c] ?? "" };
}

/** A particle as it is pronounced. */
export function particleRomaji(p: string): string {
  return p === "は" ? "wa" : p === "へ" ? "e" : p === "を" ? "o" : toRomaji(p);
}

/** Split kana into morae: きょ, っ, ー and ん are their own units, small ゃゅょぁぃぅぇぉ join the one before. */
export function morae(kana: string): string[] {
  const out: string[] = [];
  for (const c of kana) {
    if (/[ゃゅょぁぃぅぇぉャュョァィゥェォ]/.test(c) && out.length) out[out.length - 1] += c;
    else out.push(c);
  }
  return out;
}

/** Romaji for each mora, so it can sit under its own character (っ shows the doubled consonant, ー the long vowel). */
export function romajiPerMora(kana: string): string[] {
  const units = morae(kana);
  return units.map((u, i) => {
    if (u === "っ" || u === "ッ") return (toRomaji(units[i + 1] ?? "").match(/^ch/) ? "t" : (toRomaji(units[i + 1] ?? "")[0] ?? ""));
    if (u === "ー") return toRomaji(units[i - 1] ?? "").match(/[aeiou]$/)?.[0] ?? "-";
    return toRomaji(u);
  });
}

export interface RubySegment {
  text: string;
  /** Reading for a kanji run; absent for kana, which reads as written. */
  kana?: string;
}

const isKana = (c: string) => /[぀-ヿー]/.test(c);

/**
 * Line up a word with its reading so furigana sits on the kanji only:
 * 飲みます / のみます → 飲(の) みます; 勉強する → 勉強(べんきょう) する.
 * Kana before and after the kanji are matched off both ends.
 */
export function rubySegments(text: string, kana: string): RubySegment[] {
  if ([...text].every(isKana)) return [{ text }];
  const t = [...text];
  const k = [...kana];
  let head = 0;
  while (head < t.length && isKana(t[head]) && t[head] === k[head]) head++;
  let tail = 0;
  while (tail < t.length - head && isKana(t[t.length - 1 - tail]) && t[t.length - 1 - tail] === k[k.length - 1 - tail]) tail++;
  const segs: RubySegment[] = [];
  if (head) segs.push({ text: t.slice(0, head).join("") });
  segs.push({ text: t.slice(head, t.length - tail).join(""), kana: k.slice(head, k.length - tail).join("") });
  if (tail) segs.push({ text: t.slice(t.length - tail).join("") });
  return segs;
}

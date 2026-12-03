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
const toHiragana = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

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

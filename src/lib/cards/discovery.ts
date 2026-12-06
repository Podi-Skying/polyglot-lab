import type { Vocabulary } from "@/types";
import { REGIONS, SINS, themeById, themeCardId, type ThemeWord } from "@/data/realms";
import { IELTS_POOL, poolCardId } from "@/data/ieltsPool";

/** One word Discovery can still reveal, and the collection (tutorial theme or sin island) it joins. */
export interface DiscoveryItem {
  id: string;
  themeId: string;
  word: ThemeWord;
  /** 1–2 for IELTS words; absent for the tutorial theme. */
  tier?: 1 | 2;
  /** The learner already has this word (imported or saved by hand): discovering it only adds the tag. */
  existingId?: string;
}

const SIN_IDS = new Set<string>(SINS.map((s) => s.id));
const norm = (w: string) => w.trim().toLowerCase();

/**
 * What Discovery reveals next, in order. The tutorial region's own words come first, so a new learner
 * can reach its guardian; then the IELTS pool, AWL sublist 1 before the Writing Task 2 topic words.
 *
 * A word is done when a card with that word already sits in its collection. A word the learner has but
 * outside that collection is still revealed, as a tag on the existing card, never a second copy. An
 * IELTS word already on any sin island counts as done, so it never belongs to two islands.
 */
export function discoveryQueue(vocabulary: Vocabulary[]): DiscoveryItem[] {
  const english = vocabulary.filter((v) => v.languageId === "lang-en");
  const byId = new Map(english.map((v) => [v.id, v]));
  const byWord = new Map<string, Vocabulary>();
  for (const v of english) if (!byWord.has(norm(v.word))) byWord.set(norm(v.word), v);
  const find = (id: string, word: string) => byId.get(id) ?? byWord.get(norm(word));

  const out: DiscoveryItem[] = [];
  for (const region of REGIONS) {
    const theme = region.available && region.themeId ? themeById(region.themeId) : undefined;
    if (!theme) continue;
    for (const w of theme.words) {
      const id = themeCardId(theme.id, w.key);
      const have = find(id, w.word);
      if (have?.themeIds?.includes(theme.id)) continue;
      out.push({ id, themeId: theme.id, word: w, existingId: have?.id });
    }
  }
  for (const w of IELTS_POOL) {
    const id = poolCardId(w.key);
    const have = find(id, w.word);
    if (have?.themeIds?.some((t) => SIN_IDS.has(t))) continue;
    out.push({ id, themeId: w.sin, word: w, tier: w.tier, existingId: have?.id });
  }
  return out;
}

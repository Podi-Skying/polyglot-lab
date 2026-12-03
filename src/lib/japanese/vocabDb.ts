import { getDB, type PolyglotDB } from "@/lib/db";
import { ensureCard } from "@/lib/db/learning";
import type { Vocabulary } from "@/types";
import { JA_DISCOVERY_BATCH, JA_VOCAB_THEME, JA_WORDS, jaCardId } from "@/data/japaneseVocab";

/**
 * Collect the next few workshop words as Japanese vocabulary cards. Ids come from the word key, so running
 * it twice never duplicates a card; a word the learner already saved by hand gets the workshop tag instead
 * of a copy. Each new card gets its review card, so it joins the shared review queue.
 */
export async function discoverJaWords(languageId: string, today: string, n = JA_DISCOVERY_BATCH, db: PolyglotDB = getDB()): Promise<string[]> {
  const added: string[] = [];
  await db.transaction("rw", db.vocabulary, db.reviewCards, async () => {
    const existing = await db.vocabulary.where("languageId").equals(languageId).toArray();
    const ids = new Set(existing.map((v) => v.id));
    const byWord = new Map(existing.map((v) => [v.word.trim(), v]));
    for (const w of JA_WORDS) {
      if (added.length >= n) break;
      const id = jaCardId(w.key);
      if (ids.has(id)) continue;
      const same = byWord.get(w.surface);
      if (same) {
        if (!same.themeIds?.includes(JA_VOCAB_THEME)) await db.vocabulary.update(same.id, { themeIds: [...(same.themeIds ?? []), JA_VOCAB_THEME] });
        continue;
      }
      const now = new Date().toISOString();
      const card: Vocabulary = {
        id,
        languageId,
        word: w.surface,
        pronunciation: w.kana,
        translation: w.meaning,
        partOfSpeech: w.pos,
        exampleSentence: w.example,
        exampleTranslation: w.exampleEn,
        category: "everyday",
        source: "Polyglot Lab",
        themeIds: [JA_VOCAB_THEME],
        createdAt: now,
        updatedAt: now,
      };
      await db.vocabulary.add(card);
      await ensureCard("vocabulary", id, languageId, today, db);
      added.push(id);
    }
  });
  return added;
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import type { Vocabulary } from "@/types";
import type { CardMastery } from "@/lib/cards/mastery";
import { CardTile, realmPrimary } from "@/components/game/ui";
import { LangSay } from "@/components/game/SayButton";
import { discoverItem } from "@/lib/db/cards";
import { saveVocabulary } from "@/lib/db/learning";
import { lookupWord } from "@/lib/dictionary";
import { cefrLevel, loadCefr } from "@/lib/cefr";
import { findSchemaPhrase, guessSchema } from "@/data/schemas";
import { addSchemaCards } from "@/lib/schemas";
import { useSchemaText } from "@/components/schemas/text";
import { baseForms, isPhrase, judgeWord, loadPriority, pendingPriority, savePriority, withPriority } from "@/lib/mailbox";

/**
 * The word mailbox's card (lib/mailbox.ts): type a word, post it, and hear back whether you've learned
 * it. A word that is new to you becomes a card and joins the priority list shown underneath.
 *
 * A phrase (more than one word) is different (Kai, 2026-12-08): "number two" or "nature calls" look easy,
 * but the dictionary gives the words' plain meaning, not the phrase's. So a new phrase asks for its
 * meaning in English (filled in from the dictionary when it has the phrase), an example sentence and an
 * optional note in Chinese, then becomes an ordinary card that trains like any word. The English meaning is
 * what questions use; the Chinese note stays in the card book.
 */

const TEXT = {
  en: {
    title: "Word mailbox",
    body: "Post a word or a phrase you want to learn. I'll check whether you've met it; if it's new to you, it goes to the front of the line.",
    phraseTitle: "A new phrase: \"{w}\"",
    phraseBody: "Phrases often mean more than their words. Write what it means, the way you heard it used.",
    meaning: "Meaning, in English (questions use this)",
    meaningPh: "e.g. I need to go to the toilet",
    example: "Example sentence (optional, with the phrase as written)",
    examplePh: "e.g. Hang on, nature calls. Back in a minute.",
    zh: "Chinese note (optional, only in your card book)",
    save: "Make the card",
    cancel: "Cancel",
    phraseAdded: "Your phrase is a card now, first in line.",
    placeholder: "e.g. scheme, nature calls",
    post: "Post",
    learned: "You've learned this one. Here's your card.",
    waiting: "It's already in your card book, but you haven't practised it yet. It's at the front of your priority list now.",
    bank: "It's in the game's word bank, waiting to be discovered. I've dealt it to you and put it first in line.",
    added: "A brand-new word! I looked it up, made a card and put it first in line.",
    notFound: "I couldn't find \"{w}\" in the dictionary. Check the spelling?",
    offline: "I couldn't reach the dictionary. Try again when you're online.",
    invalid: "Type one English word or phrase.",
    list: "Priority list",
    listEmpty: "Nothing waiting. Post a word to add one.",
    train: "Learn these {n} now",
  },
  "zh-Hant": {
    title: "投遞郵箱",
    body: "投進一個想學的字或片語，我幫你查有沒有學過；如果是新的，就排到最前面優先學。",
    phraseTitle: "新片語：「{w}」",
    phraseBody: "片語的意思常常不是字面上的意思。照你聽到的用法，寫下它的意思。",
    meaning: "英文意思（題目會用這個）",
    meaningPh: "例如 I need to go to the toilet",
    example: "例句（可不填，片語要照原樣寫進去）",
    examplePh: "例如 Hang on, nature calls. Back in a minute.",
    zh: "中文筆記（可不填，只顯示在單字卡冊）",
    save: "做成卡片",
    cancel: "取消",
    phraseAdded: "片語已經做成卡片，排在最前面。",
    placeholder: "例如 scheme、nature calls",
    post: "投遞",
    learned: "這個字你學過了，這是你的卡。",
    waiting: "這個字已經在你的單字卡冊裡，但還沒練過。已經排到優先學習清單最前面。",
    bank: "這個字在遊戲的單字庫裡，還沒被探索到。已經發給你，並排到最前面。",
    added: "完全新的字！我查了字典、做成卡片，排到最前面。",
    notFound: "字典裡查不到「{w}」，檢查一下拼字？",
    offline: "連不到字典，連上網路後再試一次。",
    invalid: "請輸入一個英文單字或片語。",
    list: "優先學習清單",
    listEmpty: "目前沒有待學的字，投一個進來吧。",
    train: "現在學這 {n} 個字",
  },
} as const;

type Outcome = { tone: "learned" | "added" | "warn"; text: string; cardId?: string; link?: { href: string; label: string } };

export function Mailbox({ vocabulary, mastery, languageId, today }: { vocabulary: Vocabulary[]; mastery: Map<string, CardMastery>; languageId?: string; today: string }) {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const S = useSchemaText();
  const [word, setWord] = useState("");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const [ids, setIds] = useState<string[]>([]);
  // A new phrase waiting for its meaning.
  const [phrase, setPhrase] = useState<{ text: string; meaning: string; example: string; zh: string } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setIds(loadPriority());
    input.current?.focus();
  }, []);

  const prioritise = (id: string) => {
    const next = withPriority(loadPriority(), id);
    savePriority(next);
    setIds(next);
  };

  const post = async () => {
    const w = word.trim();
    if (!w || busy) return;
    const v = judgeWord(w, vocabulary, mastery);
    if (v.kind === "invalid") return setOut({ tone: "warn", text: T.invalid });
    if (v.kind === "learned") {
      setWord("");
      return setOut({ tone: "learned", text: T.learned, cardId: v.card.id });
    }
    if (v.kind === "waiting") {
      setWord("");
      prioritise(v.card.id);
      return setOut({ tone: "added", text: T.waiting, cardId: v.card.id });
    }
    if (!languageId) return;
    setBusy(true);
    try {
      if (v.kind === "new" && isPhrase(v.word)) {
        // A phrase from the Schema Workshop: filed under its schema, with the workshop's own meaning and example.
        const hit = findSchemaPhrase(v.word);
        if (hit) {
          const [id] = await addSchemaCards(hit.schema, [hit.phrase], today);
          prioritise(id!);
          setWord("");
          return setOut({
            tone: "added",
            text: fmt(S.mailboxFiled, { w: hit.phrase.phrase, schema: hit.schema.word, picture: locale === "en" ? hit.schema.picture : hit.schema.zh.picture }),
            cardId: id,
            link: { href: `/schemas/`, label: fmt(S.openSchema, { schema: hit.schema.word }) },
          });
        }
        // The dictionary's meaning only as a start: it may have the phrase, or nothing.
        const e = await lookupWord(v.word).catch(() => null);
        setOut(null);
        setPhrase({ text: v.word, meaning: e?.definition ?? "", example: e?.example ?? "", zh: "" });
        setWord("");
        return;
      }
      if (v.kind === "bank") {
        const id = await discoverItem(v.item, languageId, today);
        prioritise(id);
        setOut({ tone: "added", text: T.bank, cardId: id });
      } else {
        // The card is made for the dictionary form (schemes → scheme): the CEFR list knows it for common
        // words; otherwise the first shorter form the dictionary knows, else the word as posted.
        const table = await loadCefr();
        const m = table ? cefrLevel(table, v.word) : null;
        let head = m?.base ?? v.word;
        let e = await lookupWord(head);
        if (!m) {
          for (const f of baseForms(v.word).slice(1)) {
            const fe = await lookupWord(f);
            if (fe?.definition) {
              head = f;
              e = fe;
              break;
            }
          }
          if (head === v.word && !e) e = await lookupWord(v.word);
        }
        if (!e?.definition) {
          setOut({ tone: "warn", text: e === null && typeof navigator !== "undefined" && !navigator.onLine ? T.offline : fmt(T.notFound, { w: v.word }) });
          return;
        }
        const id = await saveVocabulary(
          {
            languageId,
            word: head,
            translation: e.definition,
            definitionSource: "auto",
            partOfSpeech: e.partOfSpeech,
            pronunciation: e.phonetic ?? "",
            exampleSentence: e.example,
            category: "everyday",
            source: "Word mailbox",
            dictionary: {
              checkedAt: new Date().toISOString(),
              definition: e.definition,
              ...(e.synonyms ? { synonyms: e.synonyms } : {}),
              ...(e.antonyms ? { antonyms: e.antonyms } : {}),
              ...(e.example ? { example: e.example } : {}),
              senses: e.senses ?? [],
            },
          },
          today,
        );
        prioritise(id);
        setOut({ tone: "added", text: T.added, cardId: id });
      }
      setWord("");
    } finally {
      setBusy(false);
    }
  };

  const savePhrase = async () => {
    if (!phrase || !languageId || !phrase.meaning.trim() || busy) return;
    setBusy(true);
    try {
      const meaning = phrase.meaning.trim().slice(0, 300);
      const id = await saveVocabulary(
        {
          languageId,
          word: phrase.text,
          translation: phrase.zh.trim().slice(0, 300) || meaning,
          partOfSpeech: "phrase",
          exampleSentence: phrase.example.trim().slice(0, 300) || undefined,
          category: "collocation",
          source: "Word mailbox",
          // Written by the learner, so it is the card's definition; no dictionary lookup replaces it.
          dictionary: { checkedAt: new Date().toISOString(), definition: meaning },
        },
        today,
      );
      prioritise(id);
      setPhrase(null);
      setOut({ tone: "added", text: T.phraseAdded, cardId: id });
    } finally {
      setBusy(false);
    }
  };

  const shown = out?.cardId ? vocabulary.find((c) => c.id === out.cardId) : undefined;
  const pending = pendingPriority(ids, vocabulary, mastery);

  return (
    <section className="rune-panel rounded-2xl border border-[var(--gold)]/25 p-4 sm:p-5">
      <h2 className="font-display text-lg">{T.title}</h2>
      <p className="mt-1 text-sm text-text/85">{T.body}</p>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void post();
        }}
      >
        <input
          ref={input}
          value={word}
          onChange={(e) => setWord(e.target.value)}
          lang="en"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="send"
          placeholder={T.placeholder}
          aria-label={T.title}
          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/30 px-3 text-base outline-none focus:border-[var(--gold)]"
        />
        <button type="submit" className={realmPrimary} disabled={!word.trim() || busy}>
          {busy ? <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden /> : T.post}
        </button>
      </form>

      {phrase && (
        <form
          className="mt-3 space-y-2 rounded-xl border border-[var(--gold)]/30 bg-black/20 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void savePhrase();
          }}
        >
          <p className="font-medium">{fmt(T.phraseTitle, { w: phrase.text })}</p>
          <p className="text-xs text-text/75">{T.phraseBody}</p>
          {(() => {
            const g = guessSchema(phrase.text);
            return g ? (
              <p className="text-xs text-[var(--gold)]">
                {fmt(S.mailboxHint, { schema: g.word, picture: locale === "en" ? g.picture : g.zh.picture })}{" "}
                <Link href="/schemas/" className="underline underline-offset-2">
                  {fmt(S.openSchema, { schema: g.word })}
                </Link>
              </p>
            ) : null;
          })()}
          {(
            [
              ["meaning", T.meaning, T.meaningPh, "en"],
              ["example", T.example, T.examplePh, "en"],
              ["zh", T.zh, "", "zh-Hant"],
            ] as const
          ).map(([key, label, ph, lang]) => (
            <label key={key} className="block text-xs text-muted">
              {label}
              <input
                value={phrase[key]}
                onChange={(e) => setPhrase({ ...phrase, [key]: e.target.value })}
                lang={lang}
                placeholder={ph}
                required={key === "meaning"}
                maxLength={300}
                autoCapitalize={key === "zh" ? undefined : "sentences"}
                className="mt-1 block w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-base text-text outline-none focus:border-[var(--gold)]"
              />
            </label>
          ))}
          <div className="flex gap-2 pt-1">
            <button type="submit" className={realmPrimary} disabled={!phrase.meaning.trim() || busy}>
              {T.save}
            </button>
            <button type="button" className="min-h-11 rounded-xl px-3 text-sm text-muted hover:text-text" onClick={() => setPhrase(null)}>
              {T.cancel}
            </button>
          </div>
        </form>
      )}

      {out && (
        <div role="status" className="mt-3 space-y-2">
          <p className={`text-sm ${out.tone === "warn" ? "text-[var(--warning)]" : out.tone === "learned" ? "text-emerald-300" : "text-[var(--gold)]"}`}>{out.text}</p>
          {out.link && (
            <Link href={out.link.href} className="inline-block text-sm text-[var(--gold)] underline underline-offset-2">
              {out.link.label}
            </Link>
          )}
          {shown && (
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <CardTile card={shown} mastery={mastery.get(shown.id)} />
              </div>
              <LangSay text={shown.word} lang="en" className="size-10" />
            </div>
          )}
        </div>
      )}

      <div className="mt-4 border-t border-white/10 pt-3">
        <p className="text-xs text-muted">{T.list}</p>
        {pending.length ? (
          <>
            <ul className="mt-1 flex flex-wrap gap-1.5" lang="en">
              {pending.map((c) => (
                <li key={c.id} className="rounded-lg border border-[var(--gold)]/30 bg-[var(--gold)]/10 px-2 py-0.5 text-sm">
                  {c.word}
                </li>
              ))}
            </ul>
            <Link href={`/train/?ids=${pending.map((c) => encodeURIComponent(c.id)).join(",")}`} className={`${realmPrimary} mt-3 w-full`}>
              {fmt(T.train, { n: pending.length })}
            </Link>
          </>
        ) : (
          <p className="mt-1 text-sm text-text/70">{T.listEmpty}</p>
        )}
      </div>
    </section>
  );
}

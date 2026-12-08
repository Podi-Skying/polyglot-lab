"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fmt, useI18n } from "@/i18n";
import { Loading } from "@/components/ui/Loading";
import { RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";
import { SayButton } from "@/components/game/SayButton";
import { useReadingText } from "@/components/reading/text";
import { articleById, wordCount, type ReadingArticle } from "@/data/reading";
import { discoveryQueue } from "@/lib/cards/discovery";
import { baseForms } from "@/lib/mailbox";
import {
  addPhrase,
  loadReading,
  markKey,
  markOf,
  markText,
  minReadMs,
  saveReading,
  sentencesOf,
  SUGGESTED_NEW,
  toggleWord,
  withAdded,
  withMarks,
  withRead,
  type Mark,
  type ReadingProgress,
} from "@/lib/reading";
import { addMark, lookUpNew, sortMark, type MarkFind } from "@/lib/readingCards";
import type { DictionaryEntry } from "@/lib/dictionary";

/**
 * Reading one article (docs/LEARNING_PRINCIPLES.md §4): underline while reading, nothing else (SSS: no
 * dictionary, skip what you don't know); then sort the underlines: think about each one in its sentence
 * before the English meaning opens, tick the ones to learn, add them as cards first in the learning list.
 */
export default function ReadPage() {
  return (
    <Suspense>
      <Read />
    </Suspense>
  );
}

function Read() {
  const { t } = useI18n();
  const R = useReadingText();
  const article = articleById(useSearchParams().get("id"));
  const [progress, setProgress] = useState<ReadingProgress | null>(null);
  useEffect(() => setProgress(loadReading()), []);

  if (!article)
    return (
      <RealmFrame backdrop={false}>
        <Link href="/reading/" className={realmSecondary}>
          {R.back}
        </Link>
      </RealmFrame>
    );
  if (!progress) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  return <Article key={article.id} article={article} progress={progress} setProgress={setProgress} />;
}

const save = (setProgress: (p: ReadingProgress) => void) => (p: ReadingProgress) => {
  saveReading(p);
  setProgress(p);
};

function Article({ article, progress, setProgress }: { article: ReadingArticle; progress: ReadingProgress; setProgress: (p: ReadingProgress) => void }) {
  const R = useReadingText();
  const { data } = useGameData();
  const paragraphs = useMemo(() => article.paragraphs.map(sentencesOf), [article]);
  const [marks, setMarksState] = useState<Mark[]>(progress.marks[article.id] ?? []);
  const [phraseMode, setPhraseMode] = useState(false);
  const [anchor, setAnchor] = useState<{ p: number; s: number; from: number } | null>(null);
  const [showCore, setShowCore] = useState(false);
  const [stage, setStage] = useState<"reading" | "sorting">("reading");
  const [counted, setCounted] = useState<boolean | null>(null);
  const started = useRef(Date.now());
  const endSeen = useRef(false);
  const endRef = useRef<HTMLDivElement>(null);
  const store = save(setProgress);

  // The end of the article must come into view for the reading to count.
  useEffect(() => {
    const el = endRef.current;
    if (!el || stage !== "reading") return;
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (endSeen.current = true));
    io.observe(el);
    return () => io.disconnect();
  }, [stage]);

  const setMarks = (next: Mark[]) => {
    setMarksState(next);
    store(withMarks(loadReading(), article.id, next));
  };

  // IELTS pool words not yet held, to show faintly on request (off by default: the learner chooses first).
  const core = useMemo(() => {
    if (!data || !showCore) return new Set<string>();
    return new Set(discoveryQueue(data.vocabulary).filter((i) => !i.word.word.includes(" ")).map((i) => i.word.word.toLowerCase()));
  }, [data, showCore]);
  const isCore = (w: string) => core.size > 0 && baseForms(w).some((f) => core.has(f));

  const tap = (p: number, s: number, ti: number) => {
    if (!phraseMode) return setMarks(toggleWord(marks, p, s, ti));
    if (!anchor || anchor.p !== p || anchor.s !== s) return setAnchor({ p, s, from: ti });
    setMarks(addPhrase(marks, anchor, ti));
    setAnchor(null);
    setPhraseMode(false);
  };

  const finish = () => {
    const ok = endSeen.current && Date.now() - started.current >= minReadMs(article);
    setCounted(ok);
    if (ok) store(withRead(loadReading(), article));
    setStage("sorting");
    window.scrollTo({ top: 0 });
  };

  if (stage === "sorting")
    return (
      <Sorting
        article={article}
        paragraphs={paragraphs}
        marks={marks}
        counted={counted}
        onBack={() => {
          setStage("reading");
          started.current = Date.now();
          endSeen.current = false;
        }}
        onAdded={(ids) => {
          setMarksState([]);
          store(withAdded(loadReading(), article.id, ids));
        }}
      />
    );

  const words = wordCount(article);
  return (
    <RealmFrame backdrop={false}>
      <Link href="/reading/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {R.back}
      </Link>
      <article className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/40 p-5 sm:p-8" lang="en">
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span className="rounded-md border border-white/15 px-1.5 py-0.5 font-semibold text-text/85">{article.level}</span>
          <span>{article.topic}</span>
          <span>· {fmt(R.words, { n: words })}</span>
        </p>
        <h1 className="mt-2 font-display text-2xl sm:text-3xl">{article.title}</h1>
        <p className="mt-3 text-sm text-muted" lang={undefined}>
          {R.how}
        </p>

        <div className="sticky top-2 z-10 mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[var(--bg)]/90 p-2 backdrop-blur" lang={undefined}>
          <button
            type="button"
            aria-pressed={phraseMode}
            onClick={() => {
              setPhraseMode(!phraseMode);
              setAnchor(null);
            }}
            className={`min-h-10 rounded-xl border px-3 text-sm ${phraseMode ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]" : "border-white/15 text-text/85 hover:border-[var(--primary)]/60"}`}
          >
            {phraseMode ? (anchor ? R.phraseAnchor : R.phraseHow) : R.phraseMode}
          </button>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm text-text/85">
            <input type="checkbox" checked={showCore} onChange={(e) => setShowCore(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            {R.core}
          </label>
          <span className="ml-auto px-2 text-sm tabular-nums text-[var(--primary)]">{fmt(R.marking, { n: marks.length })}</span>
        </div>

        <div className="mt-5 space-y-4 text-[1.0625rem] leading-8 text-text/95">
          {paragraphs.map((sentences, p) => (
            <p key={p}>
              {sentences.map((sentence, s) => (
                <span key={s}>
                  {sentence.tokens.map((tok, ti) => {
                    if (!tok.word) return <span key={ti}>{tok.text}</span>;
                    const m = markOf(marks, p, s, ti);
                    const isAnchor = anchor?.p === p && anchor.s === s && anchor.from === ti;
                    const coreWord = !m && isCore(tok.text);
                    return (
                      <button
                        key={ti}
                        type="button"
                        onClick={() => tap(p, s, ti)}
                        aria-pressed={!!m}
                        className={`rounded-sm px-[1px] text-left transition-colors ${
                          m
                            ? "bg-[var(--primary)]/15 underline decoration-[var(--primary)] decoration-2 underline-offset-4"
                            : isAnchor
                              ? "bg-[var(--primary)]/25"
                              : coreWord
                                ? "underline decoration-sky-300/60 decoration-dotted underline-offset-4"
                                : "hover:bg-white/10"
                        }`}
                      >
                        {tok.text}
                      </button>
                    );
                  })}{" "}
                </span>
              ))}
            </p>
          ))}
        </div>
        <div ref={endRef} className="h-px" aria-hidden />
      </article>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={realmPrimary} onClick={finish}>
          {marks.length ? R.finish : R.finishNone}
        </button>
        <Link href="/reading/" className={realmGhost}>
          {R.swap}
        </Link>
      </div>
    </RealmFrame>
  );
}

interface Item {
  key: string;
  text: string;
  sentence: string;
  /** The sentence split around the underline, to show it marked. */
  parts: [string, string, string];
  find: MarkFind | null;
  revealed: boolean;
  looking: boolean;
  head?: string;
  entry?: DictionaryEntry | null;
  meaning: string;
  mnemonic: string;
  take: boolean;
}

function Sorting({
  article,
  paragraphs,
  marks,
  counted,
  onBack,
  onAdded,
}: {
  article: ReadingArticle;
  paragraphs: ReturnType<typeof sentencesOf>[];
  marks: Mark[];
  counted: boolean | null;
  onBack: () => void;
  onAdded: (ids: string[]) => void;
}) {
  const R = useReadingText();
  const { data, english, today } = useGameData();
  const [items, setItems] = useState<Item[]>(() => {
    const seen = new Set<string>();
    return [...marks]
      .sort((a, b) => a.p - b.p || a.s - b.s || a.from - b.from)
      .flatMap((m) => {
        const sentence = paragraphs[m.p]?.[m.s];
        if (!sentence) return [];
        const text = markText(sentence, m);
        if (!text || seen.has(text)) return [];
        seen.add(text);
        const before = sentence.tokens.slice(0, m.from).map((x) => x.text).join("");
        const inside = sentence.tokens.slice(m.from, m.to + 1).map((x) => x.text).join("");
        const after = sentence.tokens.slice(m.to + 1).map((x) => x.text).join("");
        return [{ key: markKey(m), text, sentence: sentence.text, parts: [before, inside, after] as [string, string, string], find: null, revealed: false, looking: false, meaning: "", mnemonic: "", take: true }];
      });
  });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ ids: string[]; skipped: string[] } | null>(null);

  // Sort each underline once the cards are known.
  useEffect(() => {
    if (!data) return;
    setItems((xs) =>
      xs.map((x) => {
        if (x.find) return x;
        const find = sortMark(x.text, data.vocabulary, data.mastery);
        return { ...x, find, take: find.kind !== "learned" };
      }),
    );
  }, [data]);

  const patch = (key: string, p: Partial<Item>) => setItems((xs) => xs.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const lookUp = async (x: Item): Promise<Partial<Item>> => {
    if (x.find?.kind !== "new") return {};
    const { head, entry } = await lookUpNew(x.find.text, x.find.phrase);
    return { head, entry, meaning: x.meaning || (x.find.phrase ? (entry?.definition ?? "") : "") };
  };

  const reveal = async (x: Item) => {
    if (x.find?.kind !== "new") return patch(x.key, { revealed: true });
    patch(x.key, { revealed: true, looking: true });
    patch(x.key, { ...(await lookUp(x)), looking: false });
  };

  const chosen = items.filter((x) => x.take && x.find && x.find.kind !== "learned");

  const add = async () => {
    if (!english || busy) return;
    setBusy(true);
    const ids: string[] = [];
    const skipped: string[] = [];
    try {
      for (const x0 of chosen) {
        const x = x0.find?.kind === "new" && x0.entry === undefined ? { ...x0, ...(await lookUp(x0)) } : x0;
        const id = await addMark(x.find!, {
          languageId: english.id,
          today,
          sentence: x.sentence,
          source: `Reading Room · ${article.title}`,
          meaning: x.meaning,
          head: x.head,
          entry: x.entry?.definition ? { ...x.entry, definition: x.entry.definition } : null,
          mnemonic: x.mnemonic.trim() || undefined,
        });
        if (id) ids.push(id);
        else skipped.push(x.text);
      }
      onAdded(ids);
      setDone({ ids, skipped });
      window.scrollTo({ top: 0 });
    } finally {
      setBusy(false);
    }
  };

  const kindLabel = (f: MarkFind | null) =>
    !f ? "" : f.kind === "learned" ? R.kindLearned : f.kind === "waiting" ? R.kindWaiting : f.kind === "bank" ? R.kindBank : f.kind === "schema" ? fmt(R.kindSchema, { schema: f.schema.word }) : f.kind === "new" && f.phrase ? R.kindNewPhrase : R.kindNew;
  const definitionOf = (x: Item) => (x.find && x.find.kind !== "new" ? x.find.definition : x.find?.phrase ? undefined : x.entry?.definition);

  if (done)
    return (
      <RealmFrame backdrop={false}>
        <section className="rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
          {counted !== null && <p className={`mb-3 text-sm ${counted ? "text-[var(--primary)]" : "text-muted"}`}>{counted ? fmt(R.counted, { n: wordCount(article) }) : R.notCounted}</p>}
          <h1 className="font-display text-2xl">{R.addedTitle}</h1>
          <p className="mt-2 text-sm text-text/85">{fmt(R.addedBody, { n: done.ids.length })}</p>
          {done.skipped.length > 0 && <p className="mt-2 text-sm text-[var(--warning)]">{fmt(R.skipped, { w: done.skipped.join(", ") })}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {done.ids.length > 0 && (
              <Link href={`/train/?ids=${done.ids.join(",")}`} className={realmPrimary}>
                {fmt(R.trainNow, { n: done.ids.length })}
              </Link>
            )}
            <Link href={`/reading/listen/?id=${article.id}`} className={realmSecondary}>
              {R.toListen}
            </Link>
            <Link href="/reading/" className={realmGhost}>
              {R.back}
            </Link>
          </div>
        </section>
      </RealmFrame>
    );

  return (
    <RealmFrame backdrop={false}>
      <button type="button" onClick={onBack} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {R.backToArticle}
      </button>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        {counted !== null && <p className={`mb-3 text-sm ${counted ? "text-[var(--primary)]" : "text-muted"}`}>{counted ? fmt(R.counted, { n: wordCount(article) }) : R.notCounted}</p>}
        <h1 className="font-display text-2xl">{R.sortTitle}</h1>
        <p className="mt-2 text-sm text-text/85">{items.length ? R.sortHow : "—"}</p>
        {chosen.length > SUGGESTED_NEW && <p className="mt-2 text-sm text-[var(--warning)]">{fmt(R.tooMany, { n: SUGGESTED_NEW })}</p>}
      </section>

      <ul className="mt-4 space-y-3">
        {items.map((x) => {
          const learned = x.find?.kind === "learned";
          const def = definitionOf(x);
          const isNew = x.find?.kind === "new";
          const isNewPhrase = x.find?.kind === "new" && x.find.phrase;
          return (
            <li key={x.key} className={`rounded-2xl border bg-black/25 p-4 ${x.take && !learned ? "border-[var(--primary)]/40" : "border-white/10"}`}>
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  aria-label={x.text}
                  checked={x.take && !learned}
                  disabled={learned || !x.find}
                  onChange={(e) => patch(x.key, { take: e.target.checked })}
                  className="mt-1.5 size-5 shrink-0 accent-[var(--primary)]"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-xl font-semibold" lang="en">
                      {x.text}
                    </span>
                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-muted">{kindLabel(x.find)}</span>
                  </p>
                  <p className="mt-1 flex items-start gap-2 text-sm text-text/85" lang="en">
                    <span>
                      {x.parts[0]}
                      <strong className="font-semibold text-[var(--primary)]">{x.parts[1]}</strong>
                      {x.parts[2]}
                    </span>
                    <SayButton text={x.sentence} />
                  </p>
                  {!x.revealed ? (
                    <button type="button" className={`${realmGhost} -ml-4 mt-1`} onClick={() => void reveal(x)}>
                      {R.reveal}
                    </button>
                  ) : x.looking ? (
                    <p className="mt-2 text-sm text-muted">{R.looking}</p>
                  ) : (
                    <div className="mt-2 space-y-2">
                      {def ? (
                        <p className="rounded-xl border-l-2 border-[var(--primary)] bg-white/5 px-3 py-2 text-sm" lang="en">
                          {x.head && x.head !== x.text && <b className="mr-1">{x.head}:</b>}
                          {def}
                        </p>
                      ) : isNew && !isNewPhrase ? (
                        <p className="text-sm text-[var(--warning)]">{typeof navigator !== "undefined" && !navigator.onLine ? R.offline : R.notFound}</p>
                      ) : null}
                      {isNew && (isNewPhrase || !def) && (
                        <label className="block text-xs text-muted">
                          {R.writeMeaning}
                          <input value={x.meaning} onChange={(e) => patch(x.key, { meaning: e.target.value })} lang="en" className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-black/30 px-3 text-sm text-text" />
                        </label>
                      )}
                    </div>
                  )}
                  {x.take && !learned && (isNew || x.find?.kind === "bank") && (
                    <details className="mt-2 text-xs text-muted">
                      <summary className="cursor-pointer">{R.mnemonic}</summary>
                      <input value={x.mnemonic} onChange={(e) => patch(x.key, { mnemonic: e.target.value })} placeholder={R.mnemonicPh} className="mt-1 h-10 w-full rounded-lg border border-white/15 bg-black/30 px-3 text-sm text-text" />
                    </details>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap gap-2">
        {chosen.length > 0 && (
          <button type="button" className={realmPrimary} disabled={busy} onClick={() => void add()}>
            {busy ? R.adding : fmt(R.add, { n: chosen.length })}
          </button>
        )}
        <Link href="/reading/" className={realmSecondary}>
          {R.back}
        </Link>
      </div>
    </RealmFrame>
  );
}

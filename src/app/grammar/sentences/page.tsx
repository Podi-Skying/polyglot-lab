"use client";

import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, RotateCcw, Volume2, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { useJaVoice } from "@/components/grammar/useJaVoice";
import { SayButton } from "@/components/game/SayButton";
import { fx } from "@/lib/fx";
import { getDB } from "@/lib/db";
import { recordSentenceStep, syncJapaneseBookSentences } from "@/lib/db/bookSentences";
import { JA_BOOK_COURSE, chunksOf, rubyParts, sentenceOptions, shuffledChunks, stagesOf, type JaChunk, type JaToken } from "@/lib/japanese/bookSentences";
import { jaTokenizer } from "@/lib/japanese/tokenizer";
import { jaGloss } from "@/lib/japanese/wordGloss";
import type { LearningUnit } from "@/types";
import { useSentenceText as useText } from "@/components/grammar/sentencesText";

/** Inside a question: English only. */
const QUIZ = {
  choose: "Which Japanese sentence means this?",
  order: "Put the chunks in order.",
  check: "Check",
  reset: "Start again",
  correct: "Correct",
  wrong: "Not quite. The sentence is:",
  listen: "Listen",
} as const;

/** Tokens for each sentence, once the tokenizer is ready. */
function useTokens(sentences: string[]) {
  const [state, setState] = useState<{ tokens: Map<string, JaToken[]>; status: "loading" | "ready" | "failed" }>({ tokens: new Map(), status: "loading" });
  const key = sentences.join("\u0000");
  useEffect(() => {
    let live = true;
    jaTokenizer().then(
      (tokenize) => live && setState({ tokens: new Map(key.split("\u0000").filter(Boolean).map((s) => [s, tokenize(s)])), status: "ready" }),
      () => live && setState({ tokens: new Map(), status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, [key]);
  return state;
}

function Ruby({ tokens, text }: { tokens?: JaToken[]; text: string }) {
  if (!tokens) return <>{text}</>;
  return (
    <>
      {tokens.flatMap((t, i) =>
        rubyParts(t).map((p, j) =>
          p.ruby ? (
            <ruby key={`${i}-${j}`}>
              {p.text}
              <rt>{p.ruby}</rt>
            </ruby>
          ) : (
            <span key={`${i}-${j}`}>{p.text}</span>
          ),
        ),
      )}
    </>
  );
}

function JaSay({ text, label }: { text: string; label: string }) {
  const { speak } = useJaVoice();
  return (
    <button type="button" onClick={() => void speak(text)} aria-label={`${label}: ${text}`} title={label} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-[var(--mist)] hover:bg-white/5">
      <Volume2 className="size-5" aria-hidden />
    </button>
  );
}

export default function SentencesPage() {
  return (
    <Suspense>
      <Sentences />
    </Suspense>
  );
}

function Sentences() {
  const { t } = useI18n();
  const T = useText();
  const params = useSearchParams();
  const id = params.get("id");
  const [synced, setSynced] = useState(false);
  useEffect(() => {
    void syncJapaneseBookSentences().finally(() => setSynced(true));
  }, []);
  const data = useLiveQuery(async () => {
    const db = getDB();
    const material = (await db.materials.toArray()).find((m) => m.courseKey === JA_BOOK_COURSE);
    if (!material) return { units: [] as LearningUnit[], activities: [] };
    const units = (await db.learningUnits.where("materialId").equals(material.id).toArray()).filter((u) => u.content);
    const activities = await db.learningActivities.where("materialId").equals(material.id).toArray();
    return { units, activities };
  }, [synced]);

  if (!data || !synced) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  const unit = id ? data.units.find((u) => u.id === id) : undefined;
  if (unit) return <SentenceView key={unit.id} unit={unit} units={data.units} activities={data.activities.filter((a) => a.learningUnitId === unit.id)} />;

  const sorted = [...data.units].sort((a, b) => a.content!.length - b.content!.length || a.unitNumber - b.unitNumber);
  const stages = new Map(data.units.map((u) => [u.id, stagesOf(data.activities.filter((a) => a.learningUnitId === u.id))]));
  const understood = [...stages.values()].filter((s) => s.understood).length;
  const recognised = [...stages.values()].filter((s) => s.chose && s.ordered).length;
  return (
    <RealmFrame backdrop={false}>
      <Link href="/grammar/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.workshop}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">{T.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
        {sorted.length > 0 && <p className="mt-3 text-sm text-muted">{fmt(T.progress, { u: understood, n: sorted.length, r: recognised })}</p>}
      </section>
      {sorted.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-white/10 bg-black/25 p-5 text-sm text-muted">{T.empty}</p>
      ) : (
        <ol className="mt-5 grid gap-2 sm:grid-cols-2">
          {sorted.map((u) => {
            const s = stages.get(u.id)!;
            return (
              <li key={u.id}>
                <Link href={`/grammar/sentences/?id=${u.id}`} className="flex h-full items-start gap-3 rounded-xl border border-white/10 bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-3 hover:border-[var(--primary)]/50">
                  <span className="w-10 shrink-0 text-xs font-semibold tabular-nums text-muted">{u.title}</span>
                  <span className="min-w-0 flex-1">
                    <span lang="ja" className="block truncate text-sm">{u.content}</span>
                    <span lang="en" className="block truncate text-xs text-muted">{u.prompt}</span>
                  </span>
                  <span className="flex shrink-0 gap-1 text-xs">
                    <span className={s.understood ? "text-[var(--success)]" : "text-muted/60"}>①</span>
                    <span className={s.chose && s.ordered ? "text-[var(--success)]" : "text-muted/60"}>②</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </RealmFrame>
  );
}

function SentenceView({ unit, units, activities }: { unit: LearningUnit; units: LearningUnit[]; activities: { activityType: string; notes?: string; autoScore?: number }[] }) {
  const T = useText();
  const { today } = useAppData();
  const stages = stagesOf(activities);
  const [tab, setTab] = useState<1 | 2>(stages.understood ? 2 : 1);
  const options = useMemo(() => sentenceOptions(unit, units), [unit, units]);
  const { tokens, status } = useTokens([unit.content!, ...options]);
  const own = tokens.get(unit.content!);
  const chunks = useMemo(() => (own ? chunksOf(own) : null), [own]);

  return (
    <RealmFrame backdrop={false}>
      <Link href="/grammar/sentences/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <div role="tablist" className="mt-2 flex gap-2">
        {([1, 2] as const).map((n) => (
          <button
            key={n}
            type="button"
            role="tab"
            aria-selected={tab === n}
            onClick={() => setTab(n)}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm ${tab === n ? "border-[var(--gold)]/70 bg-[#2a2416]/60 text-text" : "border-white/10 text-muted hover:text-text"}`}
          >
            {n === 1 ? T.stage1 : T.stage2}
            {(n === 1 ? stages.understood : stages.chose && stages.ordered) && <Check className="size-4 text-[var(--success)]" aria-hidden />}
          </button>
        ))}
      </div>
      {status === "loading" && <p className="mt-3 text-xs text-muted" role="status">{T.loadingReadings}</p>}
      {status === "failed" && <p className="mt-3 text-xs text-[var(--warning)]" role="status">{T.noReadings}</p>}
      <section className="mt-4 rounded-3xl border border-white/10 bg-black/30 p-5 sm:p-7">
        {tab === 1 ? (
          <Understand unit={unit} tokens={own} chunks={chunks} done={stages.understood} onDone={() => setTab(2)} today={today} />
        ) : (
          <Recognise unit={unit} options={options} tokens={tokens} chunks={chunks} stages={stages} today={today} />
        )}
      </section>
    </RealmFrame>
  );
}

function Understand({ unit, tokens, chunks, done, onDone, today }: { unit: LearningUnit; tokens?: JaToken[]; chunks: JaChunk[] | null; done: boolean; onDone: () => void; today: string }) {
  const T = useText();
  const { speak } = useJaVoice();
  const [open, setOpen] = useState<number | null>(null);
  const [gloss, setGloss] = useState<{ i: number; text?: string | null } | null>(null);
  const pick = (i: number, c: JaChunk) => {
    setOpen(i);
    void speak(c.text);
    if (!c.head) return setGloss({ i, text: null });
    setGloss({ i });
    void jaGloss(c.head).then((g) => setGloss((cur) => (cur?.i === i ? { i, text: g } : cur)));
  };
  const chunk = open !== null && chunks ? chunks[open] : null;
  return (
    <div>
      <p className="flex items-start gap-2 text-lg leading-relaxed" lang="en">
        <span className="min-w-0 flex-1">{unit.prompt}</span>
        <SayButton text={unit.prompt ?? ""} label="Listen" />
      </p>
      <div className="mt-4 flex items-start gap-2">
        <p lang="ja" className="jp-ruby min-w-0 flex-1 text-2xl leading-[2.4] sm:text-3xl">
          <Ruby tokens={tokens} text={unit.content!} />
        </p>
        <JaSay text={unit.content!} label={T.readAll} />
      </div>
      {chunks && (
        <>
          <p className="mt-4 text-xs text-muted">{T.tapChunk}</p>
          <ul className="mt-2 flex flex-wrap gap-2" lang="ja">
            {chunks.map((c, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => pick(i, c)}
                  aria-pressed={open === i}
                  className={`jp-ruby min-h-11 rounded-xl border px-3 py-1 text-lg leading-[2.2] ${open === i ? "border-[var(--gold)] bg-[#2a2416]/60" : "border-white/15 hover:border-white/30"}`}
                >
                  <Ruby tokens={c.tokens} text={c.text} />
                </button>
              </li>
            ))}
          </ul>
          {chunk && (
            <div className="mt-3 rounded-xl bg-white/5 px-4 py-3 text-sm" role="status">
              <p lang="ja" className="font-medium">
                {chunk.head ?? chunk.text}
                {chunk.tokens[0]?.reading && <span className="ml-2 text-muted">{chunk.tokens.map((t) => t.reading || t.surface).join("")}</span>}
              </p>
              <p lang="en" className="mt-1 text-text/85">{gloss?.i === open && gloss.text !== undefined ? (gloss.text ?? T.noGloss) : T.lookup}</p>
            </div>
          )}
        </>
      )}
      <button
        type="button"
        disabled={done}
        onClick={async () => {
          await recordSentenceStep(unit, "understand", true, today);
          fx.success();
          onDone();
        }}
        className={`${done ? realmSecondary : realmPrimary} mt-6 w-full sm:w-auto`}
      >
        {done ? `✓ ${T.understoodDone}` : T.understood}
      </button>
    </div>
  );
}

function Recognise({ unit, options, tokens, chunks, stages, today }: { unit: LearningUnit; options: string[]; tokens: Map<string, JaToken[]>; chunks: JaChunk[] | null; stages: { chose: boolean; ordered: boolean }; today: string }) {
  const { speak } = useJaVoice();
  const [picked, setPicked] = useState<string | null>(null);
  const pieces = useMemo(() => chunks?.map((c) => c.text) ?? [], [chunks]);
  const pool = useMemo(() => shuffledChunks(pieces, unit.id), [pieces, unit.id]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const chunkTokens = (text: string) => chunks?.find((c) => c.text === text)?.tokens;

  const choose = async (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === unit.content;
    if (ok) fx.success();
    else fx.error();
    await recordSentenceStep(unit, "choose", ok, today, o);
  };
  const check = async () => {
    const answer = placed.map((i) => pool[i]).join("");
    const ok = answer === pieces.join("");
    setVerdict(ok);
    if (ok) fx.success();
    else fx.error();
    void speak(unit.content!);
    await recordSentenceStep(unit, "order", ok, today, answer);
  };

  return (
    <div lang="en">
      {/* Question 1: pick the sentence. */}
      <h2 className="text-sm text-muted">
        {QUIZ.choose} {stages.chose && <Check className="inline size-4 text-[var(--success)]" aria-hidden />}
      </h2>
      <p className="mt-2 flex items-start gap-2 text-lg">
        <span className="min-w-0 flex-1">{unit.prompt}</span>
        <SayButton text={unit.prompt ?? ""} label="Listen" />
      </p>
      <ul className="mt-3 space-y-2">
        {options.map((o) => {
          const right = o === unit.content;
          const tone = picked ? (right ? "border-[var(--success)] bg-[var(--success)]/10" : picked === o ? "border-[var(--error)] bg-[var(--error)]/10" : "border-white/10 opacity-60") : "border-white/15 hover:border-[var(--primary)]/60";
          return (
            <li key={o} className={`flex items-center gap-1 rounded-xl border ${tone}`}>
              <button type="button" disabled={!!picked} onClick={() => void choose(o)} aria-label={o} lang="ja" className="jp-ruby min-h-11 min-w-0 flex-1 px-3 py-2 text-left text-lg leading-[2.2]">
                <Ruby tokens={tokens.get(o)} text={o} />
              </button>
              <JaSay text={o} label={QUIZ.listen} />
            </li>
          );
        })}
      </ul>
      {picked && (
        <p role="status" className={`mt-2 text-sm font-medium ${picked === unit.content ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
          {picked === unit.content ? QUIZ.correct : QUIZ.wrong} {picked !== unit.content && <span lang="ja">{unit.content}</span>}
        </p>
      )}

      {/* Question 2: put the chunks in order. */}
      {chunks && pieces.length > 1 && (
        <div className="mt-8 border-t border-white/10 pt-6">
          <h2 className="text-sm text-muted">
            {QUIZ.order} {stages.ordered && <Check className="inline size-4 text-[var(--success)]" aria-hidden />}
          </h2>
          <p className="mt-2 flex items-start gap-2 text-lg">
            <span className="min-w-0 flex-1">{unit.prompt}</span>
            <SayButton text={unit.prompt ?? ""} label="Listen" />
          </p>
          <div lang="ja" aria-live="polite" className={`mt-3 flex min-h-16 flex-wrap items-center gap-2 rounded-xl border border-dashed px-2 py-2 ${verdict === null ? "border-white/20" : verdict ? "border-[var(--success)]" : "border-[var(--error)]"}`}>
            {placed.map((i, k) => (
              <button key={k} type="button" disabled={verdict !== null} onClick={() => setPlaced((p) => p.filter((_, j) => j !== k))} aria-label={pool[i]} className="jp-ruby min-h-11 rounded-lg bg-[#2a2416]/70 px-3 py-1 text-lg leading-[2.2]">
                <Ruby tokens={chunkTokens(pool[i])} text={pool[i]} />
              </button>
            ))}
          </div>
          <ul lang="ja" className="mt-3 flex flex-wrap gap-2">
            {pool.map((c, i) =>
              placed.includes(i) ? null : (
                <li key={i}>
                  <button
                    type="button"
                    disabled={verdict !== null}
                    onClick={() => {
                      void speak(c);
                      setPlaced((p) => [...p, i]);
                    }}
                    aria-label={c}
                    className="jp-ruby min-h-11 rounded-lg border border-white/15 px-3 py-1 text-lg leading-[2.2] hover:border-white/30"
                  >
                    <Ruby tokens={chunkTokens(c)} text={c} />
                  </button>
                </li>
              ),
            )}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {verdict === null ? (
              <button type="button" disabled={placed.length !== pool.length} onClick={() => void check()} className={`${realmPrimary} disabled:opacity-50`}>
                {QUIZ.check}
              </button>
            ) : (
              <>
                <p role="status" className={`inline-flex items-center gap-1 text-sm font-medium ${verdict ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
                  {verdict ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                  {verdict ? QUIZ.correct : QUIZ.wrong} {!verdict && <span lang="ja">{unit.content}</span>}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPlaced([]);
                    setVerdict(null);
                  }}
                  className={`${realmSecondary} gap-1`}
                >
                  <RotateCcw className="size-4" aria-hidden />
                  {QUIZ.reset}
                </button>
              </>
            )}
            <JaSay text={unit.content!} label={QUIZ.listen} />
          </div>
        </div>
      )}
    </div>
  );
}

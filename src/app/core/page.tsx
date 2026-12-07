"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { useAppData } from "@/components/layout/AppProvider";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { LangSay } from "@/components/game/SayButton";
import { CatVerdict } from "@/components/learning/CatVerdict";
import { CoreImage } from "@/components/learning/CoreImage";
import { SpeakDrill } from "@/components/learning/SpeakDrill";
import { ReportButton } from "@/components/learning/ReportButton";
import { CORE30, coreById, wordPattern, type CoreWord } from "@/data/core30";
import { EMPTY, MAX_LEVEL, ROUND, buildQuestion, checkTyped, loadCore, mastered, recordAnswer, saveCore, todaysQueue, todaysWords, typeFor, type CoreProgress, type Question } from "@/lib/core30";

/**
 * The Core 30: ten space words and twenty all-purpose verbs, each taught as one moving picture and
 * stretched from concrete to abstract. Every day each word you've met comes up once; new words join
 * ten a day. The page around the practice follows the app's language; the questions stay in English.
 */

const TEXT = {
  en: {
    back: "World map", title: "The Core 30", sub: "10 space words · 20 all-purpose verbs",
    lore: "Native speakers don't translate these words. Each one is a picture of space or movement: in is a box, to is an arrow that arrives, put moves a thing to a new place. Learn the picture, then stretch it from the concrete to the abstract.",
    today: "Today: {done} / {total} words", allDone: "All done for today. Come back tomorrow: every word comes back daily.",
    start: "Start today's practice", resume: "Keep going", mastered: "Mastered {n} / 30",
    space: "Space words", verbs: "All-purpose verbs", newWord: "New word", gotIt: "Got it, quiz me",
    picture: "The picture", ladder: "From concrete to abstract", chunks: "Say it in chunks", traps: "Traps", contrast: "Don't mix up",
    roundDone: "Round done: {right} / {n} right", nextRound: "Next round", finish: "Back to the 30", next: "Next", check: "Check", levels: "Picture · Gap · Logic · Trap · Type",
    levelNames: ["New", "Seen the picture", "Fills gaps", "Gets the logic", "Dodges traps", "Mastered"],
    close: "Close", type: "Type the word",
  },
  "zh-Hant": {
    back: "世界地圖", title: "英文核心 30 字", sub: "10 個空間詞 · 20 個萬用動詞",
    lore: "母語者不會把這些字翻成中文，而是直接看到一個「畫面」：in 是盒子、to 是抵達終點的箭頭、put 是把東西移到新位置。先學會畫面，再從具體延伸到抽象。",
    today: "今天：{done} / {total} 字", allDone: "今天全部完成！明天再來，每個字每天都會再出現。",
    start: "開始今天的練習", resume: "繼續練習", mastered: "運用自如 {n} / 30",
    space: "空間詞（介系詞）", verbs: "萬用動詞", newWord: "新的字", gotIt: "看懂了，考我",
    picture: "核心畫面", ladder: "從具體到抽象", chunks: "整塊一起說", traps: "陷阱", contrast: "別搞混",
    roundDone: "這一輪完成：答對 {right} / {n}", nextRound: "下一輪", finish: "回到 30 字", next: "下一題", check: "確認", levels: "畫面 · 填空 · 邏輯 · 陷阱 · 拼寫",
    levelNames: ["新字", "認得畫面", "會填空", "懂邏輯", "避開陷阱", "運用自如"],
    close: "關閉", type: "輸入單字",
  },
} as const;
type Txt = (typeof TEXT)[keyof typeof TEXT];
const f = (s: string, v: Record<string, number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export default function CorePage() {
  const { locale } = useI18n();
  const { today } = useAppData();
  const zh = locale !== "en";
  const T = TEXT[zh ? "zh-Hant" : "en"];
  const [p, setP] = useState<CoreProgress>(EMPTY);
  const [view, setView] = useState<"lobby" | "session">("lobby");
  const [open, setOpen] = useState<string | null>(null);
  useEffect(() => setP(loadCore()), []);

  const update = (next: CoreProgress) => {
    setP(next);
    saveCore(next);
  };

  const total = todaysWords(p, today).ids.length;
  const left = todaysQueue(p, today).length;
  const done = (p.days[today] ?? []).length;

  if (view === "session")
    return (
      <RealmFrame backdrop={false}>
        <Session key={today} p={p} today={today} T={T} zh={zh} onAnswer={update} onExit={() => setView("lobby")} />
      </RealmFrame>
    );

  const card = open ? coreById(open) : null;
  return (
    <RealmFrame backdrop={false}>
      <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">
          {T.title} <span className="block text-sm font-normal text-muted">{T.sub}</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
        <p className="mt-3 text-sm text-muted">
          {f(T.today, { done, total })} · {f(T.mastered, { n: mastered(p) })}
        </p>
        {left > 0 ? (
          <button type="button" className={`${realmPrimary} mt-4`} onClick={() => setView("session")}>
            {done > 0 ? T.resume : T.start} ({left})
          </button>
        ) : (
          <p className="mt-4 text-sm text-emerald-300">{T.allDone}</p>
        )}
      </section>

      {card && (
        <section className="mt-5 rounded-3xl border border-[var(--gold)]/35 bg-black/30 p-5" id="core-card">
          <div className="flex justify-end">
            <button type="button" onClick={() => setOpen(null)} className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
              <X className="size-4" aria-hidden /> {T.close}
            </button>
          </div>
          <WordCard w={card} T={T} zh={zh} />
        </section>
      )}

      {(["space", "verb"] as const).map((kind) => (
        <section key={kind} className="mt-5">
          <h2 className="font-display text-lg">{kind === "space" ? T.space : T.verbs}</h2>
          <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {CORE30.filter((w) => w.kind === kind).map((w) => {
              const lvl = p.words[w.id]?.level ?? 0;
              const met = p.met.includes(w.id);
              return (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(w.id);
                      requestAnimationFrame(() => document.getElementById("core-card")?.scrollIntoView({ block: "nearest" }));
                    }}
                    aria-pressed={open === w.id}
                    className={`flex w-full flex-col items-center rounded-2xl border p-2 transition ${open === w.id ? "border-[var(--gold)] bg-[var(--gold)]/10" : "border-white/10 bg-black/25 hover:bg-white/5"} ${met ? "" : "opacity-60"}`}
                  >
                    <CoreImage id={w.id} className="h-12 w-full" />
                    <span className="text-lg font-semibold leading-tight" lang="en">
                      {w.id}
                    </span>
                    <span className="mt-1 flex gap-0.5" aria-label={T.levelNames[lvl]}>
                      {Array.from({ length: MAX_LEVEL }, (_, i) => (
                        <span key={i} className={`h-1.5 w-3 rounded-full ${i < lvl ? "bg-[var(--gold)]" : "bg-white/15"}`} />
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <p className="mt-3 text-xs text-muted">{T.levels}</p>
    </RealmFrame>
  );
}

function WordCard({ w, T, zh }: { w: CoreWord; T: Txt; zh: boolean }) {
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,16rem)_1fr]">
        <CoreImage id={w.id} className="w-full rounded-2xl bg-black/30" />
        <div>
          <h3 className="flex items-center gap-2 text-4xl font-semibold tracking-tight" lang="en">
            {w.id}
            <LangSay text={w.id} lang="en" className="size-10" />
          </h3>
          <p className="mt-1 text-xs text-[var(--gold)]">{T.picture}</p>
          <p className="text-base" lang="en">
            {w.core}
          </p>
          {zh && <p className="mt-1 text-sm text-text/80">{w.coreZh}</p>}
          {w.contrast && (
            <p className="mt-3 rounded-xl border border-sky-300/30 bg-sky-300/5 p-2 text-sm">
              <span className="text-xs text-sky-200">{T.contrast}: </span>
              <span lang="en">{w.contrast.en}</span>
              {zh && <span className="block text-text/75">{w.contrast.zh}</span>}
            </p>
          )}
        </div>
      </div>
      <h4 className="mt-4 text-xs text-[var(--gold)]">{T.ladder}</h4>
      <ol className="mt-1 space-y-1.5">
        {w.ladder.map((r, i) => (
          <li key={r.en} className="flex items-start gap-2 text-sm">
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] text-muted">{i + 1}</span>
            <span className="min-w-0 flex-1">
              <span lang="en">{r.en}</span>
              {zh && <span className="block text-text/70">{r.zh}</span>}
            </span>
            <LangSay text={r.en} lang="en" className="-my-1 size-8 shrink-0" />
          </li>
        ))}
      </ol>
      <h4 className="mt-4 text-xs text-[var(--gold)]">{T.chunks}</h4>
      <ul className="mt-1 flex flex-wrap gap-2" lang="en">
        {w.chunks.map((c) => (
          <li key={c} className="flex items-center gap-1 rounded-full border border-white/15 bg-black/25 py-0.5 pl-3 pr-1 text-sm">
            {c}
            <LangSay text={c.replace(/\.\.\./g, "")} lang="en" className="size-8" />
          </li>
        ))}
      </ul>
      <h4 className="mt-4 text-xs text-[var(--gold)]">{T.traps}</h4>
      <ul className="mt-1 space-y-2">
        {w.traps.map((t) => (
          <li key={t.kind === "natural" ? t.bad : t.s} className="rounded-xl border border-amber-300/25 bg-amber-300/5 p-2.5 text-sm">
            {t.kind === "natural" ? (
              <p lang="en">
                <span className="text-red-300 line-through">{t.bad}</span>
                <br />
                <span className="text-emerald-300">{t.good}</span>
              </p>
            ) : (
              <p lang="en">
                {t.s} <span className="text-emerald-300">{t.a}</span>
              </p>
            )}
            <p className="mt-1 text-text/80" lang={zh ? undefined : "en"}>
              {zh ? t.zh : t.why}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Session({ p, today, T, zh, onAnswer, onExit }: { p: CoreProgress; today: string; T: Txt; zh: boolean; onAnswer: (p: CoreProgress) => void; onExit: () => void }) {
  // The round is fixed when it starts; wrong answers come back once at the end of the round.
  const [round, setRound] = useState<string[]>(() => todaysQueue(p, today).slice(0, ROUND));
  const [i, setI] = useState(0);
  const [retry, setRetry] = useState<Set<string>>(new Set());
  const [learned, setLearned] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<{ ok: boolean; picked: string } | null>(null);
  const [score, setScore] = useState({ right: 0, n: 0 });
  const [typed, setTyped] = useState("");

  const id = round[i];
  const w = id ? coreById(id) : undefined;
  const isNew = !!w && !p.met.includes(w.id) && !learned.has(w.id);
  const q: Question | null = useMemo(() => (w ? buildQuestion(w.id, typeFor(p.words[w.id]?.level ?? 0, i + w.id.length), Math.random) : null), [w, i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!w || !q) {
    const more = todaysQueue(p, today).length;
    return (
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 text-center">
        <p className="font-display text-2xl">{f(T.roundDone, score)}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {more > 0 && (
            <button
              type="button"
              className={realmPrimary}
              onClick={() => {
                setRound(todaysQueue(p, today).slice(0, ROUND));
                setI(0);
                setRetry(new Set());
                setScore({ right: 0, n: 0 });
              }}
            >
              {T.nextRound} ({more})
            </button>
          )}
          <button type="button" className={more > 0 ? realmSecondary : realmPrimary} onClick={onExit}>
            {T.finish}
          </button>
        </div>
      </section>
    );
  }

  if (isNew)
    return (
      <section className="mt-2 rounded-3xl border border-[var(--gold)]/35 bg-black/30 p-5">
        <p className="text-xs text-[var(--gold)]">{T.newWord}</p>
        <WordCard w={w} T={T} zh={zh} />
        <button type="button" className={`${realmPrimary} mt-5 w-full sm:w-auto`} onClick={() => setLearned(new Set([...learned, w.id]))}>
          {T.gotIt} <ArrowRight className="ml-1 inline size-4" aria-hidden />
        </button>
      </section>
    );

  const answer = (picked: string, ok: boolean) => {
    setResult({ ok, picked });
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), n: s.n + 1 }));
    // Only the first answer of a word in a round changes its level.
    if (!retry.has(w.id)) onAnswer(recordAnswer(p, w.id, ok, today));
    if (!ok && !retry.has(w.id)) {
      setRetry(new Set([...retry, w.id]));
      setRound((r) => [...r, w.id]);
    }
  };
  const next = () => {
    setResult(null);
    setTyped("");
    setI(i + 1);
  };

  return (
    <section className="mt-2 rounded-3xl border border-white/10 bg-black/25 p-4 sm:p-5">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          {i + 1} / {round.length}
        </span>
        <button type="button" onClick={onExit} className="min-h-9 rounded-full px-2 hover:text-text">
          {T.finish}
        </button>
      </div>
      <p className="mt-2 text-sm text-muted" lang="en">
        {q.prompt}
      </p>
      {q.type === "picture" && <CoreImage id={w.id} className="mx-auto mt-2 h-40 w-full max-w-sm rounded-2xl bg-black/30" />}
      {q.sentence && (
        <p className="mt-3 flex items-center gap-2 rounded-2xl bg-white/5 p-3 text-lg" lang="en">
          <span className="flex-1">
            {q.type === "logic"
              ? q.sentence.split(wordPattern(w)).map((part, k) => (k % 2 ? <b key={k} className="text-[var(--gold)]">{part}</b> : part))
              : q.sentence.replace("___", result ? q.answer : "____")}
          </span>
          {(q.type === "logic" || result) && <LangSay text={q.type === "logic" ? q.sentence : q.sentence.replace("___", q.answer)} lang="en" className="size-9 shrink-0" />}
        </p>
      )}

      {q.type === "type" ? (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!result && typed.trim()) answer(typed, checkTyped(q, typed));
          }}
        >
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!result}
            lang="en"
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
            placeholder={T.type}
            className={`w-full rounded-2xl border bg-black/30 p-3 text-lg outline-none focus:border-[var(--primary)] ${result ? (result.ok ? "border-emerald-300/60" : "border-red-300/60") : "border-white/15"}`}
          />
          {!result && (
            <button type="submit" className={`${realmPrimary} mt-3`} disabled={!typed.trim()}>
              {T.check}
            </button>
          )}
        </form>
      ) : (
        <ul className={`mt-3 grid gap-2 ${q.type === "picture" || q.type === "gap" ? "grid-cols-2" : ""}`} lang="en">
          {q.options.map((o) => {
            const state = !result ? "" : o === q.answer ? "ring-2 ring-emerald-300/70 bg-emerald-300/10" : o === result.picked ? "ring-2 ring-red-300/70 bg-red-300/10" : "opacity-50";
            return (
              <li key={o}>
                <button
                  type="button"
                  disabled={!!result}
                  onClick={() => answer(o, o === q.answer)}
                  className={`flex min-h-12 w-full items-center gap-2 rounded-2xl border border-white/10 p-3 text-left ${q.type === "picture" || q.type === "gap" ? "justify-center text-lg font-medium" : "text-sm"} ${result ? state : "hover:bg-white/5 active:scale-[0.99]"}`}
                >
                  {result && o === q.answer && <Check className="size-4 shrink-0 text-emerald-300" aria-hidden />}
                  {o}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {result && (
        <div className="mt-4 space-y-3">
          <div className="flex items-center gap-3 rounded-2xl bg-black/30 p-2">
            <CoreImage id={w.id} className="h-20 w-32 shrink-0" />
            <CatVerdict tone={result.ok ? "correct" : "wrong"} lang="en">
              {!result.ok && q.type === "type" && <b>{q.answer}. </b>}
              {q.why}
            </CatVerdict>
          </div>
          {/* Say the sentence (or, for a picture question, the word's first example) out loud. */}
          <SpeakDrill key={`${w.id}-${q.type}-${q.sentence ?? ""}`} text={q.sentence ? (q.type === "logic" ? q.sentence : q.sentence.replace("___", q.answer)) : (w.ladder[0]?.en ?? w.id)} />
          <ReportButton key={`r${w.id}-${q.type}`} text={q.sentence ?? q.prompt} context={`Core 30: ${w.id} · ${q.type} · answer: ${q.answer}`} />
          <button type="button" className={`${realmPrimary} w-full sm:w-auto`} onClick={next}>
            {T.next}
          </button>
        </div>
      )}
    </section>
  );
}

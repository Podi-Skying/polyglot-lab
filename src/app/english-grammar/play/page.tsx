"use client";

import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { SayButton } from "@/components/game/SayButton";
import { EG_QUIZ, useHallText } from "@/components/english/text";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { QuestHud, useQuestStreak } from "@/components/learning/QuestHud";
import { RewardChest } from "@/components/fx/RewardChest";
import { useFxText } from "@/components/fx/text";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { CatTeacher } from "@/components/game/Art";
import { fx } from "@/lib/fx";
import { computeExp } from "@/lib/game/progress";
import { getDB } from "@/lib/db";
import { saveMistake } from "@/lib/db/learning";
import { recordCardAttempt } from "@/lib/db/cards";
import { EG_CHAPTERS, EG_POINTS, EG_PREFIX, egPoint, type EgChapterId, type EgItem, type EgPoint } from "@/data/englishGrammar";
import { EG_ACTIVITY, EG_SKILL, chapterRound, checkEgItem, egLearned, egMastery, itemQuestionId, nextChapter, reviewRound, type EgRoundItem } from "@/lib/english/grammar";
import type { MasteryLevel } from "@/types";

export default function EnglishGrammarPlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}

function Play() {
  const { t } = useI18n();
  const H = useHallText();
  const FX = useFxText();
  const params = useSearchParams();
  const review = params.get("review") === "1";
  const chapterParam = params.get("chapter") as EgChapterId | null;
  const { languages, today } = useAppData();
  const english = languages.find((l) => l.code === "en");
  const attempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(EG_PREFIX).toArray(), []);
  const allAttempts = useLiveQuery(() => getDB().cardAttempts.toArray(), []);

  // The round is fixed when it starts, so live updates don't reshuffle it mid-way.
  const [round, setRound] = useState<{ items: EgRoundItem[]; before: Map<string, MasteryLevel>; lesson: EgChapterId | null; startedAt: string } | null>(null);
  const [lessonDone, setLessonDone] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  // The cat, the streak and live EXP above each question (display only).
  const quest = useQuestStreak();
  const resetQuest = quest.reset;
  useEffect(() => resetQuest(), [roundKey, resetQuest]);
  const built = useRef(-1);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!attempts || built.current === roundKey) return;
    built.current = roundKey;
    const chapter = chapterParam && EG_CHAPTERS.some((c) => c.id === chapterParam) ? chapterParam : nextChapter(attempts);
    const items = review ? reviewRound(attempts, today) : chapterRound(chapter, attempts, today);
    // A hall nobody has answered yet opens with its rules (teach, then practise).
    const learned = egLearned(attempts);
    const fresh = !review && EG_POINTS.filter((p) => p.chapter === chapter).every((p) => !learned.has(p.id));
    setRound({ items, before: new Map([...egMastery(attempts)].map(([id, m]) => [id, m.level])), lesson: fresh ? chapter : null, startedAt: new Date().toISOString() });
    setLessonDone(false);
    setIndex(0);
    setScore(0);
    startedAt.current = Date.now();
  }, [attempts, roundKey, review, chapterParam, today]);

  const active = !!round && index < round.items.length;
  const timer = useStudyTimer(english && active ? { languageId: english.id, method: "chunks" } : null, today, IDLE_AFTER_MS.recall);

  if (!attempts || !allAttempts || !round) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  if (!english)
    return (
      <RealmFrame>
        <p className="text-sm text-muted">{H.needEnglish}</p>
        <Link href="/languages/" className={`${realmPrimary} mt-4`}>
          {t.nav.settings}
        </Link>
      </RealmFrame>
    );

  if (!active) {
    const now = egMastery(attempts);
    const ups = [...now].filter(([id, m]) => m.level > (round.before.get(id) ?? 1)).map(([id, m]) => ({ id, level: m.level }));
    // EXP is what the saved answers earned: all answers minus those before the round (same rules as home).
    const cardExp = (rows: typeof allAttempts) => computeExp({ sessions: [], reviewLogs: [], activities: [], cardAttempts: rows }).total;
    const earned = cardExp(allAttempts) - cardExp(allAttempts.filter((a) => a.attemptedAt < round.startedAt));
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center">
          <h1 className="text-2xl font-semibold">{H.roundDone}</h1>
          {round.items.length > 0 && <p className="mt-2 text-muted">{fmt(H.roundSummary, { c: score, n: round.items.length })}</p>}
          {round.items.length > 0 && (
            <div className="mt-5">
              <RewardChest
                title={FX.rewardTitle}
                rewards={[
                  { label: FX.rewardExp, value: `+${earned}` },
                  { label: FX.rewardQuest, value: `${H.roundDone} · ${FX.rewardDone}`, tone: "blue" },
                ]}
              />
            </div>
          )}
          {ups.length > 0 && (
            <ul className="mt-5 space-y-2">
              {ups.map((u) => (
                <li key={u.id} className="realm-glow rounded-xl bg-black/30 px-4 py-3 text-sm">
                  {fmt(H.levelUp, { point: egPoint(u.id)!.titleEn, level: u.level })}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" className={realmPrimary} onClick={() => setRoundKey((k) => k + 1)}>
              {H.again}
            </button>
            <Link href="/english-grammar/" className={realmSecondary}>
              {H.back}
            </Link>
          </div>
        </div>
      </RealmFrame>
    );
  }

  const cur = round.items[index];
  const chapterName = review ? t.nav.review : (EG_CHAPTERS.find((c) => c.id === cur.point.chapter)?.nameEn ?? "");
  const mastery = egMastery(attempts).get(cur.point.id);

  const onAnswered = async (isCorrect: boolean, answer: string, hintUsed: boolean, revealed: boolean): Promise<number> => {
    await recordCardAttempt({
      cardId: cur.point.id,
      languageId: english.id,
      date: today,
      activityType: EG_ACTIVITY[cur.item.kind],
      skill: EG_SKILL[cur.item.kind],
      isCorrect,
      hintUsed,
      answerRevealed: revealed,
      questionId: itemQuestionId(cur.item),
      answer,
      responseDurationMs: Date.now() - startedAt.current,
    });
    if (!isCorrect) {
      // One Mistake Bank entry per question, updated in place, so retrying never piles up duplicates.
      await saveMistake(
        {
          id: `eg-mistake-${cur.item.id}`,
          languageId: english.id,
          context: "grammar-workshop",
          original: cur.item.kind === "fix" ? cur.item.prompt : cur.item.prompt.replace("___", answer || "___"),
          correction: fillAnswer(cur.item),
          explanation: cur.item.explain,
          category: "grammar",
        },
        today,
      );
    }
    if (isCorrect && !hintUsed && !revealed) setScore((s) => s + 1);
    return quest.react(revealed ? "revealed" : isCorrect ? (hintUsed ? "assisted" : "correct") : "wrong");
  };

  return (
    <RealmFrame backdrop={false}>
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Link href="/english-grammar/" aria-label={H.back} title={H.back} className="-ml-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-white/5 hover:text-text">
              <X className="size-5" aria-hidden />
            </Link>
            {chapterName}
          </span>
          <span className="tabular-nums">
            {index + 1} / {round.items.length}
          </span>
        </div>
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-[var(--primary)] transition-[width] duration-300" style={{ width: `${(index / round.items.length) * 100}%` }} />
        </div>
        <QuestHud mood={quest.mood} streak={quest.streak} resetKey={roundKey} />
        <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />
        <section key={`${roundKey}-${index}-${lessonDone}`} className="realm-rise mt-3 rune-panel rounded-3xl p-5 sm:p-6">
          {round.lesson && !lessonDone && index === 0 ? (
            <Lesson chapter={round.lesson} onStart={() => setLessonDone(true)} />
          ) : (
            <Question
              point={cur.point}
              item={cur.item}
              level={mastery?.attempts ? mastery.level : null}
              onAnswered={onAnswered}
              last={index + 1 >= round.items.length}
              onNext={() => {
                setIndex((i) => i + 1);
                quest.settle();
                startedAt.current = Date.now();
              }}
            />
          )}
        </section>
      </div>
    </RealmFrame>
  );
}

/** The sentence with the right answer in place. */
function fillAnswer(item: EgItem): string {
  if (item.kind === "fix") return item.prompt.replace(item.wrong!, item.answer);
  const raw = item.answer === EG_QUIZ.noArticle ? "" : item.answer;
  // At the start of a sentence the answer takes a capital letter.
  const startsSentence = /^(?:Type the noun[^:]*: )?___|[.!?] ___/.test(item.prompt);
  const ans = startsSentence ? raw.charAt(0).toUpperCase() + raw.slice(1) : raw;
  const filled = item.prompt.replace(/\s*\([^)]*\)\s*$/, "").replace(/ \([^)]*\)/, "").replace("___", ans);
  const tidy = filled.replace(/^Type the noun, with an article only if one is needed: /, "").replace(/\s+/g, " ").trim();
  return tidy.charAt(0).toUpperCase() + tidy.slice(1);
}

function Lesson({ chapter, onStart }: { chapter: EgChapterId; onStart: () => void }) {
  const Q = EG_QUIZ;
  const c = EG_CHAPTERS.find((x) => x.id === chapter)!;
  return (
    <div>
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs tracking-wide text-muted">
            <BookOpen className="size-4" aria-hidden /> {Q.lesson}
          </p>
          <h1 className="mt-1 text-2xl font-semibold">{c.nameEn}</h1>
          <p className="mt-1 text-sm text-muted">{c.loreEn}</p>
        </div>
        <CatTeacher className="h-28 w-[5.6rem] shrink-0 sm:h-32 sm:w-[6.4rem]" />
      </div>
      <ul className="mt-5 space-y-3">
        {EG_POINTS.filter((p) => p.chapter === chapter).map((p) => (
          <li key={p.id} className="rounded-2xl border border-white/10 bg-black/25 p-4">
            <p className="font-semibold">{p.titleEn}</p>
            <p className="mt-2 flex items-start gap-1 text-sm">
              <span className="flex-1 pt-2">{p.ruleEn}</span>
              <SayButton text={p.ruleEn} className="size-9" />
            </p>
            <p className="mt-2 flex items-center gap-1 italic">
              {p.example}
              <SayButton text={p.example} />
            </p>
          </li>
        ))}
      </ul>
      <button type="button" autoFocus onClick={onStart} className={`${realmPrimary} mt-5 w-full`}>
        {Q.start}
      </button>
    </div>
  );
}

type Verdict = "correct" | "assisted" | "wrong" | "revealed";

function Question({
  point,
  item,
  level,
  onAnswered,
  onNext,
  last,
}: {
  point: EgPoint;
  item: EgItem;
  level: MasteryLevel | null;
  onAnswered: (isCorrect: boolean, answer: string, hintUsed: boolean, revealed: boolean) => Promise<number>;
  onNext: () => void;
  last: boolean;
}) {
  const Q = EG_QUIZ;
  const H = useHallText();
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const choice = item.kind === "choose";

  useEffect(() => {
    if (!choice) input.current?.focus();
  }, [choice]);
  useEffect(() => {
    if (verdict) nextBtn.current?.focus();
  }, [verdict]);

  const settle = async (v: Verdict, answer: string) => {
    if (verdict) return;
    setVerdict(v);
    const combo = await onAnswered(v === "correct" || v === "assisted", answer, hint, v === "revealed");
    // The effect follows the saved answer; it decides nothing.
    requestAnimationFrame(() => {
      const el = document.querySelector("[data-fx-answer]");
      const mark = document.querySelector("[data-fx-mark]");
      if (v === "correct") fx.success(el, mark, combo);
      else if (v === "assisted") fx.success(el);
      else if (v === "wrong") fx.error(el, mark);
    });
  };

  const sentence =
    item.kind === "fix" ? (
      (() => {
        const [before, after] = item.prompt.split(item.wrong!);
        return (
          <>
            {before}
            <mark className="rounded bg-[var(--error)]/20 px-1 text-text underline decoration-[var(--error)] decoration-wavy underline-offset-4">{item.wrong}</mark>
            {after}
          </>
        );
      })()
    ) : (
      item.prompt.split("___").map((part, i, all) => (
        <span key={i}>
          {part}
          {i < all.length - 1 && <span className="mx-1 inline-block min-w-16 border-b-2 border-[var(--gold)]/70 align-baseline" aria-label="gap">&nbsp;</span>}
        </span>
      ))
    );

  const filled = fillAnswer(item);

  return (
    <div lang="en">
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>{point.titleEn}</span>
        {level ? <StageLabel level={level} /> : <span>{H.new}</span>}
      </div>
      <p className="mt-2 text-sm text-muted">{Q[item.kind]}</p>
      <div className="mt-3 flex items-start gap-2">
        <p className="flex-1 text-xl leading-relaxed font-medium">{sentence}</p>
        {/* Read with the gap as a pause; a sentence with a deliberate mistake isn't voiced. */}
        {item.kind !== "fix" && <SayButton text={item.prompt} className="-mr-2" />}
      </div>

      {hint && !verdict && (
        <p className="mt-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
          <b>{Q.rule}:</b> {point.ruleEn}
        </p>
      )}

      {choice ? (
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {item.options!.map((o) => {
            const isAnswer = o === item.answer;
            const tone = !verdict ? "border-white/15 hover:border-[var(--primary)]/60" : isAnswer ? "border-[var(--success)] bg-[var(--success)]/15" : picked === o ? "border-[var(--error)] bg-[var(--error)]/15" : "border-white/10 opacity-50";
            return (
              <button
                key={o}
                type="button"
                disabled={!!verdict}
                onClick={() => {
                  setPicked(o);
                  void settle(o === item.answer ? (hint ? "assisted" : "correct") : "wrong", o);
                }}
                data-fx-answer={verdict && ((verdict !== "wrong" && isAnswer) || (verdict === "wrong" && picked === o)) ? "" : undefined}
                className={`min-h-12 rounded-2xl border px-4 py-3 text-left text-lg transition-colors ${tone}`}
              >
                {o}
              </button>
            );
          })}
        </div>
      ) : (
        <form
          className="mt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (verdict || !value.trim()) return;
            void settle(checkEgItem(item, value) ? (hint ? "assisted" : "correct") : "wrong", value);
          }}
        >
          <label htmlFor="eg-answer" className="text-sm font-medium">
            {Q.answerLabel}
          </label>
          <input
            id="eg-answer"
            ref={input}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={!!verdict}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            data-fx-answer={verdict && verdict !== "revealed" ? "" : undefined}
            className={`mt-1 w-full rounded-2xl border bg-black/30 px-4 py-3 text-lg outline-none focus:border-[var(--primary)] ${!verdict ? "border-white/15" : verdict === "wrong" || verdict === "revealed" ? "border-[var(--error)]" : "border-[var(--success)]"}`}
          />
          {!verdict && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="submit" disabled={!value.trim()} className={`${realmPrimary} flex-1`}>
                {Q.check}
              </button>
              <button type="button" disabled={hint} onClick={() => setHint(true)} className={realmSecondary}>
                {Q.hint}
              </button>
              <button type="button" onClick={() => void settle("revealed", "")} className={realmSecondary}>
                {Q.reveal}
              </button>
            </div>
          )}
        </form>
      )}

      {choice && !verdict && (
        <button type="button" disabled={hint} onClick={() => setHint(true)} className={`${realmSecondary} mt-3`}>
          {Q.hint}
        </button>
      )}

      {verdict && (
        <div className="realm-rise mt-5 space-y-3" aria-live="polite">
          <p role="status" className={`rounded-xl px-4 py-3 text-sm ${verdict === "correct" ? "bg-[var(--success)]/15 text-[var(--success)]" : verdict === "assisted" ? "bg-white/5" : "bg-[var(--error)]/10"}`}>
            <span data-fx-mark className="mr-1 inline-block" aria-hidden>
              {verdict === "correct" || verdict === "assisted" ? "✓" : "✕"}
            </span>
            {verdict === "correct" || verdict === "assisted" ? Q.correct : fmt(verdict === "revealed" ? Q.revealed : Q.wrong, { a: item.answer })}
          </p>
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm">
            <p className="flex items-center gap-1 text-base font-medium">
              {filled}
              <SayButton text={filled} />
            </p>
            <p className="mt-2 flex items-start gap-1">
              <span className="flex-1 pt-2">
                <b>{Q.why}:</b> {item.explain}
              </span>
              <SayButton text={item.explain} className="size-9" />
            </p>
            <p className="mt-1 flex items-start gap-1 text-muted">
              <span className="flex-1 pt-2">
                <b>{Q.rule}:</b> {point.ruleEn}
              </span>
              <SayButton text={point.ruleEn} className="size-9" />
            </p>
          </div>
          <button ref={nextBtn} type="button" onClick={onNext} className={`${realmPrimary} w-full`}>
            {last ? Q.finish : Q.next}
          </button>
        </div>
      )}
    </div>
  );
}

"use client";

import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, X } from "lucide-react";
import { FixIntro, RoundReport, TodayNext } from "@/components/learning/RoundReport";
import { CatVerdict } from "@/components/learning/CatVerdict";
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
import { shuffle } from "@/lib/cards/battle";
import { computeExp } from "@/lib/game/progress";
import { getDB } from "@/lib/db";
import { saveMistake } from "@/lib/db/learning";
import { recordCardAttempt } from "@/lib/db/cards";
import { EG_CHAPTERS, EG_POINTS, EG_PREFIX, type EgChapterId, type EgItem, type EgPoint } from "@/data/englishGrammar";
import { EG_ACTIVITY, EG_SKILL, chapterRound, checkEgItem, dueEnglishGrammar, egChapterStates, egLearned, egMastery, fixUpItems, itemQuestionId, nextChapter, nextOpenChapter, reviewRound, roundReport, type EgRoundItem } from "@/lib/english/grammar";
import type { CardAttempt, MasteryLevel } from "@/types";
import { EG_PATTERNS } from "@/data/englishGrammarPatterns";
import { fillItem, type FilledItem } from "@/lib/english/slots";
import { masteryFor } from "@/lib/cards/mastery";

export default function EnglishGrammarPlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}

function Play() {
  const { t, locale } = useI18n();
  const en = locale === "en";
  const H = useHallText();
  const FX = useFxText();
  const params = useSearchParams();
  const review = params.get("review") === "1";
  const chapterParam = params.get("chapter") as EgChapterId | null;
  const { languages, today } = useAppData();
  const english = languages.find((l) => l.code === "en");
  const attempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(EG_PREFIX).toArray(), []);
  const allAttempts = useLiveQuery(() => getDB().cardAttempts.toArray(), []);
  // The English words being learned (on a card, not yet at Lv.7): the sentences' slots are filled with them.
  const myWords = useLiveQuery(() => getDB().vocabulary.where("languageId").equals("lang-en").toArray(), []);

  // The round is fixed when it starts, so live updates don't reshuffle it mid-way.
  // `main` is how many items the round started with; the fix-up pass is added after them once.
  const [round, setRound] = useState<{ items: EgRoundItem[]; main: number; fixAdded: boolean; before: Map<string, MasteryLevel>; lesson: EgChapterId | null; chapter: EgChapterId | null; startedAt: string } | null>(null);
  // Points missed in the round's main part, and whether the fix-up intro is showing.
  const [missed, setMissed] = useState<string[]>([]);
  const [fixIntro, setFixIntro] = useState(false);
  const [lessonDone, setLessonDone] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  // The cat, the streak and live EXP above each question (display only).
  const quest = useQuestStreak();
  const resetQuest = quest.reset;
  useEffect(() => resetQuest(), [roundKey, resetQuest]);
  // The round is rebuilt when "again" is pressed or the page moves to another hall or to review.
  const built = useRef("");
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    const key = `${roundKey}|${chapterParam ?? ""}|${review}`;
    if (!attempts || !allAttempts || !myWords || built.current === key) return;
    built.current = key;
    const chapter = chapterParam && EG_CHAPTERS.some((c) => c.id === chapterParam) ? chapterParam : nextChapter(attempts);
    const items = withMyWords(review ? reviewRound(attempts, today) : chapterRound(chapter, attempts, today), learning(myWords, allAttempts));
    // A hall nobody has answered yet opens with its rules (teach, then practise).
    const learned = egLearned(attempts);
    const fresh = !review && EG_POINTS.filter((p) => p.chapter === chapter).every((p) => !learned.has(p.id));
    setRound({ items, main: items.length, fixAdded: false, before: new Map([...egMastery(attempts)].map(([id, m]) => [id, m.level])), lesson: fresh ? chapter : null, chapter: review ? null : chapter, startedAt: new Date().toISOString() });
    setLessonDone(false);
    setMissed([]);
    setFixIntro(false);
    setIndex(0);
    setScore(0);
    startedAt.current = Date.now();
    // The words are read once per round: new answers don't reshuffle the sentence on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, roundKey, review, chapterParam, today, !!myWords, !!allAttempts]);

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
    // EXP is what the saved answers earned: all answers minus those before the round (same rules as home).
    const cardExp = (rows: typeof allAttempts) => computeExp({ sessions: [], reviewLogs: [], activities: [], cardAttempts: rows }).total;
    const earned = cardExp(allAttempts) - cardExp(allAttempts.filter((a) => a.attemptedAt < round.startedAt));
    const report = roundReport(round.items, attempts, round.startedAt, round.before).map((r) => ({
      id: r.point.id,
      title: r.point.titleEn,
      subtitle: en ? undefined : r.point.title,
      clean: r.clean,
      total: r.total,
      before: r.before,
      after: r.after,
      nextDue: r.nextDue,
      fix: r.fix,
      lang: "en" as const,
      // As asked: with the learner's words, not the item's own.
      missed: r.missed.map((own) => round.items.find((x) => x.item.id === own.id)?.item ?? own).map((it) => ({ key: it.id, text: fillAnswer(it), note: it.explain })),
    }));
    const hall = round.chapter ? egChapterStates(attempts).find((c) => c.chapter.id === round.chapter)! : null;
    const hallName = hall ? (en ? hall.chapter.nameEn : hall.chapter.name) : "";
    const cleared = !!hall && hall.done === hall.total;
    const nextId = round.chapter ? nextOpenChapter(attempts, round.chapter) : null;
    const nextHall = nextId ? EG_CHAPTERS.find((c) => c.id === nextId)! : null;
    const dueLeft = dueEnglishGrammar(attempts, today).length;
    const again = () => setRoundKey((k) => k + 1);
    const go = (href: string) => {
      router.push(href);
      again();
    };
    // One clear next step: finish this hall, then the next hall, then the reviews.
    const primary = review
      ? dueLeft > 0
        ? { label: fmt(H.reviewMore, { n: dueLeft }), run: again }
        : null
      : !cleared
        ? { label: H.finishHall, run: again }
        : nextHall
          ? { label: fmt(H.nextHall, { hall: en ? nextHall.nameEn : nextHall.name }), run: () => go(`/english-grammar/play/?chapter=${nextHall.id}`) }
          : dueLeft > 0
            ? { label: fmt(H.reviewMore, { n: dueLeft }), run: () => go("/english-grammar/play/?review=1") }
            : null;
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center">
          <h1 className="text-2xl font-semibold">{H.roundDone}</h1>
          {round.items.length > 0 && <p className="mt-2 text-muted">{fmt(H.roundSummary, { c: score, n: round.main })}</p>}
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

          {/* Where the hall stands: cleared, or how many points are left to clear it. */}
          {hall && (
            <p className={`mt-5 rounded-xl px-4 py-3 text-sm ${cleared ? "realm-glow bg-[var(--success)]/10 text-[var(--success)]" : "bg-black/30"}`}>
              {cleared ? fmt(H.hallCleared, { hall: hallName }) : fmt(H.hallLeft, { hall: hallName, n: hall.total - hall.done })}
              {!cleared && <span className="mt-1 block text-xs text-muted">{H.clearHow}</span>}
              {cleared && !nextHall && <span className="mt-1 block text-xs text-text/80">{H.allCleared}</span>}
            </p>
          )}

          <RoundReport rows={report} today={today} />

          {/* Nothing left in the hall: today's next step from the bounty poster, or "done for today". */}
          {!primary && (
            <TodayNext
              onSame={again}
              secondary={
                <>
                  <button type="button" className={realmSecondary} onClick={again}>
                    {H.again}
                  </button>
                  <Link href="/english-grammar/" className={realmSecondary}>
                    {H.back}
                  </Link>
                </>
              }
            />
          )}
          {primary && <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
            {primary && (
              <button type="button" className={realmPrimary} onClick={primary.run}>
                {primary.label}
              </button>
            )}
            {cleared && !review && (
              <button type="button" className={realmSecondary} onClick={again}>
                {H.again}
              </button>
            )}
            <Link href="/english-grammar/" className={realmSecondary}>
              {H.back}
            </Link>
          </div>}
        </div>
      </RealmFrame>
    );
  }

  const cur = round.items[index];
  const chapterName = review ? t.nav.review : (EG_CHAPTERS.find((c) => c.id === cur.point.chapter)?.nameEn ?? "");
  const mastery = egMastery(attempts).get(cur.point.id);

  const fixing = index >= round.main;
  const onAnswered = async (isCorrect: boolean, answer: string, hintUsed: boolean, revealed: boolean): Promise<number> => {
    if (!fixing && !(isCorrect && !hintUsed && !revealed)) setMissed((m) => (m.includes(cur.point.id) ? m : [...m, cur.point.id]));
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
      ...(fixing ? { fixUp: true } : {}),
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
    if (!fixing && isCorrect && !hintUsed && !revealed) setScore((s) => s + 1);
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
        <section key={`${roundKey}-${index}-${lessonDone}-${fixIntro}`} className="realm-rise mt-3 rune-panel rounded-3xl p-5 sm:p-6">
          {round.lesson && !lessonDone && index === 0 ? (
            <Lesson chapter={round.lesson} onStart={() => setLessonDone(true)} />
          ) : fixIntro ? (
            <FixIntro n={round.items.length - round.main} onStart={() => setFixIntro(false)} />
          ) : (
            <Question
              point={cur.point}
              item={cur.item}
              level={mastery?.attempts ? mastery.level : null}
              onAnswered={onAnswered}
              last={index + 1 >= round.items.length && (round.fixAdded || missed.length === 0)}
              onNext={() => {
                // The main part is over and something was missed: add the fix-up pass, once.
                if (index + 1 === round.main && !round.fixAdded && missed.length > 0) {
                  setRound({ ...round, items: [...round.items, ...withMyWords(fixUpItems(round.items, missed), learning(myWords ?? [], allAttempts))], fixAdded: true });
                  setFixIntro(true);
                }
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
  // The data lists the answer first; shuffle once per question so its place can't be learned.
  const [options] = useState(() => shuffle(item.options ?? []));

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
      <p className="mt-2 text-sm text-muted">
        {Q[item.kind]}
        {!!(item as FilledItem).uses?.length && <span className="ml-2 text-[var(--gold)]/80">· your words: {(item as FilledItem).uses!.join(", ")}</span>}
      </p>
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
          {options.map((o) => {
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
          <CatVerdict tone={verdict}>
            {verdict === "correct" || verdict === "assisted" ? Q.correct : fmt(verdict === "revealed" ? Q.revealed : Q.wrong, { a: item.answer })}
          </CatVerdict>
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

/** Lower-case words of the English cards being learned: on a card and not yet at the top level. */
function learning(cards: { id: string; word: string }[], attempts: CardAttempt[]): Set<string> {
  const by = new Map<string, CardAttempt[]>();
  for (const a of attempts) (by.get(a.cardId) ?? by.set(a.cardId, []).get(a.cardId)!).push(a);
  return new Set(
    cards
      .filter((c) => masteryFor(by.get(c.id) ?? []).level < 7)
      .map((c) => c.word.trim().toLowerCase()),
  );
}

/** Each item's sentence pattern filled with the learner's words (data/englishGrammarPatterns). */
function withMyWords(items: EgRoundItem[], words: Set<string>): EgRoundItem[] {
  return items.map((r) => ({ ...r, item: fillItem(r.item, EG_PATTERNS[r.item.id], words) }));
}

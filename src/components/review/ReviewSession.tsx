"use client";

import { isJapanesePromptUnit } from "@/lib/japanese/bookSentences";
import { SentenceQuiz } from "@/components/review/SentenceQuiz";
import { TypedReview } from "@/components/review/TypedReview";
import { LangSay } from "@/components/game/SayButton";
import { gradePassage, passageResults, reviewPassage, type TrainingQuestion } from "@/lib/cards/training";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PassageCloze } from "@/components/learning/PassageCloze";
import type { AnswerVerdict } from "@/lib/cards/answer";
import { jaPassage } from "@/lib/japanese/passage";
import { jaKeyOf } from "@/data/japaneseVocab";
import { Check, Eye, Timer } from "lucide-react";
import type { Language, ReviewGrade } from "@/types";
import { Badge, Button, Card, LanguageDot, ProgressBar, Select, inputClass } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import type { ReviewItem } from "@/lib/review/queue";
import { recordRecall, reviewCard, saveMistake } from "@/lib/db/learning";
import { methodForReview } from "@/lib/evidence/tasks";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { QuestHud, type Mood } from "@/components/learning/QuestHud";
import { fx } from "@/lib/fx";
import { MISTAKE_CATEGORIES, type MasteryLevel, type MistakeCategory, type Vocabulary } from "@/types";
import { getDB } from "@/lib/db";
import { masteryMap, type CardMastery } from "@/lib/cards/mastery";
import { CardEvolution } from "@/components/fx/CardEvolution";
import { recordCardAttempt } from "@/lib/db/cards";
import { RetypeDrill } from "@/components/learning/RetypeDrill";
import { ReportButton } from "@/components/learning/ReportButton";
import { checkWord, isSynonymAnswer, wordTest, type WordTest } from "@/lib/review/wordTest";
import { TodayNext } from "@/components/learning/RoundReport";
import { CatVerdict } from "@/components/learning/CatVerdict";

/** Inside a word test: English only (quiz rule). */
const WORD_QUIZ = {
  prompt: "Type the word.",
  passagePrompt: "Complete the passage. Type one word in each gap.",
  passageAlso: "also right: {w}",
  passageWrong: "Not quite. The missed gaps: {a}",
  passageSynonym: "Also right! The passage's words: {a}",
  passageRevealed: "The answers: {a}",
  meaning: "Meaning",
  sentence: "Sentence",
  answerLabel: "Your answer",
  check: "Check",
  giveUp: "Show answer",
  correct: "Correct",
  wrong: "Not quite. The word is: {a}",
  synonym: "Also right! This card's word is: {a}",
  revealed: "The word is: {a}",
  next: "Next",
  listen: "Listen",
} as const;

/** A vocabulary card's level replayed from its saved answers and reviews (the same rule as everywhere else). */
async function savedMastery(vocabId: string): Promise<{ card: Vocabulary; mastery: CardMastery } | null> {
  const db = getDB();
  const card = await db.vocabulary.get(vocabId);
  if (!card) return null;
  const [attempts, logs] = await Promise.all([db.cardAttempts.where("cardId").equals(vocabId).toArray(), db.reviewLogs.toArray()]);
  const mastery = masteryMap([card], attempts, logs.filter((l) => l.itemType === "vocabulary" && l.itemId === vocabId)).get(vocabId);
  return mastery ? { card, mastery } : null;
}

export function ReviewSession({
  items,
  languages,
  today,
  ladder,
  deadlineMs,
  short,
  onExit,
}: {
  items: ReviewItem[];
  languages: Language[];
  today: string;
  ladder: number[];
  /** Hidden Moments: session length in ms. */
  deadlineMs?: number;
  /** Started from "5-minute session": recorded as its own short session. */
  short?: boolean;
  onExit: () => void;
}) {
  const { t } = useI18n();
  const L = t.learn;
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answer, setAnswer] = useState("");
  const [reviewed, setReviewed] = useState<ReviewItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [mistakeCat, setMistakeCat] = useState<MistakeCategory>("grammar");
  const [mistakeSaved, setMistakeSaved] = useState(false);
  /** A word card's review is a typed test; its result, once checked. */
  const [verdict, setVerdict] = useState<"right" | "synonym" | "wrong" | "revealed" | null>(null);
  // Cards remembered in a row and the cat's reaction to the last one: display only, they change no schedule.
  const [streak, setStreak] = useState(0);
  const [mood, setMood] = useState<Mood>(null);
  const moodKey = useRef(0);
  /** A card the saved review just moved up a Box: shown beside the next card, never blocking it. */
  const [evolution, setEvolution] = useState<{ card: Vocabulary; mastery: CardMastery; from: MasteryLevel; key: number } | null>(null);
  useEffect(() => {
    if (!evolution) return;
    const id = window.setTimeout(() => setEvolution(null), 3200);
    return () => window.clearTimeout(id);
  }, [evolution]);
  const startedAt = useRef(Date.now());
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!deadlineMs) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [deadlineMs]);

  const timeLeft = deadlineMs ? Math.max(0, deadlineMs - (now - startedAt.current)) : null;
  const timeUp = timeLeft === 0;
  const finished = index >= items.length || (timeUp && !revealed);
  const current = finished ? undefined : items[index];
  const lang = current ? languages.find((l) => l.id === current.card.languageId) : undefined;
  /** Word cards and their levels, for the passage test: which other words of a passage are gaps. Loaded once. */
  const [pool, setPool] = useState<{ cards: Vocabulary[]; mastery: Map<string, CardMastery> } | null>(null);
  useEffect(() => {
    let live = true;
    void (async () => {
      const db = getDB();
      const [cards, attempts, logs] = await Promise.all([db.vocabulary.toArray(), db.cardAttempts.toArray(), db.reviewLogs.toArray()]);
      if (live) setPool({ cards, mastery: masteryMap(cards, attempts, logs.filter((l) => l.itemType === "vocabulary")) });
    })();
    return () => {
      live = false;
    };
  }, []);
  const vocabId = current?.kind === "vocabulary" ? current.item.id : null;
  const vocabCard = current?.kind === "vocabulary";
  /**
   * A word is tested in a passage (Kai, 2026-12-09): an English word in its written passage, its Reading Room
   * article or its own example sentences; a Japanese workshop word in its Japanese passage.
   */
  const passageQ: Pick<TrainingQuestion, "passage"> | null = useMemo(() => {
    if (!vocabId || !pool) return null;
    const card = pool.cards.find((c) => c.id === vocabId);
    if (!card) return null;
    if (card.languageId === "lang-en") return reviewPassage(card, pool.cards.filter((c) => c.languageId === "lang-en"), pool.mastery);
    const passage = jaPassage(card.id, pool.cards, pool.mastery);
    return passage ? { passage } : null;
  }, [vocabId, pool]);
  const [passageResult, setPassageResult] = useState<{ picks: string[]; verdicts: AnswerVerdict[]; missed: string[]; also: string[]; all: string[]; retype: string } | null>(null);
  // Until the cards are loaded, a word waits rather than flash the one-sentence test.
  const test: WordTest | null = current?.kind === "vocabulary" && !passageQ && pool ? wordTest(current.item) : null;
  // An English book sentence (Japanese prompt): an understanding question, never the Japanese, never a self-rating.
  const bookQuiz = current?.kind === "unit" && isJapanesePromptUnit(current.item, lang?.code);
  const timer = useStudyTimer(
    current
      ? {
          languageId: current.card.languageId,
          method: methodForReview(current.card.itemType),
          materialId: current.kind === "unit" ? current.item.materialId : undefined,
          short,
        }
      : null,
    today,
    current?.kind === "unit" ? IDLE_AFTER_MS.recall : IDLE_AFTER_MS.flashcards,
  );

  /**
   * Save a typed review's grade, set by the answer (components/review/TypedReview, lib/review/autoGrade):
   * a course sentence as a recall, a word as a recall answer, a chunk or mistake on its review card.
   */
  const saveTyped = useCallback(
    async (g: ReviewGrade, typed: string, gaveUp: boolean) => {
      if (!current || busy) return;
      setBusy(true);
      try {
        if (current.kind === "unit") await recordRecall(current.item, typed, g, today, ladder);
        else if (current.kind === "vocabulary") {
          const before = await savedMastery(current.item.id);
          await recordCardAttempt({
            cardId: current.item.id,
            languageId: current.item.languageId,
            date: today,
            activityType: "delayed_review",
            skill: "recall",
            isCorrect: g === "good",
            hintUsed: false,
            answerRevealed: gaveUp,
            questionId: `review:${current.item.id}`,
            answer: typed.trim().slice(0, 200) || undefined,
          });
          const after = await savedMastery(current.item.id);
          if (before && after && after.mastery.level > before.mastery.level) setEvolution({ card: after.card, mastery: after.mastery, from: before.mastery.level, key: Date.now() });
        } else await reviewCard(current.card.id, g, today, ladder);
        const remembered = g !== "again";
        const nextStreak = remembered ? streak + 1 : 0;
        setStreak(nextStreak);
        setMood({ kind: remembered ? "happy" : "oops", key: ++moodKey.current });
        if (!gaveUp) requestAnimationFrame(() => (remembered ? fx.success(document.querySelector("[data-fx-answer]"), null, nextStreak) : fx.error(document.querySelector("[data-fx-answer]"))));
      } finally {
        setBusy(false);
      }
    },
    [current, busy, today, ladder, streak],
  );

  /** Check a typed word (or give up): recorded as a recall answer, the same evidence a training answer is. */
  const checkTest = useCallback(
    async (gaveUp: boolean) => {
      if (!current || current.kind !== "vocabulary" || busy || verdict) return;
      setBusy(true);
      try {
        const card = current.item;
        const ok = !gaveUp && checkWord(card, answer);
        // Another word that fits (Kai, 2026-12-08): right, but not the card's word. Nothing is recorded, so the
        // card neither moves up nor down.
        if (!gaveUp && !ok && isSynonymAnswer(card, answer)) {
          setVerdict("synonym");
          setRevealed(true);
          const nextStreak = streak + 1;
          setStreak(nextStreak);
          setMood({ kind: "happy", key: ++moodKey.current });
          requestAnimationFrame(() => fx.success(document.getElementById("word-answer"), null, nextStreak));
          return;
        }
        const before = await savedMastery(card.id);
        await recordCardAttempt({
          cardId: card.id,
          languageId: card.languageId,
          date: today,
          activityType: "delayed_review",
          skill: "recall",
          isCorrect: ok,
          hintUsed: false,
          answerRevealed: gaveUp,
          questionId: `review:${card.id}`,
          answer: answer.trim().slice(0, 200) || undefined,
        });
        const after = await savedMastery(card.id);
        if (before && after && after.mastery.level > before.mastery.level) setEvolution({ card: after.card, mastery: after.mastery, from: before.mastery.level, key: Date.now() });
        setVerdict(gaveUp ? "revealed" : ok ? "right" : "wrong");
        setRevealed(true);
        const nextStreak = ok ? streak + 1 : 0;
        setStreak(nextStreak);
        setMood({ kind: ok ? "happy" : "oops", key: ++moodKey.current });
        // Showing the answer isn't a wrong answer, so it plays nothing.
        if (!gaveUp) requestAnimationFrame(() => (ok ? fx.success(document.getElementById("word-answer"), null, nextStreak) : fx.error(document.getElementById("word-answer"))));
      } finally {
        setBusy(false);
      }
    },
    [current, busy, verdict, answer, today, streak],
  );

  /**
   * Check a passage. Each gap is an answer about its own card (P10): the reviewed card's gap is its delayed
   * review; the other gaps count as in training. Another word that fits is right and records nothing.
   */
  const checkPassage = useCallback(
    async (picks: string[], gaveUp = false) => {
      const passage = passageQ?.passage;
      if (!current || current.kind !== "vocabulary" || !passage || busy || verdict) return;
      setBusy(true);
      try {
        const card = current.item;
        const verdicts = gradePassage(passage, picks, false, gaveUp);
        const before = await savedMastery(card.id);
        const results = passageResults(passage, verdicts);
        for (const r of results) {
          const i = r.index;
          const gap = passage.gaps[i];
          if (r.verdict === "synonym") continue;
          const mine = gap.cardId === card.id;
          await recordCardAttempt({
            cardId: gap.cardId,
            languageId: card.languageId,
            date: today,
            activityType: mine ? "delayed_review" : gap.activity,
            skill: mine ? "recall" : gap.skill,
            isCorrect: r.verdict === "correct",
            hintUsed: false,
            answerRevealed: gaveUp,
            questionId: mine ? `review:${card.id}` : card.languageId === "lang-en" ? `train-${gap.cardId}-sm` : `jv:context-type:${jaKeyOf(gap.cardId)}`,
            answer: picks[i]?.trim().slice(0, 200) || undefined,
          });
        }
        const after = await savedMastery(card.id);
        if (before && after && after.mastery.level > before.mastery.level) setEvolution({ card: after.card, mastery: after.mastery, from: before.mastery.level, key: Date.now() });
        // The verdict is the whole passage's (Kai, 2026-12-09): every gap, not only this card's.
        const allOk = verdicts.every((v) => v === "correct" || v === "synonym");
        const shown = gaveUp ? "revealed" : allOk ? (verdicts.includes("synonym") ? "synonym" : "right") : "wrong";
        const ok = shown === "right" || shown === "synonym";
        const many = passage.gaps.length > 1;
        const label = (i: number) => (many ? `(${i + 1}) ${passage.gaps[i].answer}` : passage.gaps[i].answer);
        const pick = (want: (v: AnswerVerdict) => boolean) => passage.gaps.flatMap((_, i) => (want(verdicts[i]) ? [label(i)] : []));
        setPassageResult({ picks, verdicts, missed: pick((v) => v !== "correct" && v !== "synonym"), also: pick((v) => v === "synonym"),
          all: pick(() => true),
          // Practise the first missed word (this card's if it was missed).
          retype: (passage.gaps.find((g, i) => g.cardId === card.id && verdicts[i] !== "correct" && verdicts[i] !== "synonym") ?? passage.gaps.find((_, i) => verdicts[i] !== "correct" && verdicts[i] !== "synonym"))?.answer ?? card.word,
        });
        setVerdict(shown);
        setRevealed(true);
        const nextStreak = ok ? streak + 1 : 0;
        setStreak(nextStreak);
        setMood({ kind: ok ? "happy" : "oops", key: ++moodKey.current });
        if (!gaveUp) requestAnimationFrame(() => (ok ? fx.success(document.querySelector("[data-fx-answer]"), null, nextStreak) : fx.error(document.querySelector("[data-fx-answer]"))));
      } finally {
        setBusy(false);
      }
    },
    [current, passageQ, busy, verdict, today, streak],
  );

  const nextAfterTest = useCallback(() => {
    if (!current) return;
    setPassageResult(null);
    setMistakeSaved(false);
    setReviewed((r) => [...r, current]);
    setIndex((i) => i + 1);
    setRevealed(false);
    setAnswer("");
    setVerdict(null);
  }, [current]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.tagName === "SELECT") return;
      if (!current || bookQuiz) return;
      if ((test || passageQ) && revealed && e.key === "Enter") {
        e.preventDefault();
        nextAfterTest();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, revealed, test, passageQ, nextAfterTest, bookQuiz]);

  if (finished || !current) {
    const minutes = Math.round(timer.activeMs / 6_000) / 10;
    return (
      <Card className="mx-auto max-w-xl py-10 text-center">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
          <Check className="size-6" aria-hidden />
        </div>
        <h2 className="text-xl font-semibold">{timeUp ? L.review.timeUp : L.review.doneTitle}</h2>
        {evolution && <CardEvolution key={evolution.key} card={evolution.card} mastery={evolution.mastery} from={evolution.from} className="mx-auto max-w-sm text-left" />}
        <p className="mt-1 text-sm text-muted">{fmt(L.review.doneBody, { n: reviewed.length })}</p>
        {short && timeUp && <p className="mt-1 text-sm text-muted">{L.evidence.quickDone}</p>}
        {minutes > 0 && (
          <p className="mt-2 text-sm text-success" role="status">
            {fmt(L.review.timedLogged, { n: minutes })}
          </p>
        )}
        {/* The next step: today's bounty, or "done for today" with what comes due tomorrow. */}
        <TodayNext
          secondary={
            <Button variant="secondary" onClick={onExit}>
              {L.review.backToReview}
            </Button>
          }
        />
      </Card>
    );
  }


  async function addMistake(typed: string) {
    if (!current || current.kind !== "unit" || !typed.trim()) return;
    await saveMistake(
      {
        languageId: current.item.languageId,
        context: "recall",
        original: typed.trim().slice(0, 5000),
        correction: current.item.content ?? "",
        category: mistakeCat,
        materialId: current.item.materialId,
        learningUnitId: current.item.id,
      },
      today,
    );
    setMistakeSaved(true);
  }

  // The verdict, the word and "Next" after a word test: the same for the one-sentence test and the passage.
  const testResult =
    current.kind === "vocabulary" ? (
                <>
                  <div className="mt-3">
                    <CatVerdict tone={verdict === "right" ? "correct" : verdict === "synonym" ? "assisted" : (verdict ?? "wrong")}>
                      {verdict === "right"
                        ? WORD_QUIZ.correct
                        : passageResult
                          ? fmt(verdict === "revealed" ? WORD_QUIZ.passageRevealed : verdict === "synonym" ? WORD_QUIZ.passageSynonym : WORD_QUIZ.passageWrong, {
                              a: (verdict === "revealed" ? passageResult.all : verdict === "synonym" ? passageResult.also : passageResult.missed).join(", "),
                            })
                          : fmt(verdict === "revealed" ? WORD_QUIZ.revealed : verdict === "synonym" ? WORD_QUIZ.synonym : WORD_QUIZ.wrong, { a: current.item.word })}
                    </CatVerdict>
                  </div>
                  {/* Missed or shown: type the word right once, straight away (practice only, not recorded). */}
                  {verdict !== "right" && verdict !== "synonym" && <RetypeDrill key={current.card.id} target={passageResult?.retype ?? current.item.word} lang={lang?.code} onDone={nextAfterTest} />}
                  <div className="mt-4 border-t border-border pt-4">
                    <p className="flex items-center gap-1 text-2xl font-semibold" lang={lang?.code}>
                      <span className="min-w-0 break-words">
                        {current.item.word}
                        {current.item.pronunciation && current.item.pronunciation !== current.item.word && <span className="ml-2 text-base font-normal text-muted">{current.item.pronunciation}</span>}
                      </span>
                      <LangSay text={current.item.word} lang={lang?.code} label={WORD_QUIZ.listen} />
                    </p>
                    {current.item.exampleSentence && (
                      <p className="mt-1 flex items-start gap-2 text-sm text-muted" lang={lang?.code}>
                        <span className="min-w-0 flex-1">{current.item.exampleSentence}</span>
                        <LangSay text={current.item.exampleSentence} lang={lang?.code} label={WORD_QUIZ.listen} />
                      </p>
                    )}
                  </div>
                  <Button type="submit" variant="primary" className="mt-5 w-full">
                    {WORD_QUIZ.next}
                  </Button>
                  <ReportButton key={`${current.card.id}-report`} className="mt-2" text={test?.sentence ?? test?.cue ?? current.item.word} context={`Card: ${current.item.word} · review`} />
                </>
    ) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span className="tabular-nums">{fmt(L.review.progress, { done: index + 1, total: items.length })}</span>
        {timeLeft !== null && (
          <span className="flex items-center gap-1 tabular-nums font-medium text-text" aria-live="polite">
            <Timer className="size-4" aria-hidden />
            {fmt(L.review.timeLeft, { time: `${Math.floor(timeLeft / 60000)}:${String(Math.floor((timeLeft % 60000) / 1000)).padStart(2, "0")}` })}
          </span>
        )}
        <Button size="sm" variant="ghost" onClick={onExit}>
          {L.common.close}
        </Button>
      </div>
      <ProgressBar value={index} max={items.length} label={L.review.title} className="mb-4" />
      <QuestHud mood={mood} streak={streak} />
      <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />
      {evolution && <CardEvolution key={evolution.key} card={evolution.card} mastery={evolution.mastery} from={evolution.from} className="mb-4" />}

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          <LanguageDot color={lang?.color ?? "#94a3b8"} />
          <span className="font-medium">{lang?.name}</span>
          <Badge>{L.itemTypes[current.kind]}</Badge>
          {current.kind === "unit" && (
            <span className="text-muted">
              {current.materialTitle} {current.item.title}
            </span>
          )}
        </div>

        {passageQ?.passage && current.kind === "vocabulary" ? (
          <div lang="en">
            <p className="text-sm text-muted">{WORD_QUIZ.passagePrompt}</p>
            <PassageCloze
              key={current.card.id}
              passage={passageQ.passage}
              result={passageResult}
              onCheck={(p, gaveUp) => void checkPassage(p, gaveUp)}
              labels={{ check: WORD_QUIZ.check, reveal: WORD_QUIZ.giveUp, answer: WORD_QUIZ.answerLabel, also: WORD_QUIZ.passageAlso }}
              lang={current.item.languageId === "lang-ja" ? "ja" : "en"}
            />
            {revealed && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  nextAfterTest();
                }}
              >
                {testResult}
              </form>
            )}
          </div>
        ) : test && current.kind === "vocabulary" ? (
          <div lang="en">
            <p className="text-sm text-muted">{WORD_QUIZ.prompt}</p>
            {test.cue && (
              <p className="mt-2 flex items-start gap-2 text-xl font-medium break-words">
                <span className="min-w-0 flex-1">
                  <span className="sr-only">{WORD_QUIZ.meaning}: </span>
                  {[current.item.partOfSpeech, test.cue].filter(Boolean).join(" · ")}
                </span>
                {/* The cue is in English (never a Chinese gloss), so it can be heard too. */}
                {current.item.languageId === "lang-en" && <LangSay text={test.cue} lang="en" label={WORD_QUIZ.listen} />}
              </p>
            )}
            {test.sentence && (
              <p className="mt-2 flex items-start gap-2 text-text/85 italic" lang={lang?.code}>
                <span className="min-w-0 flex-1 break-words">
                  <span className="sr-only">{WORD_QUIZ.sentence}: </span>
                  {test.sentence}
                </span>
                <LangSay text={test.sentence} lang={lang?.code} label={WORD_QUIZ.listen} />
              </p>
            )}
            <form
              className="mt-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (revealed) nextAfterTest();
                else if (answer.trim()) void checkTest(false);
              }}
            >
              <label htmlFor="word-answer" className="mb-1.5 block text-sm font-medium">
                {WORD_QUIZ.answerLabel}
              </label>
              <input
                id="word-answer"
                lang={lang?.code}
                className={`${inputClass} ${verdict === "right" || verdict === "synonym" ? "border-success" : verdict ? "border-error" : ""}`}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                readOnly={revealed}
                autoFocus
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              {!revealed ? (
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => void checkTest(true)}>
                    <Eye className="size-4" aria-hidden />
                    {WORD_QUIZ.giveUp}
                  </Button>
                  <Button type="submit" variant="primary" disabled={busy || !answer.trim()}>
                    {WORD_QUIZ.check}
                  </Button>
                </div>
              ) : (
                testResult
              )}
            </form>
          </div>
        ) : bookQuiz && current.kind === "unit" ? (
          <SentenceQuiz key={current.card.id} unit={current.item} today={today} ladder={ladder} onNext={nextAfterTest} />
        ) : vocabCard && !pool ? null : (
          // Everything else is typed too, and the answer sets the grade: no self-rating (Kai, 2026-12-10).
          <TypedReview
            key={current.card.id}
            item={current}
            langCode={lang?.code}
            langName={lang?.name ?? ""}
            busy={busy}
            onGrade={saveTyped}
            onNext={nextAfterTest}
            extra={
              current.kind === "unit"
                ? (typed) =>
                    typed.trim() ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {mistakeSaved ? (
                          <p className="text-sm text-success" role="status">
                            {L.review.mistakeAdded}
                          </p>
                        ) : (
                          <>
                            <Select
                              ariaLabel={L.common.category}
                              value={mistakeCat}
                              onChange={setMistakeCat}
                              className="h-9 w-auto"
                              options={MISTAKE_CATEGORIES.map((c) => ({ value: c, label: L.mistakeCategories[c] }))}
                            />
                            <Button size="sm" variant="secondary" onClick={() => void addMistake(typed)}>
                              {L.review.addToMistakes}
                            </Button>
                          </>
                        )}
                      </div>
                    ) : null
                : undefined
            }
          />
        )}
      </Card>
    </div>
  );
}

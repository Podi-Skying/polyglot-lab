"use client";

import { isJapanesePromptUnit } from "@/lib/japanese/bookSentences";
import { SentenceQuiz } from "@/components/review/SentenceQuiz";
import { LangSay } from "@/components/game/SayButton";
import { glossOf } from "@/lib/cards/gloss";
import { dictionaryExampleOf, gradePassage, passageResults, reviewPassage, type TrainingQuestion } from "@/lib/cards/training";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PassageCloze } from "@/components/learning/PassageCloze";
import type { AnswerVerdict } from "@/lib/cards/answer";
import { jaPassage } from "@/lib/japanese/passage";
import { jaKeyOf } from "@/data/japaneseVocab";
import { Check, Eye, Timer } from "lucide-react";
import { REVIEW_GRADES, type Language, type ReviewGrade } from "@/types";
import { Badge, Button, Card, LanguageDot, ProgressBar, Select, inputClass, textareaClass } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import type { ReviewItem } from "@/lib/review/queue";
import { previewIntervals } from "@/lib/scheduling/srs";
import { recordRecall, reviewCard, saveMistake } from "@/lib/db/learning";
import { methodForReview } from "@/lib/evidence/tasks";
import { scoreRecall } from "@/lib/evidence/recall";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { RecallFeedback } from "@/components/learning/RecallFeedback";
import { QuestHud, type Mood } from "@/components/learning/QuestHud";
import { fx } from "@/lib/fx";
import { sfx } from "@/lib/sfx";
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
import { WordStudyPanel } from "@/components/learning/WordStudyPanel";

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
  const score = revealed && current?.kind === "unit" && answer.trim() && current.item.content ? scoreRecall(answer, current.item.content) : null;

  const grade = useCallback(
    async (g: ReviewGrade) => {
      if (!current || busy) return;
      setBusy(true);
      try {
        if (current.kind === "unit") await recordRecall(current.item, answer, g, today, ladder);
        else {
          const vocabId = current.card.itemType === "vocabulary" ? current.card.itemId : null;
          const before = vocabId ? await savedMastery(vocabId) : null;
          await reviewCard(current.card.id, g, today, ladder);
          // Only when the saved review, replayed, puts the card on a higher Box.
          const after = vocabId ? await savedMastery(vocabId) : null;
          if (before && after && after.mastery.level > before.mastery.level) setEvolution({ card: after.card, mastery: after.mastery, from: before.mastery.level, key: Date.now() });
        }
        // A self-rated card: "again" ends the streak quietly; any other grade is a card remembered.
        const remembered = g !== "again";
        const nextStreak = remembered ? streak + 1 : 0;
        setStreak(nextStreak);
        setMood({ kind: remembered ? "happy" : "oops", key: ++moodKey.current });
        if (remembered) sfx.correct(nextStreak);
        setReviewed((r) => [...r, current]);
        setIndex((i) => i + 1);
        setRevealed(false);
        setAnswer("");
        setMistakeSaved(false);
      } finally {
        setBusy(false);
      }
    },
    [current, busy, answer, today, ladder, streak],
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
      if (test || passageQ) {
        if (revealed && e.key === "Enter") {
          e.preventDefault();
          nextAfterTest();
        }
        return;
      }
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        grade(REVIEW_GRADES[Number(e.key) - 1]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, revealed, grade, test, passageQ, nextAfterTest, bookQuiz]);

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

  const intervals = previewIntervals(current.card, ladder);
  const label = (d: number) => (d === 0 ? L.common.today : fmt(L.common.inDays, { n: d }));

  async function addMistake() {
    if (!current || current.kind !== "unit" || !answer.trim()) return;
    await saveMistake(
      {
        languageId: current.item.languageId,
        context: "recall",
        original: answer.trim().slice(0, 5000),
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
        ) : (
          <Front item={current} langName={lang?.name ?? ""} langCode={lang?.code} />
        )}

        {current.kind === "unit" && !bookQuiz && (
          <div className="mt-4">
            <label htmlFor="recall" className="mb-1.5 block text-sm font-medium">
              {L.review.typeAnswer}
            </label>
            <textarea
              id="recall"
              lang={lang?.code}
              className={textareaClass}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              readOnly={revealed}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        )}

        {test || passageQ || bookQuiz || (vocabCard && !pool) ? null : !revealed ? (
          <Button variant="primary" className="mt-5 w-full" onClick={() => setRevealed(true)}>
            <Eye className="size-4" aria-hidden />
            {L.review.showAnswer}
          </Button>
        ) : (
          <>
            <div className="mt-5 border-t border-border pt-5">
              <Back item={current} langCode={lang?.code} />
              {current.kind === "unit" && (
                <>
                  {score && <RecallFeedback score={score} />}
                  {answer.trim() && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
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
                          <Button size="sm" variant="secondary" onClick={addMistake}>
                            {L.review.addToMistakes}
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <p className="mt-5 text-xs font-medium">{L.evidence.selfRating}</p>
            {current.kind === "vocabulary" && <p className="mt-1 text-xs text-muted">{L.review.selfNoLevel}</p>}
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REVIEW_GRADES.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  disabled={busy}
                  onClick={() => grade(g)}
                  title={L.gradeHelp[g]}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-2 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                    g === "again"
                      ? "border-error/40 text-error hover:bg-error/10"
                      : g === "hard"
                        ? "border-warning/40 text-warning hover:bg-warning/10"
                        : g === "good"
                          ? "border-primary/40 text-primary hover:bg-primary/10"
                          : "border-success/40 text-success hover:bg-success/10"
                  }`}
                >
                  <span>
                    <span className="mr-1 hidden text-xs opacity-60 sm:inline">{i + 1}</span>
                    {L.grades[g]}
                  </span>
                  <span className="text-xs font-normal opacity-80">{label(intervals[g])}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>
      {!test && !passageQ && !bookQuiz && <p className="mt-3 hidden text-center text-xs text-muted sm:block">{L.review.keyboard}</p>}
    </div>
  );
}

function Front({ item, langName, langCode }: { item: ReviewItem; langName: string; langCode?: string }) {
  const { t } = useI18n();
  const L = t.learn;
  switch (item.kind) {
    case "chunk":
      return (
        <p className="flex items-center gap-2 text-2xl font-semibold" lang={langCode}>
          <span className="min-w-0 break-words">{item.item.expression}</span>
          <LangSay text={item.item.expression} lang={langCode} />
        </p>
      );
    case "vocabulary":
      return (
        <p className="flex items-center gap-2 text-3xl font-semibold" lang={langCode}>
          <span className="min-w-0 break-words">{item.item.word}</span>
          <LangSay text={item.item.word} lang={langCode} />
        </p>
      );
    case "unit":
      return (
        <>
          <p className="mb-2 text-xs text-muted">{fmt(L.review.recallPrompt, { lang: langName })}</p>
          <p className="text-xl leading-relaxed font-medium break-words">{item.item.prompt}</p>
        </>
      );
    case "mistake":
      return (
        <>
          <p className="mb-2 text-xs text-muted">{L.review.fixMistake}</p>
          <p className="text-xl break-words">{item.item.original}</p>
        </>
      );
  }
}

function Back({ item, langCode }: { item: ReviewItem; langCode?: string }) {
  const { t } = useI18n();
  const L = t.learn;
  const row = (label: string, value?: string, say = false) =>
    value ? (
      <div className="mt-2">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="flex items-start gap-2">
          <span className="min-w-0 flex-1 break-words">{value}</span>
          {say && <LangSay text={value} lang={langCode} />}
        </dd>
      </div>
    ) : null;
  switch (item.kind) {
    case "chunk":
      return (
        <dl>
          <p className="text-lg font-medium">{item.item.translation}</p>
          {item.item.examples.slice(0, 3).map((ex) => (
            <p key={ex} className="mt-1 flex items-start gap-2 text-sm italic text-muted" lang={langCode}>
              <span className="min-w-0 flex-1">{ex}</span>
              <LangSay text={ex} lang={langCode} />
            </p>
          ))}
          {row(L.library.usageNotes, item.item.usageNotes)}
        </dl>
      );
    case "vocabulary":
      // English words are reviewed in English: the definition, never a Chinese translation.
      if (item.item.languageId === "lang-en")
        return (
          <dl lang="en">
            <p className="flex items-start gap-2 text-lg font-medium">
              <span className="min-w-0 flex-1">{[item.item.partOfSpeech, glossOf(item.item)].filter(Boolean).join(" · ") || item.item.word}</span>
              {glossOf(item.item) && <LangSay text={glossOf(item.item)} lang="en" />}
            </p>
            {row("Pronunciation", item.item.pronunciation)}
            {row("Example", item.item.exampleSentence ?? dictionaryExampleOf(item.item), true)}
            {row("Synonyms", item.item.dictionary?.synonyms?.join(" · "))}
            <WordStudyPanel word={item.item.word} pos={item.item.partOfSpeech} own={item.item.collocations} className="mt-3" />
          </dl>
        );
      return (
        <dl>
          <p className="text-lg font-medium">{[item.item.partOfSpeech, item.item.translation].filter(Boolean).join(" · ")}</p>
          {row(L.review.pronunciation, item.item.pronunciation)}
          {item.item.exampleSentence && (
            <div className="mt-2">
              <dt className="text-xs text-muted">{L.review.example}</dt>
              <dd className="flex items-start gap-2">
                <span className="min-w-0 flex-1 break-words">
                  <span lang={langCode}>{item.item.exampleSentence}</span>
                  {item.item.exampleTranslation && <span className="text-muted"> — {item.item.exampleTranslation}</span>}
                </span>
                <LangSay text={item.item.exampleSentence} lang={langCode} />
              </dd>
            </div>
          )}
          {row(L.review.mnemonic, item.item.mnemonic)}
        </dl>
      );
    case "unit":
      return (
        <dl>
          <dt className="text-xs text-muted">{L.review.reference}</dt>
          <dd className="flex items-start gap-2 text-lg font-medium" lang={langCode}>
            <span className="min-w-0 flex-1 break-words">{item.item.content}</span>
            <LangSay text={item.item.content} lang={langCode} />
          </dd>
          {row(L.unit.pattern, item.item.pattern, true)}
          {row(L.unit.grammarNotes, item.item.grammarNotes)}
        </dl>
      );
    case "mistake":
      return (
        <dl>
          <p className="flex items-start gap-2 text-lg font-medium text-success" lang={langCode}>
            <span className="min-w-0 flex-1 break-words">{item.item.correction}</span>
            <LangSay text={item.item.correction} lang={langCode} />
          </p>
          {row(L.review.explanation, item.item.explanation)}
        </dl>
      );
  }
}

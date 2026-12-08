"use client";

import { useSpeechTarget } from "@/lib/speech/check";
import { Loading } from "@/components/ui/Loading";
import { Select } from "@/components/ui";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Lightbulb, Volume2, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import type { MasteryLevel, Vocabulary } from "@/types";
import { PLACEMENT_ROUND, TRAINING_ROUND } from "@/data/realms";
import { checkAnswer, fillBlank, type AnswerVerdict } from "@/lib/cards/answer";
import { definitionOf, gapSentence, passageQuestion, pickTrainingCards, QUESTION_TYPES, trainingQuestion, typeOfQuestionId, type TrainingQuestion } from "@/lib/cards/training";
import { isClean } from "@/lib/cards/mastery";
import { recordCardAttempt } from "@/lib/db/cards";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { QuestHud, useQuestStreak } from "@/components/learning/QuestHud";
import { REGIONS, bossById, sinById, themeById } from "@/data/realms";
import { regionState } from "@/lib/cards/region";
import { useNames } from "@/lib/names";
import { RealmFrame, StageLabel, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";
import { useSpeech } from "@/hooks/useSpeech";
import { useWordAudio } from "@/hooks/useWordAudio";
import { enrichCard, enrichCards, needsLookup } from "@/lib/dictionary/enrich";
import { Pronounce } from "@/components/game/Pronounce";
import { LangSay, SayButton } from "@/components/game/SayButton";
import { CardEvolution } from "@/components/fx/CardEvolution";
import { fx } from "@/lib/fx";
import { RewardChest } from "@/components/fx/RewardChest";
import { useFxText } from "@/components/fx/text";
import { computeExp } from "@/lib/game/progress";
import { CatVerdict } from "@/components/learning/CatVerdict";
import { WordStudyPanel } from "@/components/learning/WordStudyPanel";
import { RetypeDrill } from "@/components/learning/RetypeDrill";
import { MnemonicField } from "@/components/learning/Mnemonic";
import { ReportButton } from "@/components/learning/ReportButton";
import { FixIntro, RoundReport, TodayNext, type ReportRow } from "@/components/learning/RoundReport";

export default function TrainPage() {
  return (
    <Suspense>
      <Training />
    </Suspense>
  );
}

/** A missed answer in the round's main part: the right sentence or word, and why. */
type Miss = { cardId: string; key: string; text: string; note?: string; type?: TrainingQuestion["type"] };

/** The question's sentence with the right answer in place, or the answer itself. */
function missOf(q: TrainingQuestion, card: Vocabulary): Miss {
  const fill = q.type === "collocation" || q.type === "phrasal-particle" ? (q.options?.find((o) => o.key === q.answerKey)?.label ?? q.answerText) : card.word;
  // A sentence with a gap gets the answer in it; one with a marked mistake gets the mistake replaced.
  const gapLine = q.dialogue?.find((l) => l.text.includes("______"))?.text;
  const text = gapLine
    ? fillBlank(gapLine, fill)
    : !q.sentence
    ? q.answerText
    : q.sentence.includes("______")
      ? fillBlank(q.sentence, fill)
      : q.highlight && q.highlight !== card.word && q.sentence.includes(q.highlight)
        ? q.sentence.replace(q.highlight, q.answerText)
        : q.sentence;
  const note = q.explain ?? (text !== q.answerText ? `→ ${q.answerText}` : definitionOf(card));
  return { cardId: card.id, key: q.id, text, note, type: q.type };
}

type Feedback = { verdict: "correct" | "assisted" | "synonym" | "typo" | "wrong" | "revealed"; word: string; picked?: string; levelBefore?: MasteryLevel; cardId?: string; gaps?: AnswerVerdict[] };

function Training() {
  const { t } = useI18n();
  const G = t.learn.game;
  const params = useSearchParams();
  const themeId = params.get("theme");
  // Training inside a sin's land happens in front of its painted scene.
  const scene = themeId && sinById(themeId) ? `scene-${themeId}` : undefined;
  const cardParam = params.get("card");
  // ?ids=a,b,c: the cards just found by Discovery, trained together.
  const idsParam = params.get("ids");
  // ?retest=1: a round of imported cards waiting for their re-test.
  const retest = params.get("retest") === "1";
  const { data, today, dueIds } = useGameData();
  const { canSpeak } = useSpeech();

  // The round is fixed when it starts, so live updates don't reshuffle the questions mid-way.
  // `main` is how many questions the round started with; the fix-up pass is added after them once.
  const [round, setRound] = useState<{ questions: TrainingQuestion[]; main: number; fixAdded: boolean; pool: Vocabulary[]; startStages: Map<string, MasteryLevel>; startedAt: string; gateWasOpen: boolean | null } | null>(null);
  // What the main part missed, for the report and the fix-up pass; and whether the fix-up intro shows.
  const [misses, setMisses] = useState<Miss[]>([]);
  const [fixIntro, setFixIntro] = useState(false);
  const N = useNames();
  // The boss gate of this round's region, read from the same rule the world map uses. null when the
  // round isn't in a region with a boss (sin lands have no boss yet), so no unlock can be claimed.
  const region = themeId ? REGIONS.find((r) => r.available && r.themeId === themeId && r.bossId) : undefined;
  const regionTheme = region ? themeById(region.themeId!) : undefined;
  const regionBoss = region ? bossById(region.bossId!) : undefined;
  const gateNow = data && regionTheme && regionBoss ? regionState(regionTheme, regionBoss, data, dueIds, today) : null;
  const [roundKey, setRoundKey] = useState(0);
  const built = useRef(-1);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [score, setScore] = useState(0);
  // Right answers in a row this round, and the cat's reaction to the last one: display only.
  const quest = useQuestStreak();
  const startedAt = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);
  const FX = useFxText();

  useEffect(() => {
    if (!data || built.current === roundKey) return;
    built.current = roundKey;
    // Training is the English world: English cards only, asked in English.
    const englishCards = data.vocabulary.filter((v) => v.languageId === "lang-en");
    const ids = idsParam ? new Set(idsParam.split(",")) : null;
    const pool = cardParam
      ? englishCards.filter((v) => v.id === cardParam)
      : ids
        ? englishCards.filter((v) => ids.has(v.id))
        : themeId
          ? englishCards.filter((v) => v.themeIds?.includes(themeId))
          : // The base's training ground: every card, except imported ones still waiting for their
            // re-test, which have their own round on their sin island.
            englishCards.filter((v) => !data.mastery.get(v.id)?.needsPlacement);
    const source = retest ? pool.filter((v) => data.mastery.get(v.id)?.needsPlacement) : pool;
    const picked = pickTrainingCards(source, data.mastery, cardParam ? 1 : retest ? PLACEMENT_ROUND : TRAINING_ROUND, dueIds);
    const distractorPool = themeId && !ids ? pool : englishCards;
    // Look the round's cards up in the dictionary first (definitions and synonyms for the question types),
    // waiting at most a moment; the next cards in line are looked up quietly for later rounds.
    const ahead = pickTrainingCards(source, data.mastery, 30, dueIds);
    const lookups = Promise.all(picked.map((c) => enrichCard(c).then((x) => x ?? c, () => c)));
    const timeout = new Promise<Vocabulary[]>((r) => setTimeout(() => r(picked), picked.some(needsLookup) ? 2500 : 0));
    void Promise.race([lookups, timeout]).then((cards) => {
      if (built.current !== roundKey) return;
      void enrichCards(ahead);
      buildRound(cards, distractorPool);
    });
    // buildRound reads the same render's values as this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, roundKey, cardParam, idsParam, themeId, retest, dueIds, canSpeak, today]);

  const buildRound = (cards: Vocabulary[], distractorPool: Vocabulary[]) => {
    if (!data) return;
    const englishCards = data.vocabulary.filter((v) => v.languageId === "lang-en");
    const used: TrainingQuestion["type"][] = [];
    // A card already a gap in an earlier passage of this round isn't asked again on its own.
    const covered = new Set<string>();
    const questions = cards.flatMap((c) => {
      if (covered.has(c.id)) return [];
      const m = data.mastery.get(c.id);
      const mine = data.cardAttempts.filter((a) => a.cardId === c.id);
      const lastClean = mine.filter((a) => a.skill === "recall" && isClean(a)).at(-1);
      const q = trainingQuestion(c, m, distractorPool.length >= 4 ? distractorPool : englishCards, {
        canSpeak,
        delayed: !!lastClean && lastClean.date < today,
        // Not the same way twice in a row for one card, and a mix of ways across the round.
        avoid: typeOfQuestionId(mine.at(-1)?.questionId, c.id),
        used,
        mastery: data.mastery,
      });
      used.push(q.type);
      for (const gap of q.passage?.gaps ?? []) covered.add(gap.cardId);
      return [q];
    });
    // A full round ends with a short passage that brings several of its words back together.
    const passage = !cardParam && !retest && cards.length >= 4 ? passageQuestion(cards, Math.random, { all: englishCards, mastery: data.mastery }) : null;
    if (passage) questions.push(passage);
    setRound({ questions, main: questions.length, fixAdded: false, pool: distractorPool.length >= 4 ? distractorPool : englishCards, startStages: new Map(cards.map((c) => [c.id, data.mastery.get(c.id)?.level ?? 1])), startedAt: new Date().toISOString(), gateWasOpen: gateNow ? gateNow.gate.open : null });
    setIndex(0);
    setScore(0);
    setMisses([]);
    setFixIntro(false);
    quest.reset();
    setFeedback(null);
    setAnswer("");
    setHint(false);
    startedAt.current = Date.now();
  };

  const q = round?.questions[index];
  const card = q && data?.vocabulary.find((v) => v.id === q.cardId);
  const word = useWordAudio(card);
  const listenRef = useSpeechTarget<HTMLButtonElement>(q?.speak, card?.languageId === "lang-ja" ? "ja" : "en");
  const wordRef = useSpeechTarget<HTMLButtonElement>(q?.word, card?.languageId === "lang-ja" ? "ja" : "en");
  const timer = useStudyTimer(card ? { languageId: card.languageId, method: "vocabulary" } : null, today, IDLE_AFTER_MS.flashcards);

  useEffect(() => {
    if (q?.kind === "type" && !feedback) inputRef.current?.focus();
    if (q?.speak && !feedback) word.play(q.speak, true);
    // Only when the question changes: replaying on every render would repeat the word.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, feedback]);

  if (!data || !round) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  if (round.questions.length === 0)
    return (
      <RealmFrame scene={scene}>
        <h1 className="text-2xl font-semibold">{G.trainingTitle}</h1>
        <p className="mt-3 text-sm text-muted">{G.nothingToTrain}</p>
        <Link href="/" className={`${realmPrimary} mt-5`}>
          {G.goWorld}
        </Link>
      </RealmFrame>
    );

  const done = index >= round.questions.length;

  const fixing = index >= round.main;
  const submit = async (value: string, revealed = false) => {
    if (!q || !card || feedback) return;
    const levelBefore = data.mastery.get(card.id)?.level ?? 1;
    const verdict = revealed ? "wrong" : q.kind === "choose" || q.kind === "order" ? (value === q.answerKey ? "correct" : "wrong") : checkAnswer(value, q.accepted, q.synonyms);
    const isCorrect = verdict === "correct";
    // Another word that fits (Kai, 2026-12-08): right, so no miss, but not the card's word, so nothing is
    // recorded and the card neither moves up nor down.
    if (verdict === "synonym") {
      if (!fixing) setScore((s) => s + 1);
      setFeedback({ verdict: "synonym", word: q.answerText, levelBefore, cardId: card.id });
      const combo = react("synonym");
      requestAnimationFrame(() => playVerdict("synonym", combo));
      if (q.kind === "type") word.play(undefined, true);
      return;
    }
    await recordCardAttempt({
      cardId: q.cardId,
      languageId: card.languageId,
      date: today,
      activityType: q.activity,
      skill: q.skill,
      isCorrect,
      hintUsed: hint,
      answerRevealed: revealed,
      questionId: q.id,
      answer: q.kind === "choose" ? (q.options?.find((o) => o.key === value)?.label ?? value) : value,
      responseDurationMs: Date.now() - startedAt.current,
      ...(fixing ? { fixUp: true } : {}),
    });
    if (!fixing && isCorrect && !hint) setScore((s) => s + 1);
    if (!fixing && !(isCorrect && !hint)) setMisses((m) => [...m, missOf(q, card)]);
    const shown = revealed ? "revealed" : isCorrect ? (hint ? "assisted" : "correct") : verdict === "typo" ? "typo" : "wrong";
    setFeedback({ verdict: shown, word: q.answerText, picked: q.kind === "choose" || q.kind === "order" ? value : undefined, levelBefore: levelBefore, cardId: card.id });
    // The effect follows the graded, saved answer; it decides nothing.
    const combo = react(shown);
    requestAnimationFrame(() => playVerdict(shown, combo));
    if (q.kind === "type") word.play(undefined, true);
  };

  /**
   * Gold for a clean right answer, a calm crimson for a miss; a hinted answer only gets a soft glow.
   * Choosing "show answer" isn't a wrong answer, so it plays nothing: the answer simply appears.
   */
  const playVerdict = (verdict: Feedback["verdict"], combo = 1) => {
    if (verdict === "revealed") return;
    const answerEl = document.querySelector("[data-fx-answer]");
    const mark = document.querySelector("[data-fx-mark]");
    if (verdict === "correct") fx.success(answerEl, mark, combo);
    else if (verdict === "assisted" || verdict === "synonym") fx.success(answerEl);
    else fx.error(answerEl, mark);
  };

  const react = (verdict: Feedback["verdict"]) => quest.react(verdict === "typo" ? "wrong" : verdict === "synonym" ? "assisted" : verdict);

  /**
   * A passage (Summary Completion, typed; Passage Cloze, from a word box): each gap is an answer about its own
   * card. A gap filled with another word that fits is right but saves nothing, like a synonym.
   */
  const submitPassage = async (picks: string[], revealed = false) => {
    const passage = q?.passage;
    if (!q || !passage || feedback) return;
    const levelBefore = data.mastery.get(q.cardId)?.level ?? 1;
    const verdicts: AnswerVerdict[] = passage.gaps.map((gap, i) =>
      revealed ? "wrong" : q.bank ? (normalize(picks[i]) === normalize(gap.answer) ? "correct" : "wrong") : checkAnswer(picks[i] ?? "", [gap.answer], gap.alts),
    );
    for (const [i, gap] of passage.gaps.entries()) {
      const v = data.vocabulary.find((x) => x.id === gap.cardId);
      if (!v || verdicts[i] === "synonym") continue;
      await recordCardAttempt({
        cardId: gap.cardId,
        languageId: v.languageId,
        date: today,
        activityType: gap.activity,
        skill: gap.skill,
        isCorrect: verdicts[i] === "correct",
        hintUsed: false,
        answerRevealed: revealed,
        questionId: `train-${gap.cardId}-${QUESTION_TYPES[q.type].suffix}`,
        answer: picks[i] ?? "",
        responseDurationMs: Date.now() - startedAt.current,
        ...(fixing ? { fixUp: true } : {}),
      });
    }
    const allRight = verdicts.every((v) => v === "correct" || v === "synonym");
    if (allRight && !fixing) setScore((s) => s + 1);
    const missed = passage.gaps.flatMap((gap, i) => (verdicts[i] === "correct" || verdicts[i] === "synonym" ? [] : [{ cardId: gap.cardId, key: `${q.id}-${gap.cardId}`, text: gapSentence(q, i), note: `→ ${gap.answer}`, type: q.type }]));
    if (missed.length && !fixing) setMisses((m) => [...m, ...missed]);
    const shown = revealed ? "revealed" : allRight ? (verdicts.includes("synonym") ? "synonym" : "correct") : "wrong";
    setFeedback({ verdict: shown, word: passage.gaps.find((g, i) => verdicts[i] === "synonym")?.answer ?? "", picked: picks.join("|"), gaps: verdicts, levelBefore, cardId: q.cardId });
    const combo = react(shown);
    requestAnimationFrame(() => playVerdict(shown, combo));
  };

  const next = () => {
    // The main part is over and something was missed: add the fix-up pass, once, one new question per card.
    if (index + 1 === round.main && !round.fixAdded && misses.length > 0) {
      const fix = [...new Set(misses.map((x) => x.cardId))].flatMap((id) => {
        const c = data.vocabulary.find((v) => v.id === id);
        if (!c) return [];
        return [trainingQuestion(c, data.mastery.get(id), round.pool, { canSpeak, delayed: false, avoid: misses.find((x) => x.cardId === id)?.type, used: [] })];
      });
      if (fix.length) {
        setRound({ ...round, questions: [...round.questions, ...fix], fixAdded: true });
        setFixIntro(true);
      }
    }
    setIndex((i) => i + 1);
    setFeedback(null);
    setAnswer("");
    setHint(false);
    quest.settle();
    startedAt.current = Date.now();
  };

  if (done) {
    // One row per card of the round, from the answers saved since it started.
    const since = data.cardAttempts.filter((a) => a.attemptedAt >= round.startedAt);
    const rows: ReportRow[] = [...round.startStages].flatMap(([id, before]) => {
      const v = data.vocabulary.find((x) => x.id === id);
      const m = data.mastery.get(id);
      if (!v || !m) return [];
      const mine = since.filter((a) => a.cardId === id);
      const main = mine.filter((a) => !a.fixUp);
      const fixes = mine.filter((a) => a.fixUp);
      return [
        {
          id,
          title: v.word,
          clean: main.filter(isClean).length,
          total: main.length,
          before,
          after: m.level,
          nextDue: m.nextDue,
          lang: "en" as const,
          // The same sentence missed twice (a question and the passage) is listed once.
          missed: misses.filter((x, i, all) => x.cardId === id && all.findIndex((y) => y.cardId === id && y.text === x.text) === i).map(({ key, text, note }) => ({ key, text, note })),
          ...(fixes.length ? { fix: fixes.some(isClean) ? ("fixed" as const) : ("again" as const) } : {}),
        },
      ];
    });
    return (
      <RealmFrame scene={scene}>
        <div className="realm-rise mx-auto max-w-lg text-center">
          <h1 className="text-2xl font-semibold">{G.roundDone}</h1>
          <p className="mt-2 text-muted">{fmt(G.roundSummary, { c: score, n: round.main })}</p>
          {/* The round is a finished quest. Its EXP is what the saved answers earned: all answers minus those
              before the round, by the same rules as the home page (one award per card, skill and day). */}
          {(() => {
            const cardExp = (rows: typeof data.cardAttempts) => computeExp({ sessions: [], reviewLogs: [], activities: [], cardAttempts: rows }).total;
            const earned = cardExp(data.cardAttempts) - cardExp(data.cardAttempts.filter((a) => a.attemptedAt < round.startedAt));
            return (
              <div className="mt-5">
                <RewardChest
                  title={FX.rewardTitle}
                  rewards={[
                    { label: FX.rewardExp, value: `+${earned}` },
                    { label: FX.rewardQuest, value: `${G.roundDone} · ${FX.rewardDone}`, tone: "blue" },
                    // Unlocked only if this round itself opened the gate: closed when the round began, open now,
                    // and the boss not beaten before (so a re-opened gate never counts twice).
                    ...(round.gateWasOpen === false && gateNow?.gate.open && !gateNow.cleared && regionBoss
                      ? [{ label: FX.rewardUnlocked, value: `${G.nodes.gate} · ${N.boss(regionBoss)}`, tone: "violet" as const }]
                      : []),
                  ]}
                />
              </div>
            );
          })()}
          <RoundReport rows={rows} today={today} />
          {/* The next step is today's bounty (or "done for today"); another round is always one tap away. */}
          <TodayNext
            onSame={() => setRoundKey((k) => k + 1)}
            secondary={
              <>
                <button type="button" className={realmSecondary} onClick={() => setRoundKey((k) => k + 1)}>
                  {G.trainAgain}
                </button>
                <Link href="/" className={realmSecondary}>
                  {G.backWorld}
                </Link>
              </>
            }
          />
        </div>
      </RealmFrame>
    );
  }

  if (!q || !card) return null;
  if (fixIntro)
    return (
      <RealmFrame backdrop={false} scene={scene}>
        <section className="realm-rise mx-auto mt-6 max-w-lg rune-panel rounded-3xl p-5 sm:p-6">
          <FixIntro n={round.questions.length - round.main} onStart={() => setFixIntro(false)} />
        </section>
      </RealmFrame>
    );
  const mastery = data.mastery.get(card.id);
  const meta = QUESTION_TYPES[q.type];
  const title = q.instruction ?? meta.instruction;
  const listening = !!q.speak;
  // A missed typed answer gets a retype box under the verdict.
  const retype = q.kind === "type" && !!feedback && feedback.verdict !== "correct" && feedback.verdict !== "assisted" && feedback.verdict !== "synonym";
  const sayLang = card.languageId === "lang-ja" ? "ja" : "en";

  return (
    <RealmFrame backdrop={false} scene={scene}>
      <div className="mx-auto max-w-lg">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Link href="/" aria-label={G.backWorld} title={G.backWorld} className="-ml-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-white/5 hover:text-text">
              <X className="size-5" aria-hidden />
            </Link>
            <h1 className="text-sm font-normal">{G.trainingTitle}</h1>
          </span>
          <span className="tabular-nums">{fmt(G.trainingOf, { i: index + 1, n: round.questions.length })}</span>
        </div>
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={G.trainingTitle} aria-valuemin={0} aria-valuemax={round.questions.length} aria-valuenow={index}>
          <div className="h-full bg-[var(--primary)] transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(index / round.questions.length) * 100}%` }} />
        </div>
        <QuestHud mood={quest.mood} streak={quest.streak} resetKey={roundKey} />
        <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />

        <section key={q.id} className="realm-rise mt-3 rune-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-[var(--gold)]" lang="en">
              {meta.name}
            </p>
            {q.kind !== "passage" && <StageLabel level={mastery?.level ?? 1} placement={mastery?.needsPlacement} />}
          </div>
          <p className="mt-1 text-sm text-muted" lang="en">
            {title}
          </p>

          <div lang="en">
            {listening && (
              <button ref={listenRef} type="button" onClick={() => word.play(q.speak)} className={`${realmSecondary} mt-4 h-16 w-full text-lg`}>
                <Volume2 className="size-6" aria-hidden />
                {G.speak}
              </button>
            )}
            {q.word && (
              <p className={`mt-3 flex items-center gap-2 text-3xl font-semibold ${q.type === "spelling-correction" && q.word !== card.word ? "text-[var(--error)] line-through decoration-2" : ""}`}>
                {q.word}
                {word.canPlay && q.type !== "spelling-correction" && q.type !== "letter-order" && (
                  <button ref={wordRef} type="button" onClick={() => word.play(q.word)} aria-label={G.speak} className="inline-flex size-11 items-center justify-center rounded-full text-[var(--primary)] hover:bg-white/5">
                    <Volume2 className="size-5" aria-hidden />
                  </button>
                )}
              </p>
            )}
            {word.english && word.voice.state === "loading" && word.voice.progress < 100 && <p className="mt-2 text-xs text-muted">{fmt(G.voiceLoading, { n: word.voice.progress })}</p>}
            {word.silent && <p className="mt-2 text-xs text-[var(--warning)]">{G.noVoice}</p>}
            {q.prompt && (
              <div className="mt-3 flex items-start gap-2">
                <p className="flex-1 text-xl leading-relaxed">{q.prompt}</p>
                {/* The definition or clue read aloud; a listening question keeps its sound to the play button. */}
                {!listening && <LangSay text={q.prompt} lang={sayLang} className="-mr-2" />}
              </div>
            )}
            {q.pattern && (
              <p className="mt-2 font-mono text-2xl tracking-[0.3em] text-[var(--gold)]" aria-label={q.pattern.replace(/_/g, " blank ")}>
                {q.pattern}
              </p>
            )}
            {q.dialogue && (
              <dl className="mt-3 space-y-2 text-lg leading-relaxed">
                {q.dialogue.map((line, i) => {
                  const text = feedback && line.text.includes("______") ? fillBlank(line.text, q.kind === "choose" ? (q.options?.find((o) => o.key === q.answerKey)?.label ?? card.word) : card.word) : line.text;
                  return (
                    <div key={i} className={`flex items-start gap-2 ${line.speaker === "B" ? "pl-6" : ""}`}>
                      <dt className={`mt-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${line.speaker === "A" ? "bg-[var(--primary)]/25" : "bg-[var(--gold)]/25"}`}>{line.speaker}</dt>
                      <dd className="flex-1 rounded-2xl bg-white/5 px-3 py-1.5">{text}</dd>
                      {!text.includes("______") && <LangSay text={text} lang={sayLang} className="-mr-2" />}
                    </div>
                  );
                })}
              </dl>
            )}
            {q.sentence &&
              (() => {
                const shown = feedback && q.sentence.includes("______") ? fillBlank(q.sentence, q.type === "collocation" || q.type === "phrasal-particle" ? (q.options?.find((o) => o.key === q.answerKey)?.label ?? "") : card.word) : q.sentence;
                // Read-aloud on every sentence, except where it would give the answer away or voice a deliberate mistake.
                const sayable = !listening && q.type !== "error-correction";
                return (
                  <div className="mt-3 flex items-start gap-2">
                    <p className="flex-1 text-xl leading-relaxed">
                      <Marked text={shown} mark={q.highlight} />
                    </p>
                    {sayable && <LangSay text={shown} lang={sayLang} className="-mr-2" />}
                  </div>
                );
              })()}
          </div>

          {q.kind === "order" ? (
            <OrderWords key={q.id} q={q} feedback={feedback} onCheck={(v) => void submit(v)} labels={{ check: G.check, weakest: "weakest", strongest: "strongest", reset: G.orderReset }} />
          ) : q.kind === "passage" ? (
            <Passage key={q.id} q={q} feedback={feedback} onCheck={(p, revealed) => void submitPassage(p, revealed)} labels={{ check: G.check, reveal: G.reveal, answer: G.yourAnswer, also: G.passageAlso }} />
          ) : q.kind === "choose" ? (
            <div className="mt-5 grid gap-2" lang="en">
              {q.options?.map((o) => {
                const isAnswer = o.key === q.answerKey;
                const wrongPick = !!feedback && !isAnswer && feedback.picked === o.key;
                const state = feedback
                  ? isAnswer
                    ? "border-[var(--success)] bg-[var(--success)]/15"
                    : wrongPick
                      ? "border-[var(--error)] bg-[var(--error)]/15"
                      : "border-white/10 opacity-50"
                  : "border-white/10 hover:border-[var(--primary)]/60";
                const sayOption = !listening || !!feedback;
                return (
                  <div key={o.key} className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={!!feedback}
                    data-fx-answer={feedback && ((feedback.verdict === "correct" && isAnswer) || wrongPick) ? "" : undefined}
                    onClick={() => void submit(o.key)}
                    className={`flex min-h-12 flex-1 items-center gap-2 rounded-xl border bg-white/5 px-4 py-2 text-left transition-[transform,opacity,background-color,border-color] duration-100 active:scale-[0.98] ${state}`}
                  >
                    <span className="flex-1">{o.label}</span>
                    {feedback && isAnswer && <Check className="size-5 shrink-0 text-[var(--success)]" aria-label="✓" />}
                    {wrongPick && <X className="size-5 shrink-0 text-[var(--error)]" aria-label="✕" />}
                  </button>
                  {sayOption && <LangSay text={o.label} lang={sayLang} />}
                  </div>
                );
              })}
            </div>
          ) : (
            <form
              className="mt-5"
              onSubmit={(e) => {
                e.preventDefault();
                void submit(answer);
              }}
            >
              <label className="sr-only" htmlFor="train-answer">
                {G.yourAnswer}
              </label>
              <input
                id="train-answer"
                ref={inputRef}
                data-fx-answer={feedback ? "" : undefined}
                lang="en"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={!!feedback}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={hint ? fmt(G.hintShown, { c: q.accepted[0][0] }) : G.yourAnswer}
                className={`h-14 w-full rounded-xl border bg-black/30 px-4 text-xl text-text placeholder:text-muted focus:border-[var(--primary)] focus:outline-none ${
                  !feedback ? "border-white/15" : feedback.verdict === "correct" || feedback.verdict === "assisted" || feedback.verdict === "synonym" ? "border-[var(--success)]" : "border-[var(--error)]"
                }`}
              />
              {/* The hint brings back the learner's own memory picture first, when there is one. */}
              {hint && !feedback && card.mnemonic && (
                <p className="mt-2 rounded-xl bg-white/5 px-3 py-2 text-sm text-text/85">
                  <span className="mr-1 text-xs text-muted">{G.mnemonicHint}</span>
                  {card.mnemonic}
                </p>
              )}
              {!feedback && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="submit" disabled={!answer.trim()} className={`${realmPrimary} min-w-28 flex-1 whitespace-nowrap`}>
                    <Check className="size-5" aria-hidden />
                    {G.check}
                  </button>
                  {!hint && (
                    <button type="button" onClick={() => setHint(true)} className={realmGhost}>
                      <Lightbulb className="size-4" aria-hidden />
                      {G.hint}
                    </button>
                  )}
                  <button type="button" onClick={() => void submit("", true)} className={realmGhost}>
                    {G.reveal}
                  </button>
                </div>
              )}
            </form>
          )}

          {feedback && (
            <div className="realm-rise mt-5" aria-live="polite">
              {/* The cat answers beside the verdict: cheer, "oops", or the teacher showing the answer. */}
              <CatVerdict
                tone={feedback.verdict === "typo" ? "wrong" : feedback.verdict === "synonym" ? "assisted" : feedback.verdict}
                lang={feedback.verdict === "correct" || feedback.verdict === "assisted" || feedback.verdict === "synonym" ? undefined : "en"}
              >
                {q.kind === "passage"
                  ? feedback.verdict === "correct"
                    ? G.correct
                    : feedback.verdict === "synonym"
                      ? fmt(G.synonym, { w: feedback.word })
                      : feedback.verdict === "revealed"
                        ? G.passageRevealed
                        : G.passageMissed
                  : feedback.verdict === "correct"
                    ? G.correct
                    : feedback.verdict === "assisted"
                      ? G.correctAssisted
                      : feedback.verdict === "synonym"
                        ? fmt(G.synonym, { w: feedback.word })
                        : feedback.verdict === "typo"
                        ? fmt(G.typo, { w: feedback.word })
                        : feedback.verdict === "revealed"
                          ? fmt(G.revealed, { w: feedback.word })
                          : fmt(G.wrong, { w: feedback.word })}
              </CatVerdict>
              {/* A missed typed answer: type it right once, straight away (practice only, not recorded). */}
              {retype && <RetypeDrill key={`${index}-${q.answerText}`} target={q.answerText} lang="en" onDone={next} />}
              {/* Only when the saved answers, replayed, put the card on a higher Box than before this answer. */}
              {(() => {
                const after = feedback.cardId ? data.mastery.get(feedback.cardId) : undefined;
                return after && feedback.levelBefore && after.level > feedback.levelBefore ? <CardEvolution card={card} mastery={after} from={feedback.levelBefore} /> : null;
              })()}
              {q.explain && (
                <div className="mt-3 flex items-start gap-1 rounded-xl bg-white/5 py-1 pr-1 pl-4 text-sm">
                  <p className="flex-1 py-2" lang="en">
                    {q.explain}
                  </p>
                  <LangSay text={q.explain} lang={sayLang} />
                </div>
              )}
              {/* After every answer: the word in English — how it sounds, what it means, how it is used. */}
              {q.kind !== "passage" && (
                <div className="mt-3 rounded-xl bg-black/25 p-3 text-sm" lang="en">
                  <p className="font-semibold">
                    {card.word} <span className="font-normal text-muted">{card.partOfSpeech}</span>
                  </p>
                  <Pronounce card={card} />
                  {definitionOf(card) && (
                    <p className="mt-1 flex items-center gap-1 text-text/85">
                      <span className="flex-1">{definitionOf(card)}</span>
                      <LangSay text={definitionOf(card)} lang={sayLang} className="size-9" />
                    </p>
                  )}
                  {card.exampleSentence && (
                    <p className="mt-1 flex items-center gap-1 text-text/70 italic">
                      <span className="flex-1">{card.exampleSentence}</span>
                      <LangSay text={card.exampleSentence} lang={sayLang} className="size-9" />
                    </p>
                  )}
                  {!!card.dictionary?.synonyms?.length && <p className="mt-1 text-muted">Synonyms: {card.dictionary.synonyms.join(" · ")}</p>}
                  {!!card.dictionary?.antonyms?.length && <p className="mt-1 text-muted">Antonyms: {card.dictionary.antonyms.join(" · ")}</p>}
                  {card.dictionary?.definition && <p className="mt-1 text-xs text-muted">{G.dictionarySource}</p>}
                  {sayLang === "en" ? (
                    <WordStudyPanel word={card.word} pos={card.partOfSpeech} own={card.collocations} className="mt-2 border-t border-white/10 pt-2" />
                  ) : (
                    !!card.collocations?.length && <p className="mt-1 text-muted">Collocations: {card.collocations.join(" · ")}</p>
                  )}
                </div>
              )}
              {/* The memory picture after the answer; a missed word without one is offered a place to write it. */}
              {q.kind !== "passage" && (card.mnemonic || !["correct", "assisted", "synonym"].includes(feedback.verdict)) && (
                <MnemonicField key={`mn-${index}`} card={card} prompt={G.mnemonicPrompt} className="mt-3" />
              )}
              <button type="button" onClick={next} className={`${realmPrimary} mt-3 w-full`} autoFocus={!retype}>
                {index + 1 >= round.questions.length && (round.fixAdded || misses.length === 0) ? G.finish : G.next}
              </button>
              {q.kind !== "passage" && <ReportButton key={index} className="mt-2" text={q.sentence ?? q.prompt ?? card.word} context={`Card: ${card.word} · ${q.type} · expected: ${q.answerText}`} />}
            </div>
          )}
        </section>
      </div>
    </RealmFrame>
  );
}

/** A sentence with one word marked (the word being asked about). */
function Marked({ text, mark }: { text: string; mark?: string }) {
  if (!mark) return <>{text}</>;
  const re = new RegExp(`\\b(${mark.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})\\b`, "i");
  const m = text.match(re);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <mark className="rounded bg-[var(--primary)]/20 px-1 text-text">{m[0]}</mark>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

const normalize = (s: string | undefined) => (s ?? "").trim().toLowerCase();

/**
 * A passage with gaps: a text box per gap (Summary Completion) or a select filled from the word box
 * (Passage Cloze). At Level 1–2 a card's definition is listed under the passage, numbered like its gap.
 */
function Passage({
  q,
  feedback,
  onCheck,
  labels,
}: {
  q: TrainingQuestion;
  feedback: Feedback | null;
  onCheck: (picks: string[], revealed?: boolean) => void;
  labels: { check: string; reveal: string; answer: string; also: string };
}) {
  const passage = q.passage!;
  const [chosen, setChosen] = useState<string[]>(() => passage.gaps.map(() => ""));
  const done = !!feedback;
  const shown = done && feedback?.picked !== undefined ? feedback.picked.split("|") : chosen;
  const typed = !q.bank;
  const hints = passage.gaps.map((g, i) => (g.hint ? { i, hint: g.hint } : null)).filter((x): x is { i: number; hint: string } => !!x);
  const multi = passage.gaps.length > 1;
  const filled = passage.segments.map((part) => (typeof part === "number" ? passage.gaps[part].answer : part)).join("");
  const set = (i: number, v: string) => setChosen((c) => c.map((x, j) => (j === i ? v : x)));
  return (
    <form
      className="mt-4"
      lang="en"
      onSubmit={(e) => {
        e.preventDefault();
        if (!done && chosen.every((c) => c.trim())) onCheck(chosen);
      }}
    >
      {q.bank && (
        <p className="flex flex-wrap gap-2 rounded-xl border border-dashed border-white/15 p-3 text-sm" aria-label="Word box">
          {q.bank.map((w) => (
            <span key={w} className="rounded-lg bg-white/5 px-2 py-1">
              {w}
            </span>
          ))}
        </p>
      )}
      <p className="mt-4 text-lg leading-loose whitespace-pre-line">
        {passage.segments.map((part, k) => {
          if (typeof part === "string") return <span key={k}>{part}</span>;
          const i = part;
          const gap = passage.gaps[i];
          const verdict = feedback?.gaps?.[i];
          const ok = verdict === "correct" || verdict === "synonym";
          const border = !done ? "border-white/20 focus:border-[var(--primary)] hover:border-[var(--gold)]/50" : ok ? "border-[var(--success)]" : "border-[var(--error)]";
          const label = multi ? `${labels.answer} ${i + 1}` : labels.answer;
          return (
            <span key={k} className="inline-flex flex-wrap items-baseline gap-1">
              {multi && <span className="text-xs text-[var(--gold)]" aria-hidden>{`(${i + 1})`}</span>}
              {typed ? (
                <input
                  aria-label={label}
                  data-fx-answer={done ? "" : undefined}
                  value={shown[i] ?? ""}
                  disabled={done}
                  autoFocus={i === 0}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => set(i, e.target.value)}
                  className={`mx-0.5 h-10 w-36 rounded-lg border bg-black/40 px-2 align-baseline text-base text-text focus:outline-none disabled:opacity-100 ${border}`}
                />
              ) : (
                <Select
                  id={`gap-${i}`}
                  aria-label={label}
                  value={shown[i] ?? ""}
                  disabled={done}
                  onChange={(v: string) => set(i, v)}
                  options={[{ value: "", label: "______" }, ...(q.bank ?? []).map((w) => ({ value: w, label: w }))]}
                  triggerClassName={`mx-1 inline-flex min-h-11 min-w-24 items-center justify-between gap-1 rounded-lg border bg-black/40 px-2 align-middle text-base disabled:opacity-100 ${border}`}
                />
              )}
              {done && verdict !== "correct" && (
                <span className={`text-sm ${verdict === "synonym" ? "text-[var(--gold)]" : "text-[var(--success)]"}`}>
                  {verdict === "synonym" ? `(${labels.also.replace("{w}", gap.answer)})` : `(${gap.answer})`}
                </span>
              )}
            </span>
          );
        })}
      </p>
      {done && (
        <p className="mt-2 flex items-start gap-1 text-sm text-text/80">
          <span className="flex-1 py-2">{filled}</span>
          <SayButton text={filled.replace(/\n?\d+\. /g, " ")} className="inline-flex" />
        </p>
      )}
      {hints.length > 0 && !done && (
        <ul className="mt-3 space-y-1 rounded-xl bg-white/5 p-3 text-sm text-text/80">
          {hints.map((h) => (
            <li key={h.i}>
              {multi && <span className="mr-1 text-[var(--gold)]">({h.i + 1})</span>}
              {h.hint}
            </li>
          ))}
        </ul>
      )}
      {!done && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={chosen.some((c) => !c.trim())} className={`${realmPrimary} min-w-28 flex-1`}>
            <Check className="size-5" aria-hidden />
            {labels.check}
          </button>
          {typed && (
            <button type="button" onClick={() => onCheck(chosen, true)} className={realmGhost}>
              {labels.reveal}
            </button>
          )}
        </div>
      )}
    </form>
  );
}

/**
 * Semantic Gradation: tap the words from the weakest to the strongest. A tapped word moves into the row;
 * tapping it there sends it back.
 */
function OrderWords({ q, feedback, onCheck, labels }: { q: TrainingQuestion; feedback: Feedback | null; onCheck: (value: string) => void; labels: { check: string; weakest: string; strongest: string; reset: string } }) {
  const [picked, setPicked] = useState<string[]>([]);
  const words = (q.options ?? []).map((o) => o.label);
  const done = !!feedback;
  const shown = done && feedback?.picked ? feedback.picked.split(" < ") : picked;
  const right = q.order ?? [];
  return (
    <div className="mt-4" lang="en">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{labels.weakest}</span>
        <span>{labels.strongest}</span>
      </div>
      <ol className="mt-1 flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed border-white/20 p-2" aria-label={`${labels.weakest} → ${labels.strongest}`}>
        {shown.map((w, i) => {
          const ok = done && right[i] === w;
          return (
            <li key={w} className="flex items-center gap-2">
              {i > 0 && <span className="text-muted" aria-hidden>&lt;</span>}
              <button
                type="button"
                disabled={done}
                data-fx-answer={done ? "" : undefined}
                onClick={() => setPicked((p) => p.filter((x) => x !== w))}
                className={`min-h-11 rounded-xl border px-3 text-base disabled:opacity-100 ${done ? (ok ? "border-[var(--success)] bg-[var(--success)]/15" : "border-[var(--error)] bg-[var(--error)]/15") : "border-[var(--primary)]/60 bg-[var(--primary)]/15"}`}
              >
                {w}
              </button>
            </li>
          );
        })}
      </ol>
      {done && feedback?.verdict !== "correct" && <p className="mt-2 text-sm text-[var(--success)]">{right.join(" < ")}</p>}
      {!done && (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            {words
              .filter((w) => !picked.includes(w))
              .map((w) => (
                <button key={w} type="button" onClick={() => setPicked((p) => [...p, w])} className="min-h-11 rounded-xl border border-white/15 bg-white/5 px-3 text-base hover:border-[var(--primary)]/60 active:scale-[0.98]">
                  {w}
                </button>
              ))}
          </div>
          <div className="mt-4 flex gap-2">
            <button type="button" disabled={picked.length !== words.length} onClick={() => onCheck(picked.join(" < "))} className={`${realmPrimary} flex-1`}>
              <Check className="size-5" aria-hidden />
              {labels.check}
            </button>
            {picked.length > 0 && (
              <button type="button" onClick={() => setPicked([])} className={realmGhost}>
                {labels.reset}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

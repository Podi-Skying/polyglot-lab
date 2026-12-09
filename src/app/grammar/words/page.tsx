"use client";

import { CatVerdict } from "@/components/learning/CatVerdict";
import { useSpeechTarget } from "@/lib/speech/check";
import { SpeakButton } from "@/components/game/SayButton";
import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Check, Lightbulb, Volume2, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useGameData } from "@/components/game/useGameData";
import { useAppData } from "@/components/layout/AppProvider";
import { useJaVoice } from "@/components/grammar/useJaVoice";
import { JA_QUIZ, useShelfText } from "@/components/grammar/wordsText";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { QuestHud, useQuestStreak } from "@/components/learning/QuestHud";
import { RewardChest } from "@/components/fx/RewardChest";
import { useFxText } from "@/components/fx/text";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { fx } from "@/lib/fx";
import { computeExp } from "@/lib/game/progress";
import { recordCardAttempt } from "@/lib/db/cards";
import { JA_DISCOVERY_BATCH, JA_WORDS, jaCardId, jaKeyOf, jaWord } from "@/data/japaneseVocab";
import { blanked, checkJa, hasClip, jaQuestion, jaRound, questionTypeFor, type JaQuestion } from "@/lib/japanese/vocab";
import { discoverJaWords } from "@/lib/japanese/vocabDb";
import { jaPassage } from "@/lib/japanese/passage";
import { gradePassage, passageResults } from "@/lib/cards/training";
import { PassageCloze } from "@/components/learning/PassageCloze";
import type { AnswerVerdict } from "@/lib/cards/answer";
import { toRomaji } from "@/lib/japanese/romaji";
import type { CardActivity, MasteryLevel } from "@/types";

export default function WordsPage() {
  return (
    <Suspense>
      <Words />
    </Suspense>
  );
}

const ACTIVITY: Record<JaQuestion["type"], CardActivity> = {
  "meaning-choice": "recognition",
  "reading-choice": "recognition",
  "listen-choice": "listening",
  "reading-type": "recall",
  "produce-type": "recall",
  "context-type": "sentence_application",
};

function Words() {
  const { t } = useI18n();
  const S = useShelfText();
  const params = useSearchParams();
  const playing = params.get("play") === "1";
  const { languages } = useAppData();
  const japanese = languages.find((l) => l.code === "ja");
  const { data, today, dueIds } = useGameData();
  const [busy, setBusy] = useState(false);

  if (!data) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  if (!japanese)
    return (
      <RealmFrame>
        <p className="text-sm text-muted">{t.grammar.needJapanese}</p>
        <Link href="/languages/" className={`${realmPrimary} mt-4`}>
          {t.grammar.addJapanese}
        </Link>
      </RealmFrame>
    );

  const cards = data.vocabulary.filter((v) => jaKeyOf(v.id));
  if (playing && cards.length > 0) return <Round />;

  const remaining = JA_WORDS.length - cards.length;
  const due = cards.filter((c) => dueIds.has(c.id)).length;
  const collect = async () => {
    setBusy(true);
    await discoverJaWords(japanese.id, today);
    setBusy(false);
  };

  return (
    <RealmFrame backdrop={false}>
      <div className="mx-auto max-w-3xl">
        <Link href="/grammar/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
          ← {S.back}
        </Link>
        <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-6">
          <h1 className="font-display text-2xl sm:text-3xl">{S.title}</h1>
          <p className="mt-2 text-sm text-text/85">{S.lore}</p>
          <p className="mt-3 text-sm text-muted">
            {fmt(S.collected, { n: cards.length, total: JA_WORDS.length })}
            {due > 0 && <span className="text-[var(--warning)]"> · {fmt(S.due, { n: due })}</span>}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            {cards.length > 0 && (
              <Link href="/grammar/words/?play=1" className={realmPrimary}>
                {S.practise}
              </Link>
            )}
            {remaining > 0 ? (
              <button type="button" disabled={busy} onClick={() => void collect()} className={cards.length > 0 ? realmSecondary : realmPrimary}>
                {fmt(S.collect, { n: Math.min(JA_DISCOVERY_BATCH, remaining) })}
              </button>
            ) : (
              <span className="flex min-h-11 items-center gap-1 text-sm text-[var(--success)]">
                <Check className="size-4" aria-hidden /> {S.allCollected}
              </span>
            )}
          </div>
        </section>

        {cards.length === 0 ? (
          <p className="mt-6 text-sm text-muted">{S.nothing}</p>
        ) : (
          <ul className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {JA_WORDS.filter((w) => cards.some((c) => c.id === jaCardId(w.key))).map((w) => {
              const id = jaCardId(w.key);
              const m = data.mastery.get(id);
              return (
                <li key={w.key} className="flex items-center gap-3 rounded-xl border border-white/15 bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-2">
                  <span lang="ja" className="flex min-w-12 shrink-0 flex-col items-center rounded-lg bg-white/5 px-2 py-1">
                    <span className="text-xs text-muted">{w.kana !== w.surface ? w.kana : " "}</span>
                    <span className="font-semibold text-[var(--gold)]">{w.surface}</span>
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{w.meaningEn}</span>
                    <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
                      {m?.attempts ? <StageLabel level={m.level} /> : <span className="text-muted">{t.grammar.stages.new}</span>}
                      <span className="text-muted">· {w.pos === "noun" ? S.noun : S.verb}</span>
                      {dueIds.has(id) && <span className="text-[var(--warning)]">· {t.learn.game.due}</span>}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </RealmFrame>
  );
}

function Round() {
  const S = useShelfText();
  const FX = useFxText();
  const { languages } = useAppData();
  const japanese = languages.find((l) => l.code === "ja")!;
  const { data, today } = useGameData();
  const { speak } = useJaVoice();
  // The round is fixed when it starts, so live updates don't reshuffle it mid-way.
  const [round, setRound] = useState<{ questions: JaQuestion[]; before: Map<string, MasteryLevel>; startedAt: string } | null>(null);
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
    if (!data || built.current === roundKey) return;
    built.current = roundKey;
    const ids = jaRound(data.vocabulary, data.mastery, today);
    const questions = ids.flatMap((id, i) => {
      const w = jaWord(jaKeyOf(id)!)!;
      const m = data.mastery.get(id);
      const q = jaQuestion(id, questionTypeFor(w, m, (m?.attempts ?? 0) + i + roundKey));
      if (!q) return [];
      // The typed context question is a passage where the word has one (Kai, 2026-12-09).
      const passage = q.type === "context-type" ? jaPassage(id, data.vocabulary, data.mastery) : null;
      return [passage ? { ...q, passage } : q];
    });
    setRound({ questions, before: new Map(ids.map((id) => [id, data.mastery.get(id)?.level ?? 1])), startedAt: new Date().toISOString() });
    setIndex(0);
    setScore(0);
    startedAt.current = Date.now();
  }, [data, roundKey, today]);

  const active = !!round && index < round.questions.length;
  const timer = useStudyTimer(active ? { languageId: japanese.id, method: "vocabulary" } : null, today, IDLE_AFTER_MS.recall);

  if (!data || !round) return <RealmFrame backdrop={false}><Loading label="…" /></RealmFrame>;

  if (!active) {
    const ups = [...round.before].flatMap(([id, before]) => {
      const now = data.mastery.get(id)?.level ?? 1;
      const w = jaWord(jaKeyOf(id)!);
      return w && now > before ? [{ word: w.surface, level: now }] : [];
    });
    // EXP is what the saved answers earned: all answers minus those before the round (same rules as home).
    const cardExp = (rows: typeof data.cardAttempts) => computeExp({ sessions: [], reviewLogs: [], activities: [], cardAttempts: rows }).total;
    const earned = cardExp(data.cardAttempts) - cardExp(data.cardAttempts.filter((a) => a.attemptedAt < round.startedAt));
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center">
          <h1 className="text-2xl font-semibold">{S.roundDone}</h1>
          <p className="mt-2 text-muted">{fmt(S.roundSummary, { c: score, n: round.questions.length })}</p>
          <div className="mt-5">
            <RewardChest
              title={FX.rewardTitle}
              rewards={[
                { label: FX.rewardExp, value: `+${earned}` },
                { label: FX.rewardQuest, value: `${S.roundDone} · ${FX.rewardDone}`, tone: "blue" },
              ]}
            />
          </div>
          {ups.length > 0 && (
            <ul className="mt-5 space-y-2">
              {ups.map((u) => (
                <li key={u.word} lang="ja" className="realm-glow rounded-xl bg-black/30 px-4 py-3 text-sm">
                  {fmt(S.levelUp, { word: u.word, level: u.level })}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" className={realmPrimary} onClick={() => setRoundKey((k) => k + 1)}>
              {S.again}
            </button>
            <Link href="/grammar/words/" className={realmSecondary}>
              {S.backShelf}
            </Link>
          </div>
        </div>
      </RealmFrame>
    );
  }

  const q = round.questions[index];
  const onAnswered = async (isCorrect: boolean, answer: string, hintUsed: boolean, revealed: boolean): Promise<number> => {
    await recordCardAttempt({
      cardId: q.cardId,
      languageId: japanese.id,
      date: today,
      activityType: ACTIVITY[q.type],
      skill: q.skill,
      isCorrect,
      hintUsed,
      answerRevealed: revealed,
      questionId: q.id,
      answer,
      responseDurationMs: Date.now() - startedAt.current,
    });
    if (isCorrect && !hintUsed && !revealed) setScore((s) => s + 1);
    return quest.react(revealed ? "revealed" : isCorrect ? (hintUsed ? "assisted" : "correct") : "wrong");
  };

  /** A passage: one answer per card in it (P10); the asked card's is this question's, the others count as context questions. */
  const onPassage = async (picks: string[], revealed: boolean) => {
    const passage = q.passage!;
    const verdicts = gradePassage(passage, picks, false, revealed);
    let mine: AnswerVerdict = "wrong";
    for (const r of passageResults(passage, verdicts)) {
      const asked = r.cardId === q.cardId;
      if (asked) mine = r.verdict;
      if (r.verdict === "synonym") continue;
      await recordCardAttempt({
        cardId: r.cardId,
        languageId: japanese.id,
        date: today,
        activityType: ACTIVITY["context-type"],
        skill: asked ? q.skill : passage.gaps[r.index].skill,
        isCorrect: r.verdict === "correct",
        hintUsed: false,
        answerRevealed: revealed,
        questionId: asked ? q.id : `jv:context-type:${jaKeyOf(r.cardId)}`,
        answer: picks[r.index] ?? "",
        responseDurationMs: Date.now() - startedAt.current,
      });
    }
    if ((mine === "correct" || mine === "synonym") && !revealed) setScore((s) => s + 1);
    // The verdict shown is the whole passage's: every gap, not only the asked card's.
    const ok = verdicts.every((v) => v === "correct" || v === "synonym");
    const many = passage.gaps.length > 1;
    const listed = passage.gaps.flatMap((g, i) => (revealed || (verdicts[i] !== "correct" && verdicts[i] !== "synonym") ? [`${many ? `(${i + 1}) ` : ""}${g.reading && g.reading !== g.answer ? `${g.answer}（${g.reading}）` : g.answer}`] : []));
    const combo = quest.react(revealed ? "revealed" : ok ? "correct" : "wrong");
    requestAnimationFrame(() => {
      const el = document.querySelector("[data-fx-answer]");
      if (revealed) return;
      if (ok) fx.success(el, null, combo);
      else fx.error(el);
    });
    return { verdicts, mine: revealed ? ("revealed" as const) : ok ? ("correct" as const) : ("wrong" as const), picks, listed };
  };

  return (
    <RealmFrame backdrop={false}>
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Link href="/grammar/words/" aria-label={S.backShelf} title={S.backShelf} className="-ml-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-white/5 hover:text-text">
              <X className="size-5" aria-hidden />
            </Link>
            {S.title}
          </span>
          <span className="tabular-nums">
            {index + 1} / {round.questions.length}
          </span>
        </div>
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-[var(--primary)] transition-[width] duration-300" style={{ width: `${(index / round.questions.length) * 100}%` }} />
        </div>
        <QuestHud mood={quest.mood} streak={quest.streak} resetKey={roundKey} />
        <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />
        <section key={`${roundKey}-${index}`} className="realm-rise mt-3 rune-panel rounded-3xl p-5 sm:p-6">
          {q.passage ? (
            <PassageQuestion
              q={q}
              level={data.mastery.get(q.cardId)?.level ?? 1}
              onCheck={onPassage}
              last={index + 1 >= round.questions.length}
              onNext={() => {
                setIndex((i) => i + 1);
                quest.settle();
                startedAt.current = Date.now();
              }}
            />
          ) : (
          <Question
            q={q}
            level={data.mastery.get(q.cardId)?.level ?? 1}
            speak={(s) => void speak(s)}
            onAnswered={onAnswered}
            last={index + 1 >= round.questions.length}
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

type Verdict = "correct" | "assisted" | "wrong" | "revealed";

/** The context question as a Japanese passage: a typed gap for the word and for each other word met before. */
function PassageQuestion({
  q,
  level,
  onCheck,
  onNext,
  last,
}: {
  q: JaQuestion;
  level: MasteryLevel;
  onCheck: (picks: string[], revealed: boolean) => Promise<{ verdicts: AnswerVerdict[]; mine: Verdict; picks: string[]; listed: string[] }>;
  onNext: () => void;
  last: boolean;
}) {
  const Q = JA_QUIZ;
  const w = q.word;
  const [result, setResult] = useState<{ verdicts: AnswerVerdict[]; mine: Verdict; picks: string[]; listed: string[] } | null>(null);
  const busy = useRef(false);
  const nextBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (result) nextBtn.current?.focus();
  }, [result]);
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>{Q.passage}</span>
        <StageLabel level={level} />
      </div>
      <PassageCloze
        passage={q.passage!}
        lang="ja"
        result={result ? { picks: result.picks, verdicts: result.verdicts } : null}
        onCheck={(picks, revealed) => {
          if (busy.current) return;
          busy.current = true;
          void onCheck(picks, !!revealed).then(setResult);
        }}
        labels={{ check: Q.check, reveal: Q.reveal, answer: Q.answerLabel, also: Q.passageAlso }}
      />
      {result && (
        <div className="realm-rise mt-5 space-y-3" aria-live="polite">
          <CatVerdict tone={result.mine}>{result.mine === "correct" ? Q.correct : fmt(result.mine === "revealed" ? Q.passageRevealed : Q.passageWrong, { a: result.listed.join("、") })}</CatVerdict>
          <p className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm">
            <b lang="ja" className="text-lg">{w.surface}</b> {w.kana !== w.surface && <span lang="ja" className="text-muted">{w.kana}</span>} <span className="text-[var(--mist)]">{toRomaji(w.kana)}</span> · {w.meaningEn}
          </p>
          <button ref={nextBtn} type="button" onClick={onNext} className={`${realmPrimary} w-full`}>
            {last ? Q.finish : Q.next}
          </button>
        </div>
      )}
    </div>
  );
}

function Question({
  q,
  level,
  speak,
  onAnswered,
  onNext,
  last,
}: {
  q: JaQuestion;
  level: MasteryLevel;
  speak: (s: string) => void;
  onAnswered: (isCorrect: boolean, answer: string, hintUsed: boolean, revealed: boolean) => Promise<number>;
  onNext: () => void;
  last: boolean;
}) {
  const Q = JA_QUIZ;
  const w = q.word;
  const listenRef = useSpeechTarget<HTMLButtonElement>(q.type === "listen-choice" ? w.surface : undefined, "ja");
  const choice = !!q.options;
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (q.type === "listen-choice") speak(w.surface);
    if (!choice) input.current?.focus();
    // Once per question.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id]);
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
    if (hasClip(w)) speak(w.surface);
  };

  const pick = (o: string) => {
    if (verdict) return;
    setPicked(o);
    void settle(o === q.answer ? "correct" : "wrong", o);
  };
  const submit = () => {
    if (verdict || !value.trim()) return;
    const ok = checkJa(value, q.accepted ?? []);
    void settle(ok ? (hint ? "assisted" : "correct") : "wrong", value);
  };

  /** The word as asked: furigana only where the reading isn't what's being tested. */
  const showKana = q.type === "meaning-choice";
  const shown = q.type === "context-type" ? q.answer : w.surface;
  const shownKana = q.type === "context-type" ? w.blankKana : w.kana;

  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs text-muted">
        <span>{Q[q.type]}</span>
        <StageLabel level={level} />
      </div>

      {q.type === "listen-choice" ? (
        <button ref={listenRef} type="button" onClick={() => speak(w.surface)} className={`${realmSecondary} mt-4`}>
          <Volume2 className="size-4" aria-hidden /> {Q.play}
        </button>
      ) : q.type === "produce-type" ? (
        <p className="mt-4 text-2xl font-semibold">
          “{w.meaningEn}” <span className="text-sm font-normal text-muted">({w.pos === "noun" ? Q.typeNoun : Q.typeVerb.split(" (")[0]})</span>
        </p>
      ) : q.type === "context-type" ? (
        <div className="mt-4">
          <p lang="ja" className="text-2xl leading-relaxed font-semibold">{blanked(w)}</p>
          <p className="mt-1 text-sm text-muted">{w.exampleEn}</p>
        </div>
      ) : (
        <p lang="ja" className="mt-4 flex flex-col items-start text-4xl font-semibold">
          {showKana && w.kana !== w.surface && <span className="text-base font-normal text-muted">{w.kana}</span>}
          {w.surface}
        </p>
      )}

      {choice ? (
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {q.options!.map((o) => {
            const isAnswer = o === q.answer;
            const tone = !verdict ? "border-white/15 hover:border-[var(--primary)]/60" : isAnswer ? "border-[var(--success)] bg-[var(--success)]/15" : picked === o ? "border-[var(--error)] bg-[var(--error)]/15" : "border-white/10 opacity-50";
            return (
              <button
                key={o}
                type="button"
                lang={q.type === "meaning-choice" ? "en" : "ja"}
                disabled={!!verdict}
                onClick={() => pick(o)}
                data-fx-answer={verdict && ((verdict === "correct" && isAnswer) || (verdict === "wrong" && picked === o)) ? "" : undefined}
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
            submit();
          }}
        >
          <label htmlFor="ja-answer" className="text-sm font-medium">
            {Q.answerLabel}
          </label>
          <input
            id="ja-answer"
            ref={input}
            lang="ja"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            disabled={!!verdict}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            data-fx-answer={verdict === "correct" || verdict === "assisted" || verdict === "wrong" ? "" : undefined}
            className={`mt-1 w-full rounded-2xl border bg-black/30 px-4 py-3 text-lg outline-none focus:border-[var(--primary)] ${!verdict ? "border-white/15" : verdict === "wrong" || verdict === "revealed" ? "border-[var(--error)]" : "border-[var(--success)]"}`}
          />
          {!verdict && (
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="submit" disabled={!value.trim()} className={`${realmPrimary} flex-1`}>
                {Q.check}
              </button>
              <button type="button" disabled={hint} onClick={() => setHint(true)} className={realmSecondary}>
                <Lightbulb className="size-4" aria-hidden /> {hint ? fmt(Q.hintIs, { k: (q.type === "produce-type" ? w.kana : q.type === "context-type" ? w.blankKana : w.kana)[0] }) : Q.hint}
              </button>
              <button type="button" onClick={() => void settle("revealed", "")} className={realmSecondary}>
                {Q.reveal}
              </button>
            </div>
          )}
        </form>
      )}

      {verdict && (
        <div className="realm-rise mt-5 space-y-3" aria-live="polite">
          <CatVerdict tone={verdict}>
            {verdict === "correct" || verdict === "assisted" ? Q.correct : fmt(verdict === "revealed" ? Q.revealed : Q.wrong, { a: q.type === "meaning-choice" ? q.answer : `${shown}（${shownKana}）` })}
          </CatVerdict>
          <div className="rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <b lang="ja" className="text-lg">{w.surface}</b>
              {w.kana !== w.surface && <span lang="ja" className="text-muted">{w.kana}</span>}
              <span className="text-[var(--mist)]">{toRomaji(w.kana)}</span>
              <span>· {w.meaningEn}</span>
              {hasClip(w) && (
                <SpeakButton text={w.surface} lang="ja" label={Q.play} className="size-9" />
              )}
            </p>
            <p className="mt-2 text-muted">{Q.example}</p>
            <p lang="ja" className="flex items-center gap-1">
              {w.example}
              <SpeakButton text={w.example} lang="ja" label={Q.play} className="size-9" />
            </p>
            <p className="text-muted">{w.exampleEn}</p>
          </div>
          <button ref={nextBtn} type="button" onClick={onNext} className={`${realmPrimary} w-full`}>
            {last ? Q.finish : Q.next}
          </button>
        </div>
      )}
    </div>
  );
}

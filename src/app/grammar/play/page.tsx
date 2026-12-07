"use client";

import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { fmt } from "@/i18n";
import { useQuizText } from "@/components/grammar/useQuizText";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { MissionTask, type AnswerRecord } from "@/components/grammar/MissionTask";
import { ForgeTask } from "@/components/grammar/ForgeTask";
import { ReadingToggles, useJaReading } from "@/components/grammar/useJaReading";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { QuestHud, useQuestStreak } from "@/components/learning/QuestHud";
import { sfx } from "@/lib/sfx";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { useJaVoice } from "@/components/grammar/useJaVoice";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { CHAPTERS, GRAMMAR_POINTS, grammarPoint, type ChapterDef } from "@/data/japanese";
import { Lesson } from "@/components/grammar/Lesson";
import { chapterRound, chapterStates, grammarMastery, learnedCards, reviewRound, type RoundItem } from "@/lib/japanese/progress";
import { recordGrammarAnswer, saveGrammarMistake } from "@/lib/db/grammar";
import { useLiveQuery } from "dexie-react-hooks";
import { getDB } from "@/lib/db";
import { masteryFor } from "@/lib/cards/mastery";
import { JA_VOCAB_THEME, jaKeyOf } from "@/data/japaneseVocab";
import { swapMission } from "@/lib/japanese/missionSwap";
import type { CardAttempt } from "@/types";

export default function GrammarPlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}

function Play() {
  const t = useQuizText();
  const G = t.grammar;
  const params = useSearchParams();
  const review = params.get("review") === "1";
  const chapterParam = params.get("chapter") as ChapterDef["id"] | null;
  const { attempts, japanese, today } = useGrammarData();
  // Answers on the Japanese word cards: the words being learned fill the missions' nouns.
  const wordAttempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(`theme-${JA_VOCAB_THEME}-`).toArray(), []);
  const { canSpeak } = useJaVoice();
  const [reading, setReading] = useJaReading();

  // The round is fixed when it starts, so live updates don't reshuffle it mid-way.
  const [round, setRound] = useState<{ items: RoundItem[]; before: Map<string, number>; lesson: ChapterDef | null } | null>(null);
  const [lessonDone, setLessonDone] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  // The cat, the streak and live EXP above each task (display only).
  const quest = useQuestStreak();
  const resetQuest = quest.reset;
  useEffect(() => resetQuest(), [roundKey, resetQuest]);
  const built = useRef(-1);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!attempts || !wordAttempts || built.current === roundKey) return;
    built.current = roundKey;
    const open = chapterStates(attempts).filter((c) => c.unlocked).map((c) => c.chapter.id);
    const chapter = chapterParam && open.includes(chapterParam) ? chapterParam : (open.at(-1) ?? "engine");
    const words = learningJa(wordAttempts);
    const items = (review ? reviewRound(attempts, today) : chapterRound(chapter, attempts, today)).map((it) => (it.type === "mission" ? { ...it, mission: swapMission(it.mission, words) } : it));
    // A chapter nobody has answered yet opens with its rules (teach → practise → master).
    const learned = learnedCards(attempts);
    const fresh = !review && GRAMMAR_POINTS.filter((g) => g.chapter === chapter).every((g) => !learned.has(g.id));
    setRound({ items, before: new Map([...grammarMastery(attempts)].map(([id, m]) => [id, m.level])), lesson: fresh ? (CHAPTERS.find((c) => c.id === chapter) ?? null) : null });
    setLessonDone(false);
    setIndex(0);
    setScore(0);
    startedAt.current = Date.now();
    // The words are read once per round, so a new answer doesn't change the sentence on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, roundKey, review, chapterParam, today, !!wordAttempts]);

  const timer = useStudyTimer(japanese && round && index < round.items.length ? { languageId: japanese.id, method: "chunks" } : null, today, IDLE_AFTER_MS.recall);

  if (!attempts || !round) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  if (!japanese)
    return (
      <RealmFrame>
        <p className="text-sm text-muted">{G.needJapanese}</p>
        <Link href="/languages/" className={`${realmPrimary} mt-4`}>
          {G.addJapanese}
        </Link>
      </RealmFrame>
    );

  const onAnswer = async (r: AnswerRecord) => {
    await recordGrammarAnswer({
      languageId: japanese.id,
      date: today,
      skill: r.skill,
      questionId: r.questionId,
      answer: r.answer,
      evidence: r.evidence,
      hintUsed: r.hintUsed,
      responseDurationMs: Date.now() - startedAt.current,
    });
    const item = round.items[index];
    if (r.mistake) await saveGrammarMistake({ missionId: item.type === "mission" ? item.mission.id : `forge-${item.verb}-${item.form}`, languageId: japanese.id, ...r.mistake }, today);
    // The tasks show their own feedback; the streak, the cat and the chime follow the saved answer.
    const right = r.evidence.length > 0 && r.evidence.every((e) => e.isCorrect);
    const combo = quest.react(right ? (r.hintUsed ? "assisted" : "correct") : "wrong");
    if (right) sfx.correct(combo);
    else sfx.wrong();
  };

  const onNext = (firstTry: boolean) => {
    if (firstTry) setScore((s) => s + 1);
    setIndex((i) => i + 1);
    quest.settle();
    startedAt.current = Date.now();
  };

  if (round.items.length === 0 || index >= round.items.length) {
    const now = grammarMastery(attempts);
    const ups = [...now].filter(([id, m]) => m.level > (round.before.get(id) ?? 1)).map(([id, m]) => ({ id, level: m.level }));
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center">
          <h1 className="text-2xl font-semibold">{G.roundDone}</h1>
          {round.items.length > 0 && <p className="mt-2 text-muted">{fmt(G.roundSummary, { c: score, n: round.items.length })}</p>}
          {ups.length > 0 && (
            <ul className="mt-5 space-y-2">
              {ups.map((u) => {
                const p = grammarPoint(u.id)!;
                return (
                  <li key={u.id} className="realm-glow rounded-xl bg-black/30 px-4 py-3 text-sm">
                    {fmt(G.levelUp, { card: p.titleEn, level: u.level })}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" className={realmPrimary} onClick={() => setRoundKey((k) => k + 1)}>
              {G.practiseAgain}
            </button>
            <Link href="/grammar/" className={realmSecondary}>
              {G.backWorkshop}
            </Link>
          </div>
        </div>
      </RealmFrame>
    );
  }

  const item = round.items[index];
  const last = index + 1 >= round.items.length;
  const chapterName = review ? t.nav.review : (() => {
    const c = CHAPTERS.find((x) => x.id === (item.type === "forge" ? "forge" : item.mission.chapter));
    return c ? (c.nameEn) : "";
  })();

  return (
    <RealmFrame backdrop={false}>
      <div className="mx-auto max-w-xl">
        <div className="mb-4 flex items-center justify-between gap-3 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Link href="/grammar/" aria-label={G.leave} title={G.leave} className="-ml-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-white/5 hover:text-text">
              <X className="size-5" aria-hidden />
            </Link>
            {chapterName}
          </span>
          <span className="flex items-center gap-3">
            <ReadingToggles reading={reading} onChange={setReading} kanaLabel={G.furigana} romajiLabel={G.romaji} />
            <span className="tabular-nums">{fmt(G.roundOf, { i: index + 1, n: round.items.length })}</span>
          </span>
        </div>
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-[var(--primary)] transition-[width] duration-300" style={{ width: `${(index / round.items.length) * 100}%` }} />
        </div>
        <QuestHud mood={quest.mood} streak={quest.streak} resetKey={roundKey} />
        <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />

        <section key={`${roundKey}-${index}`} className="realm-rise mt-3 rune-panel rounded-3xl p-5 sm:p-6">
          {round.lesson && !lessonDone && index === 0 ? (
            <Lesson chapter={round.lesson} canSpeak={canSpeak} onStart={() => setLessonDone(true)} />
          ) : item.type === "mission" ? (
            <MissionTask mission={item.mission} reading={reading} canSpeak={canSpeak} onAnswer={onAnswer} onNext={onNext} last={last} />
          ) : (
            <ForgeTask verbId={item.verb} form={item.form} reading={reading} canSpeak={canSpeak} onAnswer={onAnswer} onNext={onNext} last={last} />
          )}
        </section>
      </div>
    </RealmFrame>
  );
}

/** Japanese word cards answered at least once and not yet at the top level, by word key. */
function learningJa(attempts: CardAttempt[]): Set<string> {
  const by = new Map<string, CardAttempt[]>();
  for (const a of attempts) (by.get(a.cardId) ?? by.set(a.cardId, []).get(a.cardId)!).push(a);
  return new Set([...by].filter(([, rows]) => masteryFor(rows).level < 7).map(([id]) => jaKeyOf(id)!).filter(Boolean));
}

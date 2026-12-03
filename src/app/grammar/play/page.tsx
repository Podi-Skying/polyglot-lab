"use client";

import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { MissionTask, type AnswerRecord } from "@/components/grammar/MissionTask";
import { ForgeTask } from "@/components/grammar/ForgeTask";
import type { Reading } from "@/components/grammar/Jp";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { useJaVoice } from "@/components/grammar/useJaVoice";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { CHAPTERS, GRAMMAR_POINTS, grammarPoint, type ChapterDef } from "@/data/japanese";
import { Lesson } from "@/components/grammar/Lesson";
import { chapterRound, chapterStates, grammarMastery, learnedCards, reviewRound, type RoundItem } from "@/lib/japanese/progress";
import { recordGrammarAnswer, saveGrammarMistake } from "@/lib/db/grammar";

export default function GrammarPlayPage() {
  return (
    <Suspense>
      <Play />
    </Suspense>
  );
}

function Play() {
  const { t, locale } = useI18n();
  const G = t.grammar;
  const en = locale === "en";
  const params = useSearchParams();
  const review = params.get("review") === "1";
  const chapterParam = params.get("chapter") as ChapterDef["id"] | null;
  const { attempts, japanese, today } = useGrammarData();
  const { canSpeak, speak } = useJaVoice();
  const [reading, setReadingState] = useState<Reading>({ kana: true, romaji: false });
  // Remembered per browser; the page works the same without it.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("pl-ja-reading") ?? "null");
      if (saved && typeof saved.kana === "boolean" && typeof saved.romaji === "boolean") setReadingState(saved);
    } catch {
      // storage blocked: keep the default
    }
  }, []);
  const setReading = (next: Reading) => {
    setReadingState(next);
    try {
      localStorage.setItem("pl-ja-reading", JSON.stringify(next));
    } catch {
      // storage blocked: the choice lasts for this visit
    }
  };

  // The round is fixed when it starts, so live updates don't reshuffle it mid-way.
  const [round, setRound] = useState<{ items: RoundItem[]; before: Map<string, number>; lesson: ChapterDef | null } | null>(null);
  const [lessonDone, setLessonDone] = useState(false);
  const [roundKey, setRoundKey] = useState(0);
  const built = useRef(-1);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!attempts || built.current === roundKey) return;
    built.current = roundKey;
    const open = chapterStates(attempts).filter((c) => c.unlocked).map((c) => c.chapter.id);
    const chapter = chapterParam && open.includes(chapterParam) ? chapterParam : (open.at(-1) ?? "engine");
    const items = review ? reviewRound(attempts, today) : chapterRound(chapter, attempts, today);
    // A chapter nobody has answered yet opens with its rules (teach → practise → master).
    const learned = learnedCards(attempts);
    const fresh = !review && GRAMMAR_POINTS.filter((g) => g.chapter === chapter).every((g) => !learned.has(g.id));
    setRound({ items, before: new Map([...grammarMastery(attempts)].map(([id, m]) => [id, m.level])), lesson: fresh ? (CHAPTERS.find((c) => c.id === chapter) ?? null) : null });
    setLessonDone(false);
    setIndex(0);
    setScore(0);
    startedAt.current = Date.now();
  }, [attempts, roundKey, review, chapterParam, today]);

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
  };

  const onNext = (firstTry: boolean) => {
    if (firstTry) setScore((s) => s + 1);
    setIndex((i) => i + 1);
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
                    {fmt(G.levelUp, { card: en ? p.titleEn : p.title, level: u.level })}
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
    return c ? (en ? c.nameEn : c.name) : "";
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
            <label className="flex min-h-11 cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={reading.kana} onChange={(e) => setReading({ ...reading, kana: e.target.checked })} className="size-4 accent-[var(--primary)]" />
              {G.furigana}
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-1.5">
              <input type="checkbox" checked={reading.romaji} onChange={(e) => setReading({ ...reading, romaji: e.target.checked })} className="size-4 accent-[var(--primary)]" />
              {G.romaji}
            </label>
            <span className="tabular-nums">{fmt(G.roundOf, { i: index + 1, n: round.items.length })}</span>
          </span>
        </div>
        <div className="mb-5 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-[var(--primary)] transition-[width] duration-300" style={{ width: `${(index / round.items.length) * 100}%` }} />
        </div>
        <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />

        <section key={`${roundKey}-${index}`} className="realm-rise mt-3 rounded-3xl border border-white/10 bg-black/30 p-5 sm:p-6">
          {round.lesson && !lessonDone && index === 0 ? (
            <Lesson chapter={round.lesson} canSpeak={canSpeak} speak={(s) => void speak(s)} onStart={() => setLessonDone(true)} />
          ) : item.type === "mission" ? (
            <MissionTask mission={item.mission} reading={reading} canSpeak={canSpeak} speak={(s) => void speak(s)} onAnswer={onAnswer} onNext={onNext} last={last} />
          ) : (
            <ForgeTask verbId={item.verb} form={item.form} reading={reading} canSpeak={canSpeak} speak={(s) => void speak(s)} onAnswer={onAnswer} onNext={onNext} last={last} />
          )}
        </section>
      </div>
    </RealmFrame>
  );
}

"use client";

import { Loading } from "@/components/ui/Loading";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { fmt } from "@/i18n";
import { getDB } from "@/lib/db";
import { sfx } from "@/lib/sfx";
import { useQuizText } from "@/components/grammar/useQuizText";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { art } from "@/components/game/Art";
import { BossHpBar, CombatStage, ComboBadge, type Beat, type StageCast } from "@/components/battle/CombatHud";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { BattleTask } from "@/components/grammar/BattleTask";
import type { AnswerRecord } from "@/components/grammar/MissionTask";
import { ReadingToggles, useJaReading } from "@/components/grammar/useJaReading";
import { useJaVoice } from "@/components/grammar/useJaVoice";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { recordGrammarAnswer, saveGrammarMistake } from "@/lib/db/grammar";
import { chapterStates } from "@/lib/japanese/progress";
import { battleMissions, guardianHp } from "@/lib/japanese/battle";
import { swapMission } from "@/lib/japanese/missionSwap";
import { masteryFor } from "@/lib/cards/mastery";
import { JA_VOCAB_THEME, jaKeyOf } from "@/data/japaneseVocab";
import type { MissionDef } from "@/data/japanese";
import type { CardAttempt } from "@/types";

/** Inside the battle: Japanese and English only (quiz rule). */
const T = {
  title: "Particle Card Battle",
  intro: "Each guardian tells you what to say. Build the Japanese sentence from your hand and attack.",
  rules: [
    "Tap a noun card, then a particle card to pin it on: 本 + を.",
    "The nouns can go in any order; the particles carry the meaning.",
    "Finish with one verb card. Each verb card is one form: choose the one that fits.",
    "Some cards don't belong. Leave them in your hand.",
    "Wrong? One short hint, then attack again.",
    "Hit, then swap two nouns and hit again for a free-order combo.",
  ],
  start: "Start the battle",
  guardian: "Guardian",
  of: "{i} / {n}",
  won: "The guardian falls!",
  survived: "The guardian holds on, for now.",
  summary: "{c} of {n} sentences hit on the first try · {d} damage",
  keep: "Every answer is saved: the cards you missed come back in your review.",
  again: "Battle again",
  back: "Back to the workshop",
  leave: "Leave the battle",
  hp: "Guardian HP",
  combos: "{n} free-order combos",
} as const;

export default function GrammarBattlePage() {
  const t = useQuizText();
  const G = t.grammar;
  const { attempts, japanese, today } = useGrammarData();
  const wordAttempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(`theme-${JA_VOCAB_THEME}-`).toArray(), []);
  const { canSpeak } = useJaVoice();
  const [reading, setReading] = useJaReading();

  const [battle, setBattle] = useState<{ missions: MissionDef[]; hp: number } | null>(null);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [hp, setHp] = useState(0);
  const [dealt, setDealt] = useState(0);
  const [firsts, setFirsts] = useState(0);
  const [combos, setCombos] = useState(0);
  const [streak, setStreak] = useState(0);
  const [beat, setBeat] = useState<Beat>(null);
  const beatKey = useRef(0);
  const [battleKey, setBattleKey] = useState(0);
  const built = useRef(-1);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (!attempts || !wordAttempts || built.current === battleKey) return;
    built.current = battleKey;
    const open = chapterStates(attempts).filter((c) => c.unlocked && c.chapter.id !== "forge").map((c) => c.chapter.id);
    const words = learningJa(wordAttempts);
    const missions = battleMissions(open.length ? open : ["engine"]).map((m) => swapMission(m, words));
    const max = guardianHp(missions.length);
    setBattle({ missions, hp: max });
    setHp(max);
    setIndex(0);
    setDealt(0);
    setFirsts(0);
    setCombos(0);
    setStreak(0);
    setBeat(null);
    // The words are read once per battle, so a new answer doesn't change the guardians on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, battleKey, !!wordAttempts]);

  const timer = useStudyTimer(japanese && started && battle && index < battle.missions.length && hp > 0 ? { languageId: japanese.id, method: "chunks" } : null, today, IDLE_AFTER_MS.recall);

  if (!attempts || !battle) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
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
    await recordGrammarAnswer({ languageId: japanese.id, date: today, skill: r.skill, questionId: r.questionId, answer: r.answer, evidence: r.evidence, hintUsed: r.hintUsed, responseDurationMs: Date.now() - startedAt.current });
    if (r.mistake) await saveGrammarMistake({ missionId: battle.missions[index].id, languageId: japanese.id, ...r.mistake }, today);
    const right = r.evidence.length > 0 && r.evidence.every((e) => e.isCorrect);
    if (!right) {
      sfx.wrong();
      setStreak(0);
    }
  };
  const onHit = (damage: number, kind: "hit" | "combo") => {
    const next = kind === "hit" ? streak + 1 : streak;
    if (kind === "hit") setStreak(next);
    else setCombos((c) => c + 1);
    sfx.correct(next);
    setHp((h) => Math.max(0, h - damage));
    setDealt((d) => d + damage);
    setBeat({ kind: "attack", key: ++beatKey.current, damage, multiplier: kind === "combo" ? 1.5 : 1 });
  };
  const onNext = (firstTry: boolean) => {
    if (firstTry) setFirsts((f) => f + 1);
    setIndex((i) => i + 1);
    setBeat(null);
    startedAt.current = Date.now();
  };

  const n = battle.missions.length;
  const over = hp <= 0 || index >= n;

  if (!started)
    return (
      <RealmFrame backdrop={false}>
        <div className="realm-rise mx-auto max-w-xl rune-panel rounded-3xl p-5 sm:p-6" lang="en">
          <h1 className="font-display text-2xl">{T.title}</h1>
          <p className="mt-2 text-sm text-text/85">{T.intro}</p>
          <ul className="mt-4 space-y-1.5 text-sm">
            {T.rules.map((r) => (
              <li key={r} className="rounded-lg bg-black/25 px-3 py-2">{r}</li>
            ))}
          </ul>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <button type="button" className={`${realmPrimary} flex-1`} onClick={() => setStarted(true)}>{T.start}</button>
            <Link href="/grammar/" className={realmSecondary}>{T.back}</Link>
          </div>
        </div>
      </RealmFrame>
    );

  if (over)
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center" lang="en">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(hp <= 0 ? "hero-victory" : "hero-idle")} alt="" aria-hidden draggable={false} className="mx-auto size-40 object-contain" />
          <h1 className="mt-2 text-2xl font-semibold">{hp <= 0 ? T.won : T.survived}</h1>
          <p className="mt-2 text-muted">{fmt(T.summary, { c: firsts, n, d: dealt })}</p>
          {combos > 0 && <p className="mt-1 text-sm text-[var(--gold)]">{fmt(T.combos, { n: combos })}</p>}
          <p className="mt-3 text-sm text-muted">{T.keep}</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" className={realmPrimary} onClick={() => setBattleKey((k) => k + 1)}>{T.again}</button>
            <Link href="/grammar/" className={realmSecondary}>{T.back}</Link>
          </div>
        </div>
      </RealmFrame>
    );

  return (
    <RealmFrame backdrop={false}>
      <div className="mx-auto max-w-2xl" lang="en">
        <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
          <span className="flex items-center gap-1">
            <Link href="/grammar/" aria-label={T.leave} title={T.leave} className="-ml-2 inline-flex size-11 items-center justify-center rounded-full hover:bg-white/5 hover:text-text">
              <X className="size-5" aria-hidden />
            </Link>
            {T.title}
          </span>
          <span className="flex items-center gap-3">
            <ReadingToggles reading={reading} onChange={setReading} kanaLabel={G.furigana} romajiLabel={G.romaji} />
            <span className="tabular-nums">{fmt(T.of, { i: index + 1, n })}</span>
          </span>
        </div>
        <BossHpBar hp={hp} max={battle.hp} label={T.hp} />
        <CombatStage beat={beat} bossHp={hp / battle.hp} overlay={<ComboBadge combo={streak} multiplier={1} />} cast={castFor(index, n)} />
        <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />
        <section key={`${battleKey}-${index}`} className="realm-rise mt-3 rune-panel rounded-3xl p-5 sm:p-6">
          <BattleTask mission={battle.missions[index]} reading={reading} canSpeak={canSpeak} onAnswer={onAnswer} onHit={onHit} onNext={onNext} last={index + 1 >= n} />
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

/** The ink creatures take turns on the early missions; the Silent Book itself guards the last one. */
const INK_FOES = ["enemy-blot", "enemy-knot", "enemy-moth"];
const SHIORI = { idle: "hero-idle", attack: "hero-attack", hurt: "hero-hurt" };
function castFor(index: number, n: number): StageCast {
  return { hero: SHIORI, foe: index + 1 >= n ? "boss-silent-book" : INK_FOES[index % INK_FOES.length], arena: "bg-ja-battle" };
}

"use client";

import { Loading } from "@/components/ui/Loading";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Brush, Flame, Lightbulb, Swords, X, type LucideIcon } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { sfx } from "@/lib/sfx";
import { useQuizText } from "@/components/grammar/useQuizText";
import { RealmFrame, realmPrimary } from "@/components/game/ui";
import { art } from "@/components/game/Art";
import type { Beat } from "@/components/battle/CombatHud";
import { JbHelp, JbLanterns, JbPanel, JbScreen, JbStage, JbTimer, JbWave } from "@/components/grammar/jaBattleUi";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { BattleTask } from "@/components/grammar/BattleTask";
import type { AnswerRecord } from "@/components/grammar/MissionTask";
import { ReadingToggles, useJaReading } from "@/components/grammar/useJaReading";
import { useJaVoice } from "@/components/grammar/useJaVoice";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { recordGrammarAnswer, saveGrammarMistake } from "@/lib/db/grammar";
import { chapterStates } from "@/lib/japanese/progress";
import { advanceFoe, BATTLE_FOES, boonEarned, BOONS, intentOf, isBoon, LANTERNS, ORDER_COMBO, type Boon, battleMissions, buildDeck, dealFor, discardPlayed, firstFoe, strike, waveCleared, without, type CardKey, type FoeState, type Piles } from "@/lib/japanese/battle";
import { swapMission } from "@/lib/japanese/missionSwap";
import { masteryFor } from "@/lib/cards/mastery";
import { JA_VOCAB_THEME, jaKeyOf } from "@/data/japaneseVocab";
import type { MissionDef } from "@/data/japanese";
import type { Part } from "@/lib/japanese/sentence";
import type { CardAttempt } from "@/types";

/** The boons (docs/CARD_BATTLE_MECHANICS.md 三-6): one is picked after a good battle and used in the next. */
const BOON: Record<Boon, { name: string; text: string; Icon: LucideIcon }> = {
  lantern: { name: "Spare Lantern", text: "Start the next battle with 4 lanterns.", Icon: Flame },
  insight: { name: "Insight", text: "After your first fizzle on a sentence, the hint opens by itself.", Icon: Lightbulb },
  brush: { name: "Ink Brush", text: "Free-order combos deal double damage.", Icon: Brush },
};
/** The picked boon waits here (this browser only) until the next battle starts. */
const BOON_KEY = "pl-jb-boon";

/** Inside the battle: Japanese and English only (quiz rule). */
const T = {
  title: "Particle Card Battle",
  intro: "Three ink creatures, then the Silent Book. Each one tells you what to say: build the Japanese sentence from your hand and attack.",
  rules: [
    "Tap a noun card, then a particle card to pin it on: 本 + を.",
    "The nouns can go in any order; the particles carry the meaning.",
    "Finish with one verb card. Each verb card is one form: choose the one that fits.",
    "Some cards don't belong. Leave them in your hand: it carries over to the next foe.",
    "Each card is used once. After a sentence its cards go to the discard pile and you draw back up to 7.",
    "Wrong? One short hint, then attack again.",
    "A clean hit fells an ink creature. A hit on the second try only wounds it: it stays for another sentence.",
    "Each foe must fall before the next one steps out. The Silent Book takes two clean hits.",
    "Hit, then swap two nouns and hit again for a free-order combo.",
    "The mark over a foe shows what its sentence turns on. The Silent Book blots out the pictures on your cards.",
    "Shiori has three lanterns. A sentence missed twice puts one out. The battle goes on; the lanterns left set your rating.",
  ],
  start: "Start the battle",
  guardian: "Guardian",
  of: "{i}",
  won: "The Silent Book falls! The ink is cleared.",
  survived: "The ink holds on, for now.",
  rating: "Lanterns left: {n} / {m}",
  ratings: { dark: "In the dark: the ink got through every lantern.", flicker: "A lantern flickers on.", steady: "Steady light.", bright: "Lantern-bright!" },
  summary: "{c} of {n} sentences hit on the first try · {d} damage",
  felled: "{k} of {m} foes felled",
  keep: "Every answer is saved: the cards you missed come back in your review.",
  again: "Battle again",
  back: "Back to the workshop",
  leave: "Leave the battle",
  hp: "Foe HP",
  boonPick: "You earned a boon for your next battle. Pick one:",
  boonSkip: "Skip",
  boonReady: "{name} is ready for your next battle.",
  boonMissed: "Hit at least half the sentences on the first try to earn a boon.",
  boonActive: "Boon: {name}. {text}",
  wave: "Foes",
  lanterns: "Lanterns",
  combos: "{n} free-order combos",
} as const;

export default function GrammarBattlePage() {
  const t = useQuizText();
  const G = t.grammar;
  const { attempts, japanese, today } = useGrammarData();
  const wordAttempts = useLiveQuery(() => getDB().cardAttempts.where("cardId").startsWith(`theme-${JA_VOCAB_THEME}-`).toArray(), []);
  const { canSpeak } = useJaVoice();
  const [reading, setReading] = useJaReading();
  const timerNote = useI18n().t.learn.evidence.timerNote;

  const [battle, setBattle] = useState<{ missions: MissionDef[] } | null>(null);
  const [piles, setPiles] = useState<Piles>({ draw: [], hand: [], discard: [] });
  const [fresh, setFresh] = useState<CardKey[]>([]);
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [foe, setFoe] = useState<FoeState>(firstFoe);
  const [lights, setLights] = useState(LANTERNS);
  const [boon, setBoon] = useState<Boon | null>(null);
  const [picked, setPicked] = useState<Boon | "skip" | null>(null);
  const [hurt, setHurt] = useState(0);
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
    setBattle({ missions });
    const dealt = missions.length ? dealFor(buildDeck(missions, open.length ? open : ["engine"]), missions[0]) : { draw: [], hand: [], discard: [] };
    setPiles(dealt);
    setFresh(dealt.hand);
    setFoe(firstFoe());
    // A boon picked after the last battle is used up by this one.
    let ready: Boon | null = null;
    try {
      const saved = localStorage.getItem(BOON_KEY);
      if (isBoon(saved)) ready = saved;
      localStorage.removeItem(BOON_KEY);
    } catch {
      /* storage blocked: no boon */
    }
    setBoon(ready);
    setPicked(null);
    setLights(LANTERNS + (ready === "lantern" ? 1 : 0));
    setIndex(0);
    setDealt(0);
    setFirsts(0);
    setCombos(0);
    setStreak(0);
    setBeat(null);
    // The words are read once per battle, so a new answer doesn't change the guardians on screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts, battleKey, !!wordAttempts]);

  const timer = useStudyTimer(japanese && started && battle && index < battle.missions.length && !waveCleared(foe) ? { languageId: japanese.id, method: "chunks" } : null, today, IDLE_AFTER_MS.recall);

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
    // A foe already down takes nothing more (a combo after the felling hit still counts as a combo).
    const landed = Math.min(damage, foe.hp);
    setFoe((f) => strike(f, damage));
    setDealt((d) => d + landed);
    setBeat({ kind: "attack", key: ++beatKey.current, damage: landed, multiplier: kind === "combo" ? 1.5 : 1 });
  };
  const choose = (b: Boon | "skip") => {
    setPicked(b);
    try {
      if (b === "skip") localStorage.removeItem(BOON_KEY);
      else localStorage.setItem(BOON_KEY, b);
    } catch {
      /* storage blocked: the boon is lost */
    }
  };
  const onBlocked = () => {
    setLights((l) => Math.max(0, l - 1));
    setHurt((h) => h + 1);
    setStreak(0);
  };
  const onNext = (firstTry: boolean, played: Part[]) => {
    if (firstTry) setFirsts((f) => f + 1);
    // The sentence's cards go to the discard pile; the rest of the hand stays, and the next foe's cards are drawn.
    const after = discardPlayed(piles, played);
    const upcoming = battle.missions[index + 1];
    const dealt = upcoming ? dealFor(after, upcoming) : after;
    setPiles(dealt);
    setFresh(without(dealt.hand, after.hand));
    setIndex((i) => i + 1);
    setFoe(advanceFoe);
    setBeat(null);
    startedAt.current = Date.now();
  };

  const n = battle.missions.length;
  const won = waveCleared(foe);
  const over = won || index >= n;
  const maxLights = LANTERNS + (boon === "lantern" ? 1 : 0);
  const out = BATTLE_FOES[foe.at];
  const down = !!out && foe.hp <= 0;
  const felled = foe.at + (down ? 1 : 0);

  const help = <JbHelp title={T.title} rules={T.rules} />;

  if (!started)
    return (
      <JbScreen grid={false}>
        <JbPanel as="section" className="jb-dialog realm-rise">
          <h1 className="jb-heading">
            <span lang="ja" className="jb-jp">助詞バトル</span>
            <span className="block text-base font-normal text-[#cbbfa8]">{T.title}</span>
          </h1>
          <p className="mt-3 text-sm text-[#efe6d2]/90">{T.intro}</p>
          {boon && <p className="mt-2 text-sm text-[var(--gold)]">{fmt(T.boonActive, { name: BOON[boon].name, text: BOON[boon].text })}</p>}
          <ul className="jb-rules mt-3">
            {T.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
            <Link href="/grammar/" className="jb-pill">
              {T.back}
            </Link>
            <button type="button" className="jb-attack jb-attack--inline" style={{ backgroundImage: `url(${art("ui-attack")})` }} onClick={() => setStarted(true)}>
              <Swords className="size-6" aria-hidden />
              <span className="jb-attack__label">{T.start}</span>
            </button>
          </div>
        </JbPanel>
      </JbScreen>
    );

  if (over)
    return (
      <JbScreen grid={false}>
        <JbPanel as="section" className="jb-dialog realm-rise text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(won ? "hero-victory" : lights <= 0 ? "hero-hurt" : "hero-idle")} alt="" aria-hidden draggable={false} className="mx-auto -mt-2 size-36 object-contain" />
          <h1 className="jb-heading mt-1">{won ? T.won : T.survived}</h1>
          <div className="mt-2 flex flex-col items-center gap-1">
            <JbLanterns lit={lights} total={maxLights} label={fmt(T.rating, { n: lights, m: maxLights })} />
            <p className="text-sm text-[var(--gold)]">
              {fmt(T.rating, { n: lights, m: maxLights })} · {T.ratings[lights <= 0 ? "dark" : lights >= maxLights ? "bright" : lights * 2 >= maxLights ? "steady" : "flicker"]}
            </p>
          </div>
          <p className="mt-2 text-[#efe6d2]/90">{fmt(T.felled, { k: Math.min(foe.at, BATTLE_FOES.length), m: BATTLE_FOES.length })}</p>
          <p className="mt-1 text-[#efe6d2]/90">{fmt(T.summary, { c: firsts, n: index, d: dealt })}</p>
          {combos > 0 && <p className="mt-1 text-sm text-[var(--gold)]">{fmt(T.combos, { n: combos })}</p>}
          <p className="mt-3 text-sm text-[#cbbfa8]">{T.keep}</p>
          {boonEarned(firsts, index) ? (
            picked === null ? (
              <div className="mt-4">
                <p className="text-sm text-[#efe6d2]/90">{T.boonPick}</p>
                <div className="jb-boons mt-2">
                  {BOONS.map((b) => {
                    const { name, text, Icon } = BOON[b];
                    return (
                      <button key={b} type="button" className="jb-boon" onClick={() => choose(b)}>
                        <Icon className="size-6 text-[var(--gold)]" aria-hidden />
                        <span className="font-semibold">{name}</span>
                        <span className="text-xs text-[#cbbfa8]">{text}</span>
                      </button>
                    );
                  })}
                </div>
                <button type="button" className="jb-pill mt-2" onClick={() => choose("skip")}>
                  {T.boonSkip}
                </button>
              </div>
            ) : (
              picked !== "skip" && <p className="mt-3 text-sm text-[var(--gold)]">{fmt(T.boonReady, { name: BOON[picked].name })}</p>
            )
          ) : (
            <p className="mt-3 text-xs text-[#cbbfa8]">{T.boonMissed}</p>
          )}
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/grammar/" className="jb-pill">
              {T.back}
            </Link>
            <button type="button" className="jb-attack jb-attack--inline" style={{ backgroundImage: `url(${art("ui-attack")})` }} onClick={() => setBattleKey((k) => k + 1)}>
              <Swords className="size-6" aria-hidden />
              <span className="jb-attack__label">{T.again}</span>
            </button>
          </div>
        </JbPanel>
      </JbScreen>
    );

  return (
    <JbScreen>
      <header className="jb-top">
        <span className="jb-plate">
          <Link href="/grammar/" aria-label={T.leave} title={T.leave} className="jb-chip jb-chip--icon">
            <X className="size-5" aria-hidden />
          </Link>
          <span lang="ja" className="jb-jp hidden whitespace-nowrap min-[420px]:inline">助詞バトル</span>
          <span className="hidden text-xs text-[#cbbfa8] lg:inline">{T.title}</span>
          <JbWave label={T.wave} felled={felled} foes={BATTLE_FOES} />
          <JbLanterns lit={lights} total={maxLights} label={T.lanterns} />
          {boon && boon !== "lantern" && (
            <span className="jb-chip jb-chip--icon jb-chip--boon" title={fmt(T.boonActive, { name: BOON[boon].name, text: BOON[boon].text })} aria-label={fmt(T.boonActive, { name: BOON[boon].name, text: BOON[boon].text })}>
              {(() => {
                const Icon = BOON[boon].Icon;
                return <Icon className="size-4" aria-hidden />;
              })()}
            </span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <ReadingToggles reading={reading} onChange={setReading} kanaLabel={G.furigana} romajiLabel={G.romaji} />
          <JbTimer activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} note={timerNote} />
          {help}
        </span>
      </header>
      <JbStage foe={out.art} boss={out.boss} hp={foe.hp} max={out.max} hpLabel={T.hp} beat={beat?.kind === "attack" ? beat : null} hurt={hurt} combo={streak} intents={[intentOf(battle.missions[index]), ...(out.boss ? (["ink"] as const) : [])]} />
      <BattleTask
        key={`${battleKey}-${index}`}
        mission={battle.missions[index]}
        index={fmt(T.of, { i: index + 1 })}
        reading={reading}
        canSpeak={canSpeak}
        onAnswer={onAnswer}
        onHit={onHit}
        onNext={onNext}
        foeDown={down}
        inked={out.boss}
        comboDamage={ORDER_COMBO * (boon === "brush" ? 2 : 1)}
        autoHint={boon === "insight"}
        onBlocked={onBlocked}
        held={piles.hand}
        fresh={fresh}
        piles={{ draw: piles.draw.length, discard: piles.discard.length }}
        last={(down && out.boss) || index + 1 >= n}
      />
    </JbScreen>
  );
}

/** Japanese word cards answered at least once and not yet at the top level, by word key. */
function learningJa(attempts: CardAttempt[]): Set<string> {
  const by = new Map<string, CardAttempt[]>();
  for (const a of attempts) (by.get(a.cardId) ?? by.set(a.cardId, []).get(a.cardId)!).push(a);
  return new Set([...by].filter(([, rows]) => masteryFor(rows).level < 7).map(([id]) => jaKeyOf(id)!).filter(Boolean));
}

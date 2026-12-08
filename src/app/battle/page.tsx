"use client";

import { definitionOf } from "@/lib/cards/training";
import { Loading } from "@/components/ui/Loading";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Lightbulb, Shield, Swords } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { useNames } from "@/lib/names";
import { getDB } from "@/lib/db";
import { bossById, themeById, themeCardId } from "@/data/realms";
import { optionsFor } from "@/lib/cards/battle";
import { fillBlank } from "@/lib/cards/answer";
import { abandonBattle, answerBattle, retryBattle, type BattleAnswerResult } from "@/lib/db/cards";
import { comboMultiplier, intentFor, playerHpOf, playerMaxHpOf } from "@/lib/cards/combat";
import { BossHpBar, CombatStage, ComboBadge, Hearts, IntentChip, SkillChip, useCombatText, type Beat } from "@/components/battle/CombatHud";
import { useAppData } from "@/components/layout/AppProvider";
import { TodayNext } from "@/components/learning/RoundReport";
import { CardTile, Meter, RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { CatExplorer } from "@/components/game/Art";
import { SayButton } from "@/components/game/SayButton";
import { useGameData } from "@/components/game/useGameData";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { fx, fxLevel } from "@/lib/fx";
import { sfx } from "@/lib/sfx";
import { BossIntro, BossSpeech, PhaseBanner } from "@/components/fx/BossIntro";
import { bossStory } from "@/data/bossStory";
import { RewardChest } from "@/components/fx/RewardChest";
import { useFxText } from "@/components/fx/text";

export default function BattlePage() {
  return (
    <Suspense>
      <Battle />
    </Suspense>
  );
}

function Battle() {
  const { t, locale } = useI18n();
  const N = useNames();
  const G = t.learn.game;
  const runId = useSearchParams().get("run") ?? "";
  const router = useRouter();
  const { today } = useAppData();
  const { data } = useGameData();
  const live = useLiveQuery(async () => {
    const db = getDB();
    const run = await db.battleRuns.get(runId);
    const events = run ? await db.battleEvents.where("battleRunId").equals(run.id).toArray() : [];
    return { run, events };
  }, [runId]);

  const [answer, setAnswer] = useState("");
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<BattleAnswerResult | null>(null);
  const [shown, setShown] = useState<{ cursor: number; questionId: string } | null>(null);
  const [beat, setBeat] = useState<Beat>(null);
  // After a wrong answer the saved hearts are already lower; the screen keeps the old count until the
  // boss's attack plays, so the explanation is read first and the hit comes after.
  const [heartsShown, setHeartsShown] = useState<number | null>(null);
  const [enemyActing, setEnemyActing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  // Blocks a second tap while the first answer is being saved (the cursor check in answerBattle is the
  // final guard; this keeps the screen from even trying).
  const locked = useRef(false);
  const beatKey = useRef(0);
  const C = useCombatText();
  // The next action takes focus without scrolling, so the stage (attack, hit, damage) stays in view.
  const focusInPlace = useCallback((el: HTMLButtonElement | null) => el?.focus({ preventScroll: true }), []);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const X = useFxText();
  // The entrance plays once per run, before its first answer.
  const [introSeen, setIntroSeen] = useState(() => {
    try {
      return typeof window !== "undefined" && sessionStorage.getItem(`pl-intro-${runId}`) === "1";
    } catch {
      return false;
    }
  });
  const lastPhase = useRef<number | null>(null);
  const [phaseBanner, setPhaseBanner] = useState<{ key: number; idx: number; ms: number } | null>(null);
  const [speech, setSpeech] = useState<{ key: number; line: string } | null>(null);
  useEffect(() => {
    if (!speech) return;
    const t = window.setTimeout(() => setSpeech(null), 3700);
    return () => window.clearTimeout(t);
  }, [speech]);
  // The banner fades out in its own animation; take it out of the page once it has.
  useEffect(() => {
    if (!phaseBanner) return;
    const t = window.setTimeout(() => setPhaseBanner(null), phaseBanner.ms);
    return () => window.clearTimeout(t);
  }, [phaseBanner]);

  const run = live?.run;
  const boss = run && bossById(run.bossId);
  const story = boss ? bossStory(boss.id, locale) : undefined;
  const theme = boss && themeById(boss.themeId);
  // While feedback is on screen, keep showing the question that was answered.
  const cursor = shown?.cursor ?? run?.cursor ?? 0;
  const questionId = shown?.questionId ?? run?.questionIds[cursor];
  const q = boss?.questions.find((x) => x.id === questionId);
  const options = useMemo(() => (q?.type === "context_selection" ? optionsFor(q) : []), [q]);
  const playing = run?.status === "in_progress" || !!shown;

  useStudyTimer(playing && run ? { languageId: run.languageId, method: "vocabulary" } : null, today, IDLE_AFTER_MS.recall);

  useEffect(() => {
    if (q && q.type !== "context_selection" && !result) inputRef.current?.focus();
  }, [q, result]);
  // When the entrance ends (played or skipped), focus goes straight back to the question,
  // after the battle has stopped being inert.
  useEffect(() => {
    if (introSeen) (inputRef.current ?? document.querySelector<HTMLElement>("[data-fx-key] button, button[data-fx-key]"))?.focus();
  }, [introSeen]);

  if (!live || !data) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;
  if (!run || !boss || !theme)
    return (
      <RealmFrame>
        <p>{G.noRun}</p>
        <Link href="/" className={`${realmPrimary} mt-4`}>
          {G.backWorld}
        </Link>
      </RealmFrame>
    );

  // Turn order: validate and save (answerBattle: grading, damage, hearts, rewards, all in one
  // transaction) → show the result → animate. Animations only replay what was saved.
  const submit = async (value: string) => {
    if (result || !q || locked.current) return;
    locked.current = true;
    const heartsBefore = playerHpOf(run);
    let r: BattleAnswerResult | null = null;
    try {
      r = await answerBattle(run.id, run.cursor, value, hint, today);
    } finally {
      if (!r) locked.current = false;
    }
    if (!r) return;
    setShown({ cursor: run.cursor, questionId: q.id });
    setResult(r);
    if (r.correct) setBeat({ kind: "attack", key: ++beatKey.current, damage: r.damage, multiplier: r.multiplier });
    else setHeartsShown(heartsBefore);
    requestAnimationFrame(() => {
      const answerEl = q.type === "context_selection" ? document.querySelector(`[data-fx-key="${value}"]`) : inputRef.current;
      const mark = document.querySelector("[data-fx-mark]");
      if (r.correct) fx.success(answerEl, mark, r.combo);
      else fx.error(answerEl, mark);
      // The slash only; the stage shows the damage number itself.
      if (r.damage > 0) fx.hit(document.querySelector("[data-fx-boss]"), 0);
    });
  };
  const next = () => {
    setShown(null);
    setResult(null);
    setAnswer("");
    setHint(false);
    setBeat(null);
    setHeartsShown(null);
    setEnemyActing(false);
    locked.current = false;
  };
  // After a wrong answer: the boss acts as announced, the hearts drop, then the next turn starts.
  const takeHit = () => {
    if (!result || enemyActing) return;
    setEnemyActing(true);
    setBeat({ kind: "enemy", key: ++beatKey.current, hearts: result.playerDamage });
    sfx.hurt();
    setHeartsShown(null);
    window.setTimeout(next, fxLevel() === "reduced" ? 450 : 900);
  };

  if (!playing) return renderResults();

  const phaseIdx = boss.phases.findIndex((p) => p.type === q?.type);
  // A new phase gets a short banner (not the first one: the entrance already introduced the fight).
  if (lastPhase.current !== null && phaseIdx !== lastPhase.current && phaseIdx > 0) {
    lastPhase.current = phaseIdx;
    queueMicrotask(() => setPhaseBanner({ key: Date.now(), idx: phaseIdx, ms: story?.phases[phaseIdx] ? 2700 : 1300 }));
  } else if (lastPhase.current === null) lastPhase.current = phaseIdx;
  const showIntro = !introSeen && run.status === "in_progress" && run.cursor === 0 && live.events.length === 0;
  const endIntro = () => {
    try {
      sessionStorage.setItem(`pl-intro-${runId}`, "1");
    } catch {
      // fine: it may play again on reload
    }
    setIntroSeen(true);
    // After its entrance the guardian speaks its opening line over the stage for a moment.
    if (story) setSpeech({ key: Date.now(), line: story.intro });
  };
  const hp = result ? result.run.currentBossHp : run.currentBossHp;
  const shownRun = result?.run ?? run;
  const hearts = heartsShown ?? playerHpOf(shownRun);
  const intent = q ? intentFor(boss, q) : null;
  const word = q && theme.words.find((w) => w.key === q.answer);
  const cardOf = (key: string) => data.vocabulary.find((v) => v.id === themeCardId(theme.id, key));

  return (
    <RealmFrame backdrop={false} className="!pb-10">
      {showIntro && <BossIntro name={N.boss(boss)} status={`${X.bossEncounter} · ${fmt(X.bossPhase, { n: boss.phases.length, hp: run.maxHp })}`} onDone={endIntro} />}
      {/* While the entrance plays, the battle underneath can't be focused, typed into or tapped,
          so skipping the intro can never answer a question. */}
      <div className="mx-auto max-w-xl" inert={showIntro || undefined}>
        {/* Boss status */}
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-semibold">{N.boss(boss)}</span>
          {confirmLeave ? (
            <span className="flex items-center gap-2 text-xs">
              <span className="text-muted">{G.leaveConfirm}</span>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-lg px-3 text-[var(--error)] hover:bg-white/5"
                onClick={async () => {
                  await abandonBattle(run.id);
                  router.push(`/boss/?id=${boss.id}`);
                }}
              >
                {G.leave}
              </button>
              <button type="button" className="inline-flex min-h-11 items-center rounded-lg px-3 text-muted hover:bg-white/5" onClick={() => setConfirmLeave(false)}>
                {t.learn.common.cancel}
              </button>
            </span>
          ) : (
            <button type="button" className="-mr-2 inline-flex min-h-11 items-center rounded-lg px-3 text-sm text-muted hover:bg-white/5 hover:text-text" onClick={() => setConfirmLeave(true)}>
              {G.leave}
            </button>
          )}
        </div>
        <div className="mt-2">
          <BossHpBar hp={hp} max={run.maxHp} label={G.bossHp} />
        </div>

        {/* Stage: the explorer's hearts and combo on the left, the boss's next move on the right. */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Hearts hp={hearts} max={playerMaxHpOf(shownRun)} />
            <ComboBadge combo={shownRun.combo ?? 0} multiplier={comboMultiplier(shownRun.combo ?? 0, shownRun.skill)} />
            <SkillChip skill={shownRun.skill} freeHints={shownRun.freeHints} />
          </div>
          {intent && <IntentChip intent={intent} active={!!result && !result.correct} />}
        </div>
        <CombatStage
          beat={beat}
          bossHp={hp / run.maxHp}
          overlay={
            <>
              {phaseBanner && <PhaseBanner key={phaseBanner.key} label={G.phaseNames[phaseBanner.idx]} line={story?.phases[phaseBanner.idx]} />}
              {speech && !phaseBanner && <BossSpeech key={speech.key} line={speech.line} />}
            </>
          }
        />

        {/* Question */}
        {q && (
          <section key={q.id} className="realm-rise mt-3 rune-panel rounded-3xl p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-xs font-semibold tracking-wide text-[var(--gold)]">{G.phaseNames[phaseIdx]}</p>
              <p className="text-xs tabular-nums text-muted">
                {cursor + 1} / {run.questionIds.length}
              </p>
            </div>
            <p className="mt-0.5 text-xs text-muted">{G.phaseHelp[phaseIdx]}</p>
            {(() => {
              const sentence = result && word ? fillBlank(q.prompt, word.word) : q.prompt;
              return (
                <div className="mt-3 flex items-start gap-2">
                  <p lang="en" className="flex-1 text-lg leading-relaxed">{sentence}</p>
                  <SayButton text={sentence} className="-mt-1 -mr-2" />
                </div>
              );
            })()}
            {/* English-only cue: the theme's own definition, else the dictionary's (never a Chinese gloss). */}
            {(() => {
              if (q.type === "context_selection" || result) return null;
              const card = cardOf(q.answer);
              const cue = q.gloss ?? (card ? definitionOf(card) : undefined);
              if (!cue) return null;
              return (
                <div className="mt-2 flex items-start gap-1 rounded-xl border-l-2 border-[var(--primary)]/60 bg-white/5 py-1 pr-1 pl-3 text-sm text-text/85">
                  <p lang="en" className="flex-1 py-1">
                    <span className="mr-1 text-xs tracking-wide text-muted uppercase">{G.definitionCue}</span>
                    {cue}
                  </p>
                  <SayButton text={cue} className="size-9" />
                </div>
              );
            })()}

            {q.type === "context_selection" ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                {options.map((key) => {
                  const card = cardOf(key);
                  const w = theme.words.find((x) => x.key === key);
                  if (!w) return null;
                  const isAnswer = key === q.answer;
                  const tone = result ? (isAnswer ? "ring-2 ring-[var(--success)]" : "opacity-40") : "";
                  return card ? (
                    <div key={key} className={`rounded-2xl ${tone}`} data-fx-key={key}>
                      <CardTile card={{ ...card, translation: "" }} mastery={data.mastery.get(card.id)} compact onClick={() => void submit(key)} disabled={!!result} />
                    </div>
                  ) : (
                    <button
                      key={key}
                      type="button"
                      disabled={!!result}
                      data-fx-key={key}
                      onClick={() => void submit(key)}
                      className={`min-h-16 rounded-2xl border border-white/10 bg-white/5 p-3 text-left font-semibold ${tone}`}
                    >
                      {w.word}
                    </button>
                  );
                })}
              </div>
            ) : (
              <form
                className="mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit(answer);
                }}
              >
                <label htmlFor="battle-answer" className="sr-only">
                  {G.yourAnswer}
                </label>
                <input
                  id="battle-answer"
                  ref={inputRef}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  disabled={!!result}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder={hint && word ? fmt(G.hintShown, { c: word.word[0] }) : G.yourAnswer}
                  className="h-14 w-full rounded-xl border border-white/15 bg-black/30 px-4 text-xl text-text placeholder:text-muted focus:border-[var(--primary)] focus:outline-none"
                />
                {!result && (
                  <div className="mt-3 flex gap-2">
                    <button type="submit" disabled={!answer.trim()} className={`${realmPrimary} flex-1`}>
                      <Swords className="size-5" aria-hidden />
                      {G.check}
                    </button>
                    {!hint && (
                      <button type="button" onClick={() => setHint(true)} className={realmGhost}>
                        <Lightbulb className="size-4" aria-hidden />
                        {G.hint}
                      </button>
                    )}
                  </div>
                )}
              </form>
            )}

            {result && (
              <div className="realm-rise mt-4">
                {word && (
                  <p
                    role="status"
                    className={`rounded-xl border px-4 py-3 text-sm ${result.correct ? "border-[var(--success)]/40 bg-[var(--success)]/10" : "border-[var(--error)]/40 bg-[var(--error)]/10"}`}
                  >
                    <span data-fx-mark className="mr-1 inline-block" aria-hidden>
                      {result.correct ? "✓" : "✕"}
                    </span>
                    {result.synonym ? (
                      <span className="font-semibold text-[var(--success)]">{fmt(G.synonym, { w: word.word })} </span>
                    ) : result.correct ? (
                      <span className="font-semibold text-[var(--success)]">{G.correctShort} </span>
                    ) : result.typo ? (
                      fmt(G.typo, { w: word.word })
                    ) : (
                      fmt(G.wrong, { w: word.word })
                    )}
                    <span lang="en" className="mt-1 block text-text/80">
                      {!result.correct && <span className="mr-1 text-xs tracking-wide text-muted uppercase">{C.explain}</span>}
                      <b>{word.word}</b>: {word.definition}
                    </span>
                  </p>
                )}
                {result.correct || result.playerDamage === 0 ? (
                  <button type="button" ref={focusInPlace} onClick={next} className={`${realmPrimary} mt-3 w-full`}>
                    {result.run.status === "in_progress" ? G.next : G.finish}
                  </button>
                ) : (
                  <>
                    {intent && (
                      <p className="mt-3 text-center text-sm text-[#e89aa1]" aria-live="polite">
                        {fmt(C.bossActs, { move: C.intents[intent.kind] })} −{result.playerDamage} ♥
                      </p>
                    )}
                    <button type="button" ref={focusInPlace} disabled={enemyActing} onClick={takeHit} className={`${realmPrimary} mt-2 w-full`}>
                      <Shield className="size-5" aria-hidden />
                      {C.takeHit}
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </RealmFrame>
  );

  function renderResults() {
    const events = live!.events;
    const won = run!.status === "victory";
    const firstClear = won && !data!.battleRuns.some((r) => r.bossId === boss!.id && r.status === "victory" && r.id !== run!.id && r.startedAt < run!.startedAt);
    const byPhase = boss!.phases.map((_, i) => {
      const ev = events.filter((e) => e.phase === i);
      return ev.length ? Math.round((100 * ev.filter((e) => e.answerCorrect).length) / ev.length) : null;
    });
    const missed = [...new Set(events.filter((e) => !e.answerCorrect).map((e) => e.cardId))]
      .map((id) => data!.vocabulary.find((v) => v.id === id))
      .filter((v) => !!v);
    // Words answered right in this fight and never missed in it: the learning this victory stands on.
    const missedIds = new Set(events.filter((e) => !e.answerCorrect).map((e) => e.cardId));
    const strengthened = new Set(events.filter((e) => e.answerCorrect && !missedIds.has(e.cardId)).map((e) => e.cardId)).size;
    const trainMissed = `/train/?ids=${missed.map((v) => v.id).join(",")}`;
    const outOfHearts = run!.status === "defeat" && playerHpOf(run!) <= 0;
    const fightAgain = async () => {
      setRetrying(true);
      try {
        const id = await retryBattle(run!.id, today);
        router.push(id ? `/battle/?run=${id}` : `/boss/?id=${boss!.id}`);
      } finally {
        setRetrying(false);
      }
    };
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center">
          <CatExplorer pose={won ? "victory" : "defeat"} className="mx-auto h-48 w-40" />
          <h1 className={`mt-2 text-3xl font-semibold ${won ? "text-[var(--gold)]" : ""}`}>{won ? G.victory : G.defeat}</h1>
          <p className="mt-2 text-sm text-muted">{won ? G.victoryBody : G.defeatBody}</p>
          {/* The boss's story: a memory after a victory, its parting line after a defeat. */}
          {story && run!.status !== "abandoned" && (
            <div className="story-quote">
              {won && <p className="font-display mb-1 text-sm text-[var(--gold)]">{story.victoryTitle}</p>}
              <p>{won ? story.victory : story.defeat}</p>
            </div>
          )}
          {/* A victory is a completed quest: the chest shows the run's saved EXP and a first clear only if it is one. */}
          {won ? (
            <div className="mt-4">
              <RewardChest
                title={X.rewardTitle}
                rewards={[
                  { label: X.rewardExp, value: `+${run!.earnedExp}` },
                  { label: X.rewardQuest, value: `${N.boss(boss!)} · ${X.rewardDone}`, tone: "blue" },
                  ...(strengthened > 0 ? [{ label: C.victoryMastery, value: fmt(C.victoryMasteryValue, { n: strengthened }), tone: "blue" as const }] : []),
                  ...((run!.bestCombo ?? 0) >= 2 ? [{ label: C.bestCombo, value: `×${run!.bestCombo}`, tone: "gold" as const }] : []),
                  ...(firstClear ? [{ label: G.firstClear, value: "✓", tone: "violet" as const }] : []),
                ]}
              />
            </div>
          ) : (
            run!.status !== "abandoned" && (
              <>
                <p className="mt-3 text-sm">{outOfHearts ? C.defeatHearts : C.defeatTurns}</p>
                <p className="mt-1 text-xs text-muted">{C.defeatKeep}</p>
                <p className="mt-3 text-lg font-semibold text-[var(--success)]">{fmt(G.earned, { n: run!.earnedExp })}</p>
              </>
            )
          )}
        </div>

        {/* After a defeat the way forward is the words that slipped: train exactly those first (PRACTICE_FLOW §6). */}
        {!won && missed.length > 0 && (
          <Link href={trainMissed} className={`${realmPrimary} mx-auto mt-6 flex max-w-lg`}>
            {G.trainWeak}
          </Link>
        )}
        {!won && (
          <div className="mx-auto mt-2 grid max-w-lg grid-cols-2 gap-2">
            <button type="button" disabled={retrying} onClick={() => void fightAgain()} className={missed.length > 0 ? realmSecondary : realmPrimary}>
              <Swords className="size-5" aria-hidden />
              {C.retryNow}
            </button>
            <Link href="/" className={realmSecondary}>
              {C.retreat}
            </Link>
          </div>
        )}
        <section className="mx-auto mt-6 max-w-lg rounded-2xl border border-white/10 bg-black/30 p-5">
          <p className="text-sm font-medium">{G.performance}</p>
          <div className="mt-3 space-y-3">
            {byPhase.map((v, i) =>
              v === null ? null : <Meter key={i} label={G.phaseNames[i]} value={v} tone={i === 2 ? "var(--success)" : "var(--primary)"} />,
            )}
          </div>
          <p className="mt-3 text-xs text-muted">{G.perfNote}</p>
        </section>

        {missed.length > 0 && (
          <section className="mx-auto mt-4 max-w-lg rounded-2xl border border-white/10 bg-black/30 p-5">
            <p className="text-sm font-medium">{G.toReview}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {missed.map((v) => (
                <CardTile key={v.id} card={v} mastery={data!.mastery.get(v.id)} compact />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted">{G.toReviewNote}</p>
          </section>
        )}

        <div className={`mx-auto flex max-w-lg flex-col gap-2 mt-6`}>
          {missed.length > 0 ? (
            won && (
              <Link href={trainMissed} className={realmPrimary}>
                {G.trainWeak}
              </Link>
            )
          ) : (
            won && <TodayNext />
          )}
          <div className="grid grid-cols-2 gap-2">
            {missed.length > 0 ? (
              <Link href="/library/?tab=mistakes" className={realmSecondary}>
                {G.viewMistakes}
              </Link>
            ) : (
              <Link href="/collection/" className={realmSecondary}>
                {t.nav.collection}
              </Link>
            )}
            {won && (
              <Link href={`/boss/?id=${boss!.id}`} className={realmSecondary}>
                {G.retry}
              </Link>
            )}
          </div>
        </div>
      </RealmFrame>
    );
  }
}

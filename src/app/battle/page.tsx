"use client";

import { definitionOf } from "@/lib/cards/training";
import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { Lightbulb, Swords } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { useNames } from "@/lib/names";
import { getDB } from "@/lib/db";
import { bossById, themeById, themeCardId } from "@/data/realms";
import { optionsFor } from "@/lib/cards/battle";
import { fillBlank } from "@/lib/cards/answer";
import { abandonBattle, answerBattle, type BattleAnswerResult } from "@/lib/db/cards";
import { useAppData } from "@/components/layout/AppProvider";
import { CardTile, Meter, RealmFrame, realmGhost, realmPrimary, realmSecondary } from "@/components/game/ui";
import { GuardianArt, CatExplorer } from "@/components/game/Art";
import { SayButton } from "@/components/game/SayButton";
import { useGameData } from "@/components/game/useGameData";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { fx } from "@/lib/fx";
import { BossIntro, PhaseBanner } from "@/components/fx/BossIntro";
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
  const { t } = useI18n();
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
  const [hitKey, setHitKey] = useState(0);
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
  const [phaseBanner, setPhaseBanner] = useState<{ key: number; idx: number } | null>(null);
  // The banner fades out in its own animation; take it out of the page once it has.
  useEffect(() => {
    if (!phaseBanner) return;
    const t = window.setTimeout(() => setPhaseBanner(null), 1300);
    return () => window.clearTimeout(t);
  }, [phaseBanner]);

  const run = live?.run;
  const boss = run && bossById(run.bossId);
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
        <Link href="/world/" className={`${realmPrimary} mt-4`}>
          {G.backWorld}
        </Link>
      </RealmFrame>
    );

  const submit = async (value: string) => {
    if (result || !q) return;
    const r = await answerBattle(run.id, run.cursor, value, hint, today);
    if (!r) return;
    setShown({ cursor: run.cursor, questionId: q.id });
    setResult(r);
    if (r.damage > 0) setHitKey((k) => k + 1);
    // Effects follow the saved, graded answer and the damage it already dealt; they decide nothing.
    requestAnimationFrame(() => {
      const answerEl = q.type === "context_selection" ? document.querySelector(`[data-fx-key="${value}"]`) : inputRef.current;
      const mark = document.querySelector("[data-fx-mark]");
      if (r.correct) fx.success(answerEl, mark);
      else fx.error(answerEl, mark);
      if (r.damage > 0) fx.hit(document.querySelector("[data-fx-boss]"), r.damage);
    });
  };
  const next = () => {
    setShown(null);
    setResult(null);
    setAnswer("");
    setHint(false);
  };

  if (!playing) return renderResults();

  const phaseIdx = boss.phases.findIndex((p) => p.type === q?.type);
  // A new phase gets a short banner (not the first one: the entrance already introduced the fight).
  if (lastPhase.current !== null && phaseIdx !== lastPhase.current && phaseIdx > 0) {
    lastPhase.current = phaseIdx;
    queueMicrotask(() => setPhaseBanner({ key: Date.now(), idx: phaseIdx }));
  } else if (lastPhase.current === null) lastPhase.current = phaseIdx;
  const showIntro = !introSeen && run.status === "in_progress" && run.cursor === 0 && live.events.length === 0;
  const endIntro = () => {
    try {
      sessionStorage.setItem(`pl-intro-${runId}`, "1");
    } catch {
      // fine: it may play again on reload
    }
    setIntroSeen(true);
  };
  const hp = result ? result.run.currentBossHp : run.currentBossHp;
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
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10" role="meter" aria-label={G.bossHp} aria-valuemin={0} aria-valuemax={run.maxHp} aria-valuenow={hp}>
          <div className="h-full rounded-full bg-[var(--error)] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${(hp / run.maxHp) * 100}%` }} />
        </div>
        <p className="mt-1 text-right text-xs tabular-nums text-muted">
          {G.bossHp} {hp} / {run.maxHp}
        </p>

        {/* Stage */}
        <div className="relative mt-2 flex h-40 items-end justify-between sm:h-48">
          <CatExplorer className="h-32 w-28 sm:h-40 sm:w-32" />
          {phaseBanner && <PhaseBanner key={phaseBanner.key} label={G.phaseNames[phaseBanner.idx]} />}
          <div key={hitKey} data-fx-boss className={hitKey ? "realm-hit" : ""}>
            <GuardianArt hp={hp / run.maxHp} className="size-40 sm:size-48" />
          </div>
          {result && (
            <p
              className={`realm-rise absolute top-2 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-sm font-semibold ${
                result.damage > 0 ? "bg-[var(--gold)]/20 text-[var(--gold)]" : "bg-white/10 text-muted"
              }`}
              aria-live="polite"
            >
              {result.damage > 0 ? fmt(hint ? G.hitHalf : G.hit, { n: result.damage }) : G.miss}
            </p>
          )}
        </div>

        {/* Question */}
        {q && (
          <section key={q.id} className="realm-rise mt-3 rounded-3xl border border-white/10 bg-black/40 p-5">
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
                    {result.correct ? (
                      <span className="font-semibold text-[var(--success)]">{G.correctShort} </span>
                    ) : result.typo ? (
                      fmt(G.typo, { w: word.word })
                    ) : (
                      fmt(G.wrong, { w: word.word })
                    )}
                    <span lang="en" className="mt-1 block text-text/80">
                      <b>{word.word}</b>: {word.definition}
                    </span>
                  </p>
                )}
                <button type="button" autoFocus onClick={next} className={`${realmPrimary} mt-3 w-full`}>
                  {result.run.status === "in_progress" ? G.next : G.finish}
                </button>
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
    return (
      <RealmFrame>
        <div className="realm-rise mx-auto max-w-lg text-center">
          {won ? <CatExplorer pose="levelup" className="mx-auto h-48 w-40" /> : <GuardianArt hp={run!.currentBossHp / run!.maxHp} className="mx-auto size-44" />}
          <h1 className={`mt-2 text-3xl font-semibold ${won ? "text-[var(--gold)]" : ""}`}>{won ? G.victory : G.defeat}</h1>
          <p className="mt-2 text-sm text-muted">{won ? G.victoryBody : G.defeatBody}</p>
          {/* A victory is a completed quest: the chest shows the run's saved EXP and a first clear only if it is one. */}
          {won ? (
            <div className="mt-4">
              <RewardChest
                title={X.rewardTitle}
                rewards={[
                  { label: X.rewardExp, value: `+${run!.earnedExp}` },
                  { label: X.rewardQuest, value: `${N.boss(boss!)} · ${X.rewardDone}`, tone: "blue" },
                  ...(firstClear ? [{ label: G.firstClear, value: "✓", tone: "violet" as const }] : []),
                ]}
              />
            </div>
          ) : (
            run!.status !== "abandoned" && <p className="mt-3 text-lg font-semibold text-[var(--success)]">{fmt(G.earned, { n: run!.earnedExp })}</p>
          )}
        </div>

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

        <div className="mx-auto mt-6 flex max-w-lg flex-col gap-2">
          {missed.length > 0 ? (
            <Link href={`/train/?theme=${theme!.id}`} className={realmPrimary}>
              {G.trainWeak}
            </Link>
          ) : (
            <Link href="/world/" className={realmPrimary}>
              {G.backWorld}
            </Link>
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
            <Link href={`/boss/?id=${boss!.id}`} className={realmSecondary}>
              {G.retry}
            </Link>
          </div>
        </div>
      </RealmFrame>
    );
  }
}

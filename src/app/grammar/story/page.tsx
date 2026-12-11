"use client";

import { type CSSProperties, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, BookOpen, Check, ChevronRight, Eye, Languages, Play, Square, Swords, X } from "lucide-react";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { art } from "@/components/game/Art";
import { SpeakButton } from "@/components/game/SayButton";
import { Loading } from "@/components/ui/Loading";
import { Jp, type Reading } from "@/components/grammar/Jp";
import { ReadingToggles, useJaReading } from "@/components/grammar/useJaReading";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { recordGrammarAnswer } from "@/lib/db/grammar";
import { gid } from "@/data/japanese";
import { STORIES, storyById } from "@/data/stories";
import { blankIndex, lineText, parseLine, type Story, type StoryQuiz, type StoryScene, type StoryToken } from "@/lib/japanese/story";
import { speak, stopSpeaking } from "@/lib/speech/speak";
import { sfx } from "@/lib/sfx";

/** Inside the story: Japanese and English only (quiz rule). */
const T = {
  back: "Back to the workshop",
  shelf: "Picture stories",
  shelfHint: "Pick a story. Each one is a Japanese folk tale told scene by scene.",
  scenes: "{n} scenes",
  allStories: "All stories",
  summary: "Story in English",
  summaryHint: "Reading the English summary first makes the story much easier.",
  start: "Start reading",
  scene: "Scene {i} of {n}",
  meaning: "Meaning",
  tapHint: "Tap a word to see what it means.",
  auto: "Auto-play",
  replay: "Play again",
  stop: "Stop",
  face: "An ink creature blocks the page",
  strikeAsk: "Which particle fills the gap?",
  felled: "Felled! The page is clear.",
  again: "Not quite. Look again:",
  answer: "The answer is {p}.",
  next: "Next scene",
  toRecall: "Remember the story",
  recall: "Remember the story",
  orderAsk: "Tap the scenes in the order they happened.",
  orderReset: "Start over",
  check: "Check",
  done: "Story complete!",
  strikes: "{n} of {m} ink creatures felled on the first try",
  recallScore: "{n} of {m} story questions right",
  orderOk: "Scenes in the right order",
  orderNo: "The scenes were out of order",
  readAgain: "Read it again",
  kana: "Kana",
  romaji: "Romaji",
};
const fmt = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export default function StoryPage() {
  return (
    <Suspense>
      <StoryInner />
    </Suspense>
  );
}

function StoryInner() {
  const params = useSearchParams();
  const story = storyById(params.get("id") ?? "");
  const { japanese, today } = useGrammarData();
  const [reading, setReading] = useJaReading();
  const [step, setStep] = useState<"intro" | number | "recall" | "end">("intro");
  const [firsts, setFirsts] = useState(0);
  const [result, setResult] = useState<{ right: number; order: boolean } | null>(null);
  const started = useRef(Date.now());

  if (!story) return <Shelf />;
  if (!japanese) return <RealmFrame backdrop={false}><Loading label="Loading" /></RealmFrame>;

  const onStrike = async (scene: number, firstTry: boolean, answer: string, retry: boolean) => {
    if (firstTry) setFirsts((n) => n + 1);
    const q = story.scenes[scene].quiz;
    if (!q?.point) return;
    await recordGrammarAnswer({
      languageId: japanese.id,
      date: today,
      skill: "application",
      questionId: `story:${story.id}:${scene + 1}`,
      answer,
      evidence: [{ cardId: gid(q.point), isCorrect: answer.startsWith("pass") }],
      hintUsed: retry,
      responseDurationMs: Date.now() - started.current,
    });
    started.current = Date.now();
  };

  return (
    <RealmFrame backdrop={false} className="st-frame">
      <div lang="en" className="mx-auto flex max-w-3xl flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link href="/grammar/" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted hover:text-text">
            <ArrowLeft className="size-4" aria-hidden /> {T.back}
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <ReadingToggles reading={reading} onChange={setReading} kanaLabel={T.kana} romajiLabel={T.romaji} />
          </div>
        </div>

        {step === "intro" && <Intro story={story} onStart={() => setStep(0)} />}
        {typeof step === "number" && (
          <SceneView
            key={step}
            story={story}
            index={step}
            reading={reading}
            onStrike={(first, answer, retry) => onStrike(step, first, answer, retry)}
            onNext={() => setStep(step + 1 < story.scenes.length ? step + 1 : "recall")}
          />
        )}
        {step === "recall" && (
          <Recall
            story={story}
            reading={reading}
            onDone={(r) => {
              setResult(r);
              setStep("end");
            }}
          />
        )}
        {step === "end" && result && (
          <section className="st-card text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art(story.scenes.at(-1)!.art)} alt="" aria-hidden className="st-pic" />
            <h1 className="mt-4 font-display text-2xl">{T.done}</h1>
            <ul className="mt-3 space-y-1 text-sm text-muted">
              <li>{fmt(T.strikes, { n: firsts, m: story.scenes.filter((x) => x.quiz).length })}</li>
              <li>{fmt(T.recallScore, { n: result.right, m: story.recall.length })}</li>
              <li>{result.order ? T.orderOk : T.orderNo}</li>
            </ul>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link href="/grammar/story/" className={realmSecondary}>
                {T.allStories}
              </Link>
              <button
                type="button"
                className={realmPrimary}
                onClick={() => {
                  setFirsts(0);
                  setResult(null);
                  setStep(0);
                }}
              >
                <BookOpen className="size-4" aria-hidden /> {T.readAgain}
              </button>
            </div>
          </section>
        )}
      </div>
    </RealmFrame>
  );
}

/** The bookshelf: every picture story, its first picture as the cover. */
function Shelf() {
  return (
    <RealmFrame backdrop={false} className="st-frame">
      <div lang="en" className="mx-auto flex max-w-3xl flex-col gap-4">
        <Link href="/grammar/" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm text-muted hover:text-text">
          <ArrowLeft className="size-4" aria-hidden /> {T.back}
        </Link>
        <h1 className="font-display text-3xl">{T.shelf}</h1>
        <p className="text-sm text-muted">{T.shelfHint}</p>
        <ul className="grid gap-4 sm:grid-cols-2">
          {STORIES.map((s) => (
            <li key={s.id}>
              <Link href={`/grammar/story/?id=${s.id}`} className="st-card st-cover block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={art(s.scenes[0].art)} alt="" aria-hidden className="st-pic" />
                <p className="mt-3 font-display text-xl" lang="ja">
                  {s.title}
                </p>
                <p className="text-sm text-muted">
                  {s.titleEn} · {fmt(T.scenes, { n: s.scenes.length })}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </RealmFrame>
  );
}

function Intro({ story, onStart }: { story: Story; onStart: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="st-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art(story.scenes[0].art)} alt="" aria-hidden className="st-pic" />
      <h1 className="mt-4 font-display text-3xl" lang="ja">
        {story.title}
      </h1>
      <p className="text-muted">{story.titleEn}</p>
      <p className="mt-3 text-sm text-muted">{T.summaryHint}</p>
      <button type="button" className={`${realmSecondary} mt-2`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Languages className="size-4" aria-hidden /> {T.summary}
      </button>
      {open && <p className="mt-3 leading-relaxed">{story.summaryEn}</p>}
      <div className="mt-5">
        <button type="button" className={realmPrimary} onClick={onStart}>
          <BookOpen className="size-4" aria-hidden /> {T.start}
        </button>
      </div>
    </section>
  );
}

/** One line: tappable words with their readings, read-aloud, and the English meaning on request. */
function Line({ ja, en, who, speaking, reading, gloss, blank, filled }: { ja: string; en?: string; who?: string; speaking?: boolean; reading: Reading; gloss?: Record<string, string>; blank?: number; filled?: string | null }) {
  const tokens = useMemo(() => parseLine(ja), [ja]);
  const [picked, setPicked] = useState<number | null>(null);
  const [meaning, setMeaning] = useState(false);
  const text = lineText(tokens);
  const word = picked !== null ? tokens[picked] : null;
  return (
    <div className={`st-line ${speaking ? "is-speaking" : ""}`}>
      {who && <p className="st-who">{who}</p>}
      <div className="flex items-start gap-2">
        <p className="st-ja flex-1" lang="ja">
          {tokens.map((t, i) => (
            <Word key={i} t={t} reading={reading} active={picked === i} blank={blank === i} filled={blank === i ? filled : undefined} onTap={gloss && !t.particle ? () => setPicked(picked === i ? null : i) : undefined} />
          ))}
        </p>
        {blank === undefined && <SpeakButton text={text} lang="ja" />}
        {en && blank === undefined && (
          <button type="button" className="st-icon" aria-pressed={meaning} aria-label={T.meaning} title={T.meaning} onClick={() => setMeaning(!meaning)}>
            <Eye className="size-4" aria-hidden />
          </button>
        )}
      </div>
      {word && gloss && (
        <p className="st-gloss" role="status">
          <span lang="ja">{word.text}</span>
          {word.kana && <span className="text-muted" lang="ja"> ({word.kana})</span>}: {gloss[word.text]}
        </p>
      )}
      {meaning && en && <p className="st-en">{en}</p>}
    </div>
  );
}

function Word({ t, reading, active, blank, filled, onTap }: { t: StoryToken; reading: Reading; active: boolean; blank: boolean; filled?: string | null; onTap?: () => void }) {
  const body = blank ? (
    <span className={`st-blank ${filled ? "is-filled" : ""}`}>{filled ? <Jp text={filled} reading={reading} particle /> : "　"}</span>
  ) : (
    <Jp text={t.text} kana={t.kana} reading={reading} particle={t.particle} />
  );
  // Punctuation goes through Jp too, so it sits on the same baseline as the words (not up with the furigana).
  const punct = (x: string) => (x ? <Jp text={x} reading={reading} placeholder /> : null);
  return (
    <span className="inline-flex items-end">
      {punct(t.before)}
      {onTap ? (
        <button type="button" className={`st-word ${active ? "is-active" : ""}`} onClick={onTap}>
          {body}
        </button>
      ) : (
        <span className={t.particle ? "st-particle" : ""}>{body}</span>
      )}
      {punct(t.after)}
    </span>
  );
}

/** Plays the scene's lines one after another in each speaker's voice; `at` is the line being spoken. */
function useScenePlayer(lines: string[], auto: boolean) {
  const [at, setAt] = useState(-1);
  const [done, setDone] = useState(false);
  const run = useRef(0);
  const play = useCallback(
    (from = 0) => {
      const id = ++run.current;
      setDone(false);
      const step = (i: number) => {
        if (run.current !== id) return;
        if (i >= lines.length) {
          setAt(-1);
          setDone(true);
          return;
        }
        setAt(i);
        void speak({ text: lines[i], lang: "ja", auto: true, onEnd: () => setTimeout(() => step(i + 1), 450) });
      };
      step(from);
    },
    [lines],
  );
  useEffect(() => {
    const runs = run;
    if (auto) play(0);
    else setDone(true);
    return () => {
      runs.current++;
      stopSpeaking();
    };
  }, [auto, play]);
  const stop = useCallback(() => {
    run.current++;
    stopSpeaking();
    setAt(-1);
    setDone(true);
  }, []);
  return { at, done, play, stop };
}

/** Auto-play is on unless turned off (kept in this browser). */
const AUTO_KEY = "pl-story-autoplay";
function useAutoPlay() {
  const [auto, setAutoState] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(AUTO_KEY) === "off") setAutoState(false);
    } catch {
      // storage blocked: keep auto-play on
    }
  }, []);
  const setAuto = (on: boolean) => {
    setAutoState(on);
    try {
      localStorage.setItem(AUTO_KEY, on ? "on" : "off");
    } catch {
      // the choice lasts for this visit
    }
  };
  return [auto, setAuto] as const;
}

/** What is said, under the picture so no face is covered: a speech bubble whose tail points up at the speaker, or the narrator's caption. */
function Bubble({ story, scene, line, reading }: { story: Story; scene: StoryScene; line: [string, string, string]; reading: Reading }) {
  const who = story.speakers[line[2]];
  const x = scene.at?.[line[2]] ?? who.at ?? 50;
  const tokens = parseLine(line[0]).map((t, i, all) =>
    // Inside the bubble the brackets go: the bubble already says someone is talking.
    ({ ...t, before: i === 0 ? t.before.replace("「", "") : t.before, after: i === all.length - 1 ? t.after.replace("」", "") : t.after }),
  );
  const said = (
    <p className="st-ja st-ja--bubble" lang="ja">
      {tokens.map((t, i) => (
        <Word key={i} t={t} reading={reading} active={false} blank={false} />
      ))}
    </p>
  );
  if (!who.name)
    return (
      <div key={line[0]} className="st-caption" aria-live="polite">
        {said}
      </div>
    );
  return (
    <div key={line[0]} className={`st-bubble ${x > 55 ? "st-bubble--right" : ""}`} style={{ "--x": `${x}%` } as CSSProperties} aria-live="polite">
      <span className="st-bubble__name" lang="ja">
        {who.name}
      </span>
      {said}
    </div>
  );
}

function SceneView({ story, index, reading, onStrike, onNext }: { story: Story; index: number; reading: Reading; onStrike: (firstTry: boolean, answer: string, retry: boolean) => Promise<void>; onNext: () => void }) {
  const scene = story.scenes[index];
  const [phase, setPhase] = useState<"read" | "strike">("read");
  const [auto, setAuto] = useAutoPlay();
  const texts = useMemo(() => scene.lines.map(([ja]) => lineText(parseLine(ja))), [scene]);
  const player = useScenePlayer(texts, auto);
  const last = index + 1 >= story.scenes.length;
  return (
    <section className="st-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs tracking-wide text-muted uppercase">{fmt(T.scene, { i: index + 1, n: story.scenes.length })}</p>
          <h2 className="font-display text-xl">{scene.titleEn}</h2>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-1.5 text-sm text-muted">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="size-4 accent-[var(--primary)]" />
          {T.auto}
        </label>
      </div>
      {phase === "read" ? (
        <>
          <div className="st-picwrap mt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={scene.art} src={art(scene.art)} alt="" aria-hidden className="st-pic st-pic--in" />
          </div>
          <div className="st-say">{player.at >= 0 && <Bubble story={story} scene={scene} line={scene.lines[player.at]} reading={reading} />}</div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {player.done ? (
              <button type="button" className={realmSecondary} onClick={() => player.play(0)}>
                <Play className="size-4" aria-hidden /> {T.replay}
              </button>
            ) : (
              <button type="button" className={realmSecondary} onClick={player.stop}>
                <Square className="size-4" aria-hidden /> {T.stop}
              </button>
            )}
            <p className="text-xs text-muted">{T.tapHint}</p>
          </div>
          <div className="mt-3 space-y-3">
            {scene.lines.map(([ja, en, who], i) => (
              <Line key={i} ja={ja} en={en} who={story.speakers[who].nameEn} speaking={player.at === i} reading={reading} gloss={story.glossary} />
            ))}
          </div>
          <div className="mt-5">
            {scene.quiz ? (
              <button type="button" className={realmPrimary} onClick={() => (player.stop(), setPhase("strike"))}>
                <Swords className="size-4" aria-hidden /> {T.face}
              </button>
            ) : (
              <button type="button" className={realmPrimary} onClick={() => (player.stop(), onNext())}>
                {last ? T.toRecall : T.next} <ChevronRight className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </>
      ) : (
        <Strike scene={scene} quiz={scene.quiz!} reading={reading} onStrike={onStrike} onNext={onNext} last={last} />
      )}
    </section>
  );
}

/** The scene's ink creature: fill the particle gap in one of the scene's lines. Two tries, then the answer. */
function Strike({ scene, quiz: q, reading, onStrike, onNext, last }: { scene: StoryScene; quiz: StoryQuiz; reading: Reading; onStrike: (firstTry: boolean, answer: string, retry: boolean) => Promise<void>; onNext: () => void; last: boolean }) {
  const [ja, en] = scene.lines[q.line];
  const tokens = useMemo(() => parseLine(ja), [ja]);
  const blank = blankIndex(tokens, q.particle);
  // The answer is written first in the story data; turn the row so its place changes from scene to scene.
  const options = useMemo(() => {
    const turn = [...ja].reduce((h, ch) => h + ch.charCodeAt(0), 0) % q.options.length;
    return [...q.options.slice(turn), ...q.options.slice(0, turn)];
  }, [ja, q.options]);
  const [tries, setTries] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [state, setState] = useState<"ask" | "won" | "lost">("ask");
  const [busy, setBusy] = useState(false);

  const pick = async (p: string) => {
    if (busy || state !== "ask" || wrong.includes(p)) return;
    setBusy(true);
    const ok = p === q.particle;
    const n = tries + 1;
    const line = tokens.map((t, i) => t.before + (i === blank ? p : t.text) + t.after).join("");
    await onStrike(ok && n === 1, `${ok ? "pass" : "fail"}|${line}`, n > 1);
    setTries(n);
    if (ok) {
      sfx.hit();
      setState("won");
    } else if (n >= 2) {
      sfx.wrong();
      setState("lost");
    } else {
      sfx.wrong();
      setWrong([...wrong, p]);
    }
    setBusy(false);
  };

  return (
    <div className="mt-3">
      {/* The ink creature steps onto the scene's own picture; Shiori faces it from the left. */}
      <div className="st-picwrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art(scene.art)} alt="" aria-hidden className="st-pic" />
        <span className={`st-ink ${state === "won" ? "is-clear" : ""}`} aria-hidden />
        <div className="st-foe-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art(state === "won" ? "hero-attack" : "hero-idle")} alt="" aria-hidden className={`st-hero ${state === "won" ? "cb-lunge" : ""}`} />
          <div className={`st-foe ${state === "won" ? "is-down" : ""} ${wrong.length || state === "lost" ? "is-taunt" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art("enemy-blot")} alt="" aria-hidden />
          </div>
        </div>
      </div>
      <p className="mt-3 font-semibold">{T.strikeAsk}</p>
      <p className="text-sm text-muted">{en}</p>
      <div className="mt-2">
        <Line ja={ja} reading={reading} blank={blank} filled={state === "ask" ? null : q.particle} />
      </div>
      {state === "ask" && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={T.strikeAsk}>
          {options.map((p) => (
            <button key={p} type="button" className={`st-pcard ${wrong.includes(p) ? "is-wrong" : ""}`} disabled={busy || wrong.includes(p)} onClick={() => pick(p)} lang="ja">
              <Jp text={p} reading={reading} particle />
              {wrong.includes(p) && <X className="st-pcard__x size-4" aria-hidden />}
            </button>
          ))}
        </div>
      )}
      {state === "ask" && wrong.length > 0 && (
        <p className="st-note mt-3" role="status">
          {T.again} {q.whyEn.split(":")[0]}.
        </p>
      )}
      {state !== "ask" && (
        <div className="mt-3" role="status">
          <p className={`st-note ${state === "won" ? "st-note--ok" : ""}`}>
            {state === "won" ? (
              <>
                <Check className="mr-1 inline size-4" aria-hidden />
                {T.felled}
              </>
            ) : (
              fmt(T.answer, { p: q.particle })
            )}{" "}
            {q.whyEn}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <SpeakButton text={lineText(tokens)} lang="ja" />
          </div>
          <button type="button" className={`${realmPrimary} mt-4`} onClick={onNext}>
            {last ? T.toRecall : T.next} <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

/** Shuffles with a fixed seed so the order differs from the story but stays put while you tap. */
function shuffled(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = 7;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.every((x, i) => x === i) ? a.reverse() : a;
}

function Recall({ story, reading, onDone }: { story: Story; reading: Reading; onDone: (r: { right: number; order: boolean }) => void }) {
  // A few key scenes to put in order (story.orderScenes); positions here, scene indexes in orderScenes.
  const keys = story.orderScenes;
  const deck = useMemo(() => shuffled(keys.length), [keys]);
  const [order, setOrder] = useState<number[]>([]);
  const [answers, setAnswers] = useState<(number | null)[]>(() => story.recall.map(() => null));
  const [checked, setChecked] = useState(false);
  const ready = order.length === keys.length && answers.every((a) => a !== null);
  const right = answers.filter((a, i) => a === story.recall[i].answer).length;
  const orderOk = order.every((x, i) => x === i);

  return (
    <section className="st-card">
      <h2 className="font-display text-2xl">{T.recall}</h2>
      <p className="mt-1 text-sm text-muted">{T.orderAsk}</p>
      <div className="st-order mt-3">
        {deck.map((s) => {
          const at = order.indexOf(s);
          const bad = checked && at >= 0 && at !== s;
          return (
            <button
              key={s}
              type="button"
              className={`st-thumb ${at >= 0 ? "is-picked" : ""} ${bad ? "is-wrong" : ""}`}
              disabled={checked || at >= 0}
              aria-label={story.scenes[keys[s]].titleEn}
              onClick={() => setOrder((cur) => (cur.includes(s) ? cur : [...cur, s]))}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art(story.scenes[keys[s]].art)} alt="" aria-hidden />
              {at >= 0 && <span className="st-thumb__n">{at + 1}</span>}
            </button>
          );
        })}
      </div>
      {!checked && order.length > 0 && (
        <button type="button" className={`${realmSecondary} mt-2`} onClick={() => setOrder([])}>
          {T.orderReset}
        </button>
      )}

      <ol className="mt-5 space-y-4">
        {story.recall.map((r, qi) => (
          <li key={qi}>
            <Line ja={r.qJa} reading={reading} />
            <p className="text-sm text-muted">{r.qEn}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {r.options.map((o, oi) => {
                const chosen = answers[qi] === oi;
                const mark = checked && (oi === r.answer ? "is-right" : chosen ? "is-wrong" : "");
                return (
                  <button
                    key={oi}
                    type="button"
                    lang="ja"
                    className={`st-option ${chosen ? "is-chosen" : ""} ${mark || ""}`}
                    disabled={checked}
                    aria-pressed={chosen}
                    onClick={() => setAnswers((cur) => cur.map((a, i) => (i === qi ? oi : a)))}
                  >
                    {parseLine(o).map((t, i) => (
                      <Word key={i} t={t} reading={reading} active={false} blank={false} />
                    ))}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-6 flex flex-wrap gap-3">
        {!checked ? (
          <button
            type="button"
            className={realmPrimary}
            disabled={!ready}
            onClick={() => {
              setChecked(true);
              if (right === story.recall.length && orderOk) sfx.fanfare();
              else sfx.correct();
            }}
          >
            <Check className="size-4" aria-hidden /> {T.check}
          </button>
        ) : (
          <button type="button" className={realmPrimary} onClick={() => onDone({ right, order: orderOk })}>
            {T.done} <ChevronRight className="size-4" aria-hidden />
          </button>
        )}
      </div>
    </section>
  );
}

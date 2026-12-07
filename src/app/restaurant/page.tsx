"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { art } from "@/components/game/Art";
import { LangSay } from "@/components/game/SayButton";
import { SpeakDrill } from "@/components/learning/SpeakDrill";
import { ReportButton } from "@/components/learning/ReportButton";
import { CatVerdict } from "@/components/learning/CatVerdict";
import { shuffle } from "@/lib/cards/battle";
import { BANQUETS, DRINKS, HOUSE_RULES, MENU } from "@/data/restaurant/menu";
import { RANKS, SHIFTS_TO_RANK_UP } from "@/data/restaurant/tables";
import { BANQUET_NAME, BANQUET_PRICE, COURSES, ROUND_SIZE, buildRound, courseList, recallBanquet, typedHits, type BanquetId, type DrillQuestion } from "@/data/restaurant/drill";
import { localProgressChanged } from "@/lib/storage/localProgress";

/**
 * The harbour restaurant: Kai's English for work at Kwan Ho. Until 2026-12-07 the player served tables in
 * role-played conversations; Kai asked for that to go. Now the manager checks the waiter on the menu from
 * memory, above all the Classic and Premium banquets, because guests ask about them without opening the
 * menu (data/restaurant/drill.ts). Eight questions a round, the two banquets in full at the end; misses
 * come back first next round. A clean round (seven or more right, both banquets complete) counts towards
 * the next rank. The questions and the menu stay in English; the page around them follows the app's
 * language. Progress lives in localStorage, which backups and sync carry (lib/storage/localProgress).
 */

const KEY = "polyglot.restaurant.v1";
interface Progress {
  rank: number;
  clean: number;
  /** Manager's checks done, and the best score out of ROUND_SIZE. */
  rounds: number;
  bestRound: number;
  /** Question id: how often it was missed lately; asked first while above 0. */
  miss: Record<string, number>;
  // From the old table shifts; kept so the saved rank carries over.
  shifts?: number;
  best?: number;
}
const START: Progress = { rank: 0, clean: 0, rounds: 0, bestRound: 0, miss: {} };

function load(): Progress {
  try {
    return { ...START, ...(JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Progress>) };
  } catch {
    return START;
  }
}

const TEXT = {
  en: {
    back: "World map", title: "Harbour Restaurant", sub: "Kwan Ho · Hobart waterfront",
    lore: "The manager checks you on the menu, from memory. Guests ask about the Classic and Premium banquets without looking at the menu, so you need to know every course, in order, and the price.",
    rank: "Rank", cleanShifts: "Clean checks at this rank", start: "Manager's check", menu: "Menu", phrases: "Service rules", study: "Study the banquets",
    questions: "questions", best: "Best check",
    clean: "Clean check! It counts towards your next rank.", notClean: "Get seven or more right, with both banquets complete, for a clean check.",
    rankUp: "Promoted!", again: "Another check", lobby: "Back to the lobby", next: "Next", check: "Check", show: "Show answer",
    question: "Question", of: "of", score: "Right", recallHint: "Type the courses, one per line or with commas. Short names are fine (\"lamb\", \"ribs\").", typeHint: "Answer the guest. Short is fine.",
    rules: ["Ask about allergies, never guess, and check with the chef.", "Mark allergies and coeliac orders on the ticket and tell the kitchen.", "Give the price before guests order seafood sold by weight.", "Ask for ID if a guest looks under 25. Never serve an intoxicated guest.", "Apologise, act, and come back with an update. Never argue or blame."],
    house: "House rules", banquets: "Banquets", drinks: "Drinks (selection)", gfMark: "(g) can be made gluten free", perPerson: "per person",
    studyBody: "Read each banquet aloud, top to bottom, then cover it and say it again. The check asks for every course in this order.",
  },
  "zh-Hant": {
    back: "世界地圖", title: "港灣餐廳", sub: "Kwan Ho · 荷巴特海濱",
    lore: "經理抽考你背菜單，不能看。客人常常不看菜單就問 Classic 和 Premium 套餐，所以每道菜、上菜順序和價錢都要背熟。",
    rank: "職級", cleanShifts: "這個職級的完美抽考", start: "經理抽考", menu: "菜單", phrases: "服務守則", study: "背套餐",
    questions: "題", best: "最佳成績",
    clean: "完美抽考！算進升級。", notClean: "答對 7 題以上、兩個套餐都背齊，才算完美抽考。",
    rankUp: "升職了！", again: "再考一次", lobby: "回大廳", next: "下一題", check: "確認", show: "看答案",
    question: "第", of: "/", score: "答對", recallHint: "輸入每道菜，一行一道或用逗號隔開。簡稱也可以（lamb、ribs）。", typeHint: "回答客人，簡短就好。",
    rules: ["問清楚過敏，不要猜，跟廚師確認。", "過敏和乳糜瀉的單要寫在點單上，並告訴廚房。", "按重量賣的海鮮，點之前先說價錢。", "看起來未滿 25 歲要看證件；客人喝醉就不能再賣酒。", "道歉、處理、回報進度；不要爭辯、不要怪別人。"],
    house: "店規", banquets: "套餐", drinks: "飲品（部分）", gfMark: "(g) 可做無麩質", perPerson: "每人",
    studyBody: "每個套餐從上到下唸出來，再遮住重講一次。抽考會照這個順序考每一道菜。",
  },
} as const;

export default function RestaurantPage() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const [progress, setProgress] = useState<Progress>(START);
  const [view, setView] = useState<"lobby" | "menu" | "rules" | "study" | "check">("lobby");
  const [round, setRound] = useState<DrillQuestion[]>([]);
  const [roundNo, setRoundNo] = useState(0);
  useEffect(() => setProgress(load()), []);

  const save = (p: Progress) => {
    setProgress(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
      localProgressChanged();
    } catch {}
  };

  const start = () => {
    setRound(buildRound(load().miss ?? {}));
    setRoundNo((n) => n + 1);
    setView("check");
  };

  return (
    <RealmFrame backdrop={false}>
      {view === "lobby" ? (
        <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
          ← {T.back}
        </Link>
      ) : (
        <button type="button" onClick={() => setView("lobby")} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
          ← {T.lobby}
        </button>
      )}
      {view === "lobby" && (
        <section className="mt-2 overflow-hidden rounded-3xl border border-[var(--primary)]/30 bg-black/30 sm:flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art("island-restaurant")} alt="" aria-hidden className="mx-auto w-48 shrink-0 object-contain p-4 sm:w-56" />
          <div className="p-5 sm:p-7">
            <h1 className="font-display text-2xl sm:text-3xl">
              {T.title} <span className="block text-sm font-normal text-muted">{T.sub}</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
            <p className="mt-3 text-sm">
              {T.rank}: <b lang="en">{RANKS[progress.rank]}</b>
              {progress.rank < RANKS.length - 1 && (
                <span className="text-muted">
                  {" "}· {T.cleanShifts} {progress.clean}/{SHIFTS_TO_RANK_UP}
                </span>
              )}
              {progress.rounds > 0 && (
                <span className="text-muted">
                  {" "}· {T.best} {progress.bestRound}/{ROUND_SIZE}
                </span>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={realmPrimary} onClick={start}>
                {T.start} ({ROUND_SIZE} {T.questions})
              </button>
              <button type="button" className={realmSecondary} onClick={() => setView("study")}>
                {T.study}
              </button>
              <button type="button" className={realmSecondary} onClick={() => setView("menu")}>
                {T.menu}
              </button>
              <button type="button" className={realmSecondary} onClick={() => setView("rules")}>
                {T.phrases}
              </button>
            </div>
          </div>
        </section>
      )}
      {view === "study" && <StudyView T={T} />}
      {view === "menu" && <MenuView T={T} zh={locale !== "en"} />}
      {view === "rules" && (
        <section className="mt-2 rounded-3xl border border-white/10 bg-black/25 p-5">
          <h2 className="font-display text-xl">{T.phrases}</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
            {T.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
          <h3 className="mt-5 font-medium">{T.house}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm" lang="en">
            {HOUSE_RULES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      )}
      {view === "check" && (
        <ManagerCheck
          key={roundNo}
          questions={round}
          T={T}
          onDone={(right, clean, missed, got) => {
            const miss = { ...(progress.miss ?? {}) };
            for (const id of got) if (miss[id]) miss[id] -= 1;
            for (const id of missed) miss[id] = Math.min((miss[id] ?? 0) + 2, 4);
            for (const id of Object.keys(miss)) if (miss[id] <= 0) delete miss[id];
            const p: Progress = { ...progress, miss, rounds: progress.rounds + 1, bestRound: Math.max(progress.bestRound, right), clean: clean ? progress.clean + 1 : progress.clean };
            let up = false;
            if (p.clean >= SHIFTS_TO_RANK_UP && p.rank < RANKS.length - 1) {
              p.rank += 1;
              p.clean = 0;
              up = true;
            }
            save(p);
            return up ? RANKS[p.rank] : null;
          }}
          onAgain={start}
          onLobby={() => setView("lobby")}
        />
      )}
    </RealmFrame>
  );
}

type Txt = (typeof TEXT)[keyof typeof TEXT];

function MenuView({ T, zh }: { T: Txt; zh: boolean }) {
  const sections = useMemo(() => [...new Set(MENU.map((d) => d.section))], []);
  return (
    <section className="mt-2 space-y-5 rounded-3xl border border-white/10 bg-black/25 p-5" lang="en">
      <p className="text-sm text-muted">{T.gfMark} · 🌶 = chilli</p>
      {sections.map((s) => (
        <div key={s}>
          <h2 className="font-display text-lg text-[var(--gold)]">{s}</h2>
          <ul className="mt-1 space-y-1.5">
            {MENU.filter((d) => d.section === s).map((d) => (
              <li key={d.id} className="text-sm">
                <span className="font-medium">
                  {d.name}
                  {d.gf && " (g)"} {"🌶".repeat(d.spice)}
                </span>
                <LangSay text={d.name} lang="en" className="-my-2 size-9 align-middle" />
                {zh && <span className="ml-2 text-muted">{d.zh}</span>}
                <span className="float-right tabular-nums">${d.price}</span>
                <span className="block text-muted">{d.desc}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div>
        <h2 className="font-display text-lg text-[var(--gold)]">{T.banquets}</h2>
        <ul className="mt-1 space-y-1 text-sm">
          {BANQUETS.map((b) => (
            <li key={b.id}>
              <span className="font-medium">{b.name}</span>
              <LangSay text={b.name} lang="en" className="-my-2 size-9 align-middle" /> <span className="text-muted">${b.price}</span>
              {b.courses !== "ask the staff" && <span className="block text-muted">{b.courses}</span>}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="font-display text-lg text-[var(--gold)]">{T.drinks}</h2>
        <ul className="mt-1 space-y-1 text-sm">
          {DRINKS.map((d) => (
            <li key={d.name}>
              <span className="font-medium">{d.name}</span>
              <LangSay text={d.name} lang="en" className="-my-2 size-9 align-middle" /> <span className="text-muted">{d.note}</span> <span className="float-right tabular-nums">${d.price}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}


/** The two banquets as a numbered list to learn by heart, each with its full answer to read aloud. */
function StudyView({ T }: { T: Txt }) {
  const ids: BanquetId[] = ["classic", "premium"];
  return (
    <section className="mt-2 rounded-3xl border border-white/10 bg-black/25 p-5">
      <h2 className="font-display text-xl">{T.study}</h2>
      <p className="mt-1 text-sm text-text/85">{T.studyBody}</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2" lang="en">
        {ids.map((b) => (
          <div key={b} className="rounded-2xl border border-[var(--gold)]/30 bg-black/20 p-4">
            <h3 className="flex items-center gap-1 font-display text-lg text-[var(--gold)]">
              Kwan Ho &lsquo;{BANQUET_NAME[b]}&rsquo; · ${BANQUET_PRICE[b]} per person
              <LangSay text={`The ${BANQUET_NAME[b]} is $${BANQUET_PRICE[b]} per person: ${courseList(b)}.`} lang="en" className="size-10" />
            </h3>
            <ol className="mt-2 list-decimal space-y-1 pl-6 text-base">
              {COURSES[b].map((c) => (
                <li key={c.name}>{c.name}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

type Outcome = { right: boolean; tone: "correct" | "assisted" | "wrong" | "revealed"; note: string; named?: boolean[] };

function ManagerCheck({ questions, T, onDone, onAgain, onLobby }: { questions: DrillQuestion[]; T: Txt; onDone: (right: number, clean: boolean, missed: string[], got: string[]) => string | null; onAgain: () => void; onLobby: () => void }) {
  const [qi, setQi] = useState(0);
  const [results, setResults] = useState<{ q: DrillQuestion; right: boolean }[]>([]);
  const [out, setOut] = useState<Outcome | null>(null);
  const [final, setFinal] = useState<{ right: number; clean: boolean; up: string | null } | null>(null);

  if (final) {
    const missed = results.filter((r) => !r.right);
    return (
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5">
        <p className="text-center font-display text-4xl text-[var(--gold)]">
          {final.right}/{questions.length}
        </p>
        <p className={`mt-2 text-center text-sm ${final.clean ? "text-emerald-300" : "text-muted"}`}>{final.clean ? T.clean : T.notClean}</p>
        {final.up && (
          <p className="mt-3 text-center font-display text-xl text-[var(--gold)]">
            {T.rankUp} <span lang="en">{final.up}</span>
          </p>
        )}
        {missed.length > 0 && (
          <ul className="mx-auto mt-4 max-w-2xl space-y-2" lang="en">
            {missed.map(({ q }) => (
              <li key={q.id} className="rounded-2xl border border-white/10 bg-black/20 p-3 text-sm">
                <span className="block text-muted">{q.ask}</span>
                <span className="mt-1 flex items-center gap-1">
                  {q.say}
                  <LangSay text={q.say} lang="en" className="size-9 shrink-0" />
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <button type="button" className={realmPrimary} onClick={onAgain}>
            {T.again}
          </button>
          <button type="button" className={realmSecondary} onClick={onLobby}>
            {T.lobby}
          </button>
        </div>
      </section>
    );
  }

  const q = questions[qi];
  const commit = (o: Outcome) => {
    setOut(o);
    setResults((r) => [...r, { q, right: o.right }]);
  };
  const next = () => {
    setOut(null);
    if (qi + 1 < questions.length) return setQi(qi + 1);
    const right = results.filter((r) => r.right).length;
    const recallsOk = results.filter((r) => r.q.kind === "recall").every((r) => r.right);
    const clean = recallsOk && right >= questions.length - 1;
    const up = onDone(
      right,
      clean,
      results.filter((r) => !r.right).map((r) => r.q.id),
      results.filter((r) => r.right).map((r) => r.q.id),
    );
    setFinal({ right, clean, up });
  };

  return (
    <section className="mt-2 rounded-3xl border border-white/10 bg-black/25 p-4 sm:p-5">
      <p className="text-xs text-muted">
        {T.question} {qi + 1} {T.of} {questions.length} · {T.score} {results.filter((r) => r.right).length}
      </p>
      <p className="mt-2 font-display text-lg" lang="en">
        {q.ask}
      </p>
      <div className="mt-3" key={q.id}>
        {q.kind === "choice" && <ChoiceQ q={q} done={!!out} onAnswer={commit} />}
        {q.kind === "recall" && <RecallQ q={q} T={T} done={!!out} named={out?.named} onAnswer={commit} />}
        {q.kind === "type" && <TypeQ q={q} T={T} done={!!out} onAnswer={commit} />}
      </div>
      {out && (
        <div className="mt-4 space-y-3">
          <CatVerdict tone={out.tone} lang="en">
            {out.note}
          </CatVerdict>
          {/* Say the full answer the way you'd say it to a guest. */}
          <SpeakDrill key={q.id} text={q.say} />
          <ReportButton key={`r${q.id}`} text={q.ask} context={`Manager's check · ${q.id}`} />
          <button type="button" className={`${realmPrimary} w-full sm:w-auto`} onClick={next}>
            {T.next}
          </button>
        </div>
      )}
    </section>
  );
}

function ChoiceQ({ q, done, onAnswer }: { q: Extract<DrillQuestion, { kind: "choice" }>; done: boolean; onAnswer: (o: Outcome) => void }) {
  const [order] = useState(() => (q.options.length === 3 && q.options[2] === "Neither" ? q.options : shuffle(q.options)));
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <ul className="grid gap-2 sm:grid-cols-2" lang="en">
      {order.map((o) => {
        const ring = !done ? "hover:bg-white/5 active:scale-[0.99]" : o === q.answer ? "ring-2 ring-emerald-300/70 bg-emerald-300/10" : o === picked ? "ring-2 ring-red-300/70 bg-red-300/10" : "opacity-50";
        return (
          <li key={o}>
            <button
              type="button"
              disabled={done}
              onClick={() => {
                setPicked(o);
                const right = o === q.answer;
                onAnswer({ right, tone: right ? "correct" : "wrong", note: right ? "Right." : `It's "${q.answer}".` });
              }}
              className={`min-h-11 w-full rounded-2xl border border-white/10 p-3 text-left text-sm transition ${ring}`}
            >
              {o}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function RecallQ({ q, T, done, named, onAnswer }: { q: Extract<DrillQuestion, { kind: "recall" }>; T: Txt; done: boolean; named?: boolean[]; onAnswer: (o: Outcome) => void }) {
  const [text, setText] = useState("");
  const courses = COURSES[q.banquet];
  const check = () => {
    const r = recallBanquet(text, q.banquet);
    const n = r.named.filter(Boolean).length;
    const all = n === courses.length;
    onAnswer({
      right: all,
      tone: all ? (r.inOrder ? "correct" : "assisted") : "wrong",
      note: all ? (r.inOrder ? `All ${n} courses, in order.` : `All ${n} courses, but not in serving order. Check the list.`) : `You named ${n} of ${courses.length}. The missing ones are marked.`,
      named: r.named,
    });
  };
  return (
    <div lang="en">
      <p className="text-xs text-muted" lang={undefined}>
        {T.recallHint}
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={done}
        rows={6}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="mt-2 w-full rounded-2xl border border-white/15 bg-black/30 p-3 text-base outline-none focus:border-[var(--primary)]"
      />
      {done && (
        <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
          {courses.map((c, i) => (
            <li key={c.name} className={`rounded-lg px-2 py-1 ${named?.[i] ? "text-emerald-200" : "bg-red-400/10 font-medium text-red-200"}`}>
              {i + 1}. {c.name} {named?.[i] ? "✓" : "✗"}
            </li>
          ))}
        </ol>
      )}
      {!done && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={realmPrimary} disabled={!text.trim()} onClick={check}>
            {T.check}
          </button>
          <button type="button" className={realmSecondary} onClick={() => onAnswer({ right: false, tone: "revealed", note: "Here's the full banquet.", named: courses.map(() => false) })}>
            {T.show}
          </button>
        </div>
      )}
    </div>
  );
}

function TypeQ({ q, T, done, onAnswer }: { q: Extract<DrillQuestion, { kind: "type" }>; T: Txt; done: boolean; onAnswer: (o: Outcome) => void }) {
  const [text, setText] = useState("");
  return (
    <form
      lang="en"
      onSubmit={(e) => {
        e.preventDefault();
        if (done || !text.trim()) return;
        const hits = typedHits(text, q.need);
        const right = hits.every(Boolean);
        const missing = q.need.filter((_, i) => !hits[i]).map((c) => c.name);
        onAnswer({ right, tone: right ? "correct" : "wrong", note: right ? "Right." : `Missing: ${missing.join(", ")}.` });
      }}
    >
      <p className="text-xs text-muted" lang={undefined}>
        {T.typeHint}
      </p>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={done}
        autoCapitalize="sentences"
        autoComplete="off"
        className="mt-2 w-full rounded-2xl border border-white/15 bg-black/30 p-3 text-base outline-none focus:border-[var(--primary)]"
      />
      {!done && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="submit" className={realmPrimary} disabled={!text.trim()}>
            {T.check}
          </button>
          <button type="button" className={realmSecondary} onClick={() => onAnswer({ right: false, tone: "revealed", note: q.say })}>
            {T.show}
          </button>
        </div>
      )}
    </form>
  );
}

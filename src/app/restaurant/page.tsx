"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";
import { useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { art } from "@/components/game/Art";
import { LangSay } from "@/components/game/SayButton";
import { SpeakDrill } from "@/components/learning/SpeakDrill";
import { ReportButton } from "@/components/learning/ReportButton";
import { CatVerdict } from "@/components/learning/CatVerdict";
import { shuffle } from "@/lib/cards/battle";
import { preloadClips } from "@/lib/speech/speak";
import { spoken, tableLines } from "@/data/restaurant/audio";
import { BANQUETS, DRINKS, HOUSE_RULES, MENU, dishById } from "@/data/restaurant/menu";
import { RANKS, SHIFTS_TO_RANK_UP, TABLES, TABLES_PER_SHIFT, type Choice, type Step, type Table } from "@/data/restaurant/tables";
import { localProgressChanged } from "@/lib/storage/localProgress";

/**
 * The harbour restaurant: an English challenge where the player works shifts as a waiter at Kwan Ho.
 * A shift is four tables; each table is a short conversation. Three stars per shift (safety, service,
 * recommendations); a safety mistake (allergy, coeliac, alcohol) is a red card. Three clean shifts move
 * the player up a rank. The dialogue and the menu stay in English; the page around them follows the
 * app's language. Progress lives in localStorage. Every line has a pre-recorded clip
 * (data/restaurant/audio), fetched when the shift starts so each read-aloud tap plays at once.
 */

const KEY = "polyglot.restaurant.v1";
interface Progress { rank: number; clean: number; shifts: number; best: number }
const START: Progress = { rank: 0, clean: 0, shifts: 0, best: 0 };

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
    lore: "Work a shift as a waiter. Greet guests, handle allergies and special requests, recommend dishes and wine, and keep everyone safe. Every line is real Australian restaurant English.",
    rank: "Rank", cleanShifts: "Clean shifts at this rank", start: "Start a shift", menu: "Menu", phrases: "Service rules",
    tables: "tables", stars: "Stars", safety: "Safety", service: "Service", upsell: "Recommendations",
    red: "Red card: a safety mistake. This shift doesn't count towards your next rank.",
    clean: "Clean shift! It counts towards your next rank.", notClean: "Get at least two stars and no red card for a clean shift.",
    rankUp: "Promoted!", again: "Another shift", lobby: "Back to the lobby", next: "Next", check: "Check", show: "Show answer", model: "Model answer:",
    table: "Table", of: "of", type: "Type your answer", pickAll: "Pick every dish that fits, then check.",
    rules: ["Ask about allergies, never guess, and check with the chef.", "Mark allergies and coeliac orders on the ticket and tell the kitchen.", "Give the price before guests order seafood sold by weight.", "Ask for ID if a guest looks under 25. Never serve an intoxicated guest.", "Apologise, act, and come back with an update. Never argue or blame."],
    house: "House rules", banquets: "Banquets", drinks: "Drinks (selection)", gfMark: "(g) can be made gluten free", best: "Best shift",
  },
  "zh-Hant": {
    back: "世界地圖", title: "港灣餐廳", sub: "Kwan Ho · 荷巴特海濱",
    lore: "在這裡當一班服務生：招呼客人、處理過敏和特殊要求、推薦菜和酒，並且讓每位客人都安全。所有對話都是澳洲餐廳真的會用的英文。",
    rank: "職級", cleanShifts: "這個職級的完美班次", start: "開始上班", menu: "菜單", phrases: "服務守則",
    tables: "桌", stars: "星星", safety: "安全", service: "服務", upsell: "推薦",
    red: "紅牌：出了安全錯誤，這一班不算升級。",
    clean: "完美班次！算進升級。", notClean: "至少兩顆星、沒有紅牌，才算完美班次。",
    rankUp: "升職了！", again: "再上一班", lobby: "回大廳", next: "下一步", check: "確認", show: "看答案", model: "標準答案：",
    table: "桌次", of: "/", type: "輸入你的回答", pickAll: "選出所有符合的菜，再按確認。",
    rules: ["問清楚過敏，不要猜，跟廚師確認。", "過敏和乳糜瀉的單要寫在點單上，並告訴廚房。", "按重量賣的海鮮，點之前先說價錢。", "看起來未滿 25 歲要看證件；客人喝醉就不能再賣酒。", "道歉、處理、回報進度；不要爭辯、不要怪別人。"],
    house: "店規", banquets: "套餐", drinks: "飲品（部分）", gfMark: "(g) 可做無麩質", best: "最佳班次",
  },
} as const;

type Result = { grade: Choice["grade"]; step: Step };

function pickTables(rank: number): Table[] {
  const open = TABLES.filter((t) => t.rank <= rank);
  const fresh = open.filter((t) => t.rank === rank);
  const first = shuffle(fresh).slice(0, 2);
  return shuffle([...first, ...shuffle(open.filter((t) => !first.includes(t))).slice(0, TABLES_PER_SHIFT - first.length)]);
}

function score(results: Result[]) {
  const safetyOk = results.every((r) => !(r.step.safety && r.grade === "wrong"));
  const service = results.filter((r) => !r.step.safety && !r.step.upsell);
  const serviceOk = service.filter((r) => r.grade !== "best").length <= 1;
  const ups = results.filter((r) => r.step.upsell);
  const upsellOk = ups.length === 0 || ups.every((r) => r.grade === "best");
  const stars = [safetyOk, serviceOk, upsellOk];
  const n = stars.filter(Boolean).length;
  return { stars, n, red: !safetyOk, clean: safetyOk && n >= 2 };
}

export default function RestaurantPage() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const [progress, setProgress] = useState<Progress>(START);
  const [view, setView] = useState<"lobby" | "menu" | "rules" | "shift">("lobby");
  const [shift, setShift] = useState<Table[]>([]);
  useEffect(() => setProgress(load()), []);

  const save = (p: Progress) => {
    setProgress(p);
    try {
      localStorage.setItem(KEY, JSON.stringify(p));
      localProgressChanged();
    } catch {}
  };

  const start = () => {
    setShift(pickTables(progress.rank));
    setView("shift");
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
        <>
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
                {progress.shifts > 0 && <span className="text-muted"> · {T.best} {"★".repeat(progress.best)}{"☆".repeat(3 - progress.best)}</span>}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" className={realmPrimary} onClick={start}>
                  {T.start} ({TABLES_PER_SHIFT} {T.tables})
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
        </>
      )}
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
      {view === "shift" && (
        <Shift
          key={shift.map((t) => t.id).join()}
          tables={shift}
          T={T}
          onDone={(n, clean) => {
            const p = { ...progress, shifts: progress.shifts + 1, best: Math.max(progress.best, n), clean: clean ? progress.clean + 1 : progress.clean };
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

function Shift({ tables, T, onDone, onAgain, onLobby }: { tables: Table[]; T: Txt; onDone: (stars: number, clean: boolean) => string | null; onAgain: () => void; onLobby: () => void }) {
  const [ti, setTi] = useState(0);
  const [si, setSi] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [answer, setAnswer] = useState<{ grade: Choice["grade"]; why: string; revealed?: boolean } | null>(null);
  const [final, setFinal] = useState<{ s: ReturnType<typeof score>; up: string | null } | null>(null);
  useEffect(() => preloadClips(tables.flatMap(tableLines).map((l) => l.text)), [tables]);

  if (final) {
    const { s, up } = final;
    return (
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 text-center">
        <p className="text-4xl text-[var(--gold)]" aria-label={`${s.n} / 3`}>
          {s.stars.map((on, i) => (
            <Star key={i} className={`mx-1 inline size-10 ${on ? "fill-current" : "opacity-30"}`} aria-hidden />
          ))}
        </p>
        <ul className="mx-auto mt-3 max-w-xs text-sm">
          {[T.safety, T.service, T.upsell].map((l, i) => (
            <li key={l} className={s.stars[i] ? "" : "text-muted line-through"}>
              {l}
            </li>
          ))}
        </ul>
        <p className={`mt-3 text-sm ${s.red ? "text-red-300" : s.clean ? "text-emerald-300" : "text-muted"}`}>{s.red ? T.red : s.clean ? T.clean : T.notClean}</p>
        {up && (
          <p className="mt-3 font-display text-xl text-[var(--gold)]">
            {T.rankUp} <span lang="en">{up}</span>
          </p>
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

  const table = tables[ti];
  const step = table.steps[si];
  const commit = (grade: Choice["grade"], why: string, revealed = false) => {
    setAnswer({ grade, why, revealed });
    setResults((r) => [...r, { grade, step }]);
  };
  const next = () => {
    setAnswer(null);
    if (si + 1 < table.steps.length) return setSi(si + 1);
    if (ti + 1 < tables.length) {
      setTi(ti + 1);
      setSi(0);
      return;
    }
    const s = score(results);
    setFinal({ s, up: onDone(s.n, s.clean) });
  };
  const tone = !answer ? null : answer.revealed ? "revealed" : answer.grade === "best" ? "correct" : answer.grade === "casual" ? "assisted" : "wrong";

  return (
    <section className="mt-2 rounded-3xl border border-white/10 bg-black/25 p-4 sm:p-5">
      <p className="text-xs text-muted">
        {T.table} {ti + 1} {T.of} {tables.length}
      </p>
      <h2 className="font-display text-lg" lang="en">
        {table.title}
      </h2>
      <p className="text-sm text-muted" lang="en">
        {table.guests}
      </p>
      <div className="mt-4 flex items-start gap-2 rounded-2xl bg-white/5 p-3" lang="en">
        <p className="flex-1 text-base">{step.guest}</p>
        {spoken(step.guest) && <LangSay text={step.guest} lang="en" className="size-9 shrink-0" />}
      </div>
      <div className="mt-3" key={`${ti}-${si}`}>
        {step.kind === "choose" && <ChooseStep step={step} done={!!answer} onAnswer={(c) => commit(c.grade, c.why)} />}
        {step.kind === "menu" && <MenuStep step={step} T={T} done={!!answer} onAnswer={commit} />}
        {step.kind === "type" && <TypeStep step={step} T={T} done={!!answer} onAnswer={commit} />}
      </div>
      {answer && tone && (
        <div className="mt-4 space-y-3">
          <CatVerdict tone={tone} lang="en">
            {answer.grade === "wrong" && step.safety ? "Red card! " : answer.grade === "casual" && !answer.revealed ? "Yellow card. " : ""}
            {answer.why}
          </CatVerdict>
          {/* Say the model line out loud and hear it next to the model. */}
          {(() => {
            const line = step.kind === "choose" ? step.options.find((o) => o.grade === "best")?.text : step.kind === "type" ? step.answer : undefined;
            return line ? <SpeakDrill key={`${ti}-${si}`} text={line} /> : null;
          })()}
          <ReportButton key={`r${ti}-${si}`} text={step.guest} context={`${table.title} · step ${si + 1}`} />
          <button type="button" className={`${realmPrimary} w-full sm:w-auto`} onClick={next}>
            {T.next}
          </button>
        </div>
      )}
    </section>
  );
}

const GRADE_RING = { best: "ring-emerald-300/70 bg-emerald-300/10", casual: "ring-amber-300/70 bg-amber-300/10", wrong: "ring-red-300/70 bg-red-300/10" } as const;

function ChooseStep({ step, done, onAnswer }: { step: Extract<Step, { kind: "choose" }>; done: boolean; onAnswer: (c: Choice) => void }) {
  const [order] = useState(() => shuffle(step.options));
  const [picked, setPicked] = useState<Choice | null>(null);
  return (
    <ul className="space-y-2" lang="en">
      {order.map((o) => (
        <li key={o.text} className="flex items-center gap-1">
          <button
            type="button"
            disabled={done}
            onClick={() => {
              setPicked(o);
              onAnswer(o);
            }}
            className={`min-w-0 flex-1 rounded-2xl border border-white/10 p-3 text-left text-sm transition ${done ? (o === picked || o.grade === "best" ? `ring-2 ${GRADE_RING[o.grade]}` : "opacity-50") : "hover:bg-white/5 active:scale-[0.99]"}`}
          >
            {o.text}
          </button>
          <LangSay text={o.text} lang="en" className="size-10" />
        </li>
      ))}
    </ul>
  );
}

function MenuStep({ step, T, done, onAnswer }: { step: Extract<Step, { kind: "menu" }>; T: Txt; done: boolean; onAnswer: (g: Choice["grade"], why: string) => void }) {
  const [order] = useState(() => shuffle(step.candidates));
  const [sel, setSel] = useState<Set<string>>(new Set());
  const fits = new Set(step.candidates.filter((id) => step.fits(dishById(id)!)));
  const check = () => {
    const miss = [...fits].filter((id) => !sel.has(id)).length + [...sel].filter((id) => !fits.has(id)).length;
    onAnswer(miss === 0 ? "best" : miss === 1 && !step.safety ? "casual" : "wrong", step.why);
  };
  return (
    <div lang="en">
      <p className="text-sm">{step.task}</p>
      <p className="text-xs text-muted" lang={undefined}>
        {T.pickAll}
      </p>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {order.map((id) => {
          const d = dishById(id)!;
          const on = sel.has(id);
          const ring = done ? (fits.has(id) ? "ring-2 ring-emerald-300/70" : on ? "ring-2 ring-red-300/70" : "opacity-60") : on ? "ring-2 ring-[var(--primary)]" : "";
          return (
            <li key={id} className="flex items-start gap-1">
              <button
                type="button"
                aria-pressed={on}
                disabled={done}
                onClick={() => setSel((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set([...s, id])))}
                className={`min-w-0 flex-1 rounded-2xl border border-white/10 p-2.5 text-left text-sm ${ring}`}
              >
                <span className="font-medium">
                  {d.name}
                  {d.gf && " (g)"} {"🌶".repeat(d.spice)}
                </span>
                <span className="block text-xs text-muted">{d.desc}</span>
              </button>
              <LangSay text={d.name} lang="en" className="size-10" />
            </li>
          );
        })}
      </ul>
      {!done && (
        <button type="button" className={`${realmPrimary} mt-3`} onClick={check} disabled={sel.size === 0}>
          {T.check}
        </button>
      )}
    </div>
  );
}

function TypeStep({ step, T, done, onAnswer }: { step: Extract<Step, { kind: "type" }>; T: Txt; done: boolean; onAnswer: (g: Choice["grade"], why: string, revealed?: boolean) => void }) {
  const [text, setText] = useState("");
  const [ok, setOk] = useState<boolean | null>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (done || !text.trim()) return;
        const good = step.accept.some((re) => re.test(text));
        setOk(good);
        onAnswer(good ? "best" : step.safety ? "wrong" : "casual", good ? step.why : `${step.why} Model answer: "${step.answer}"`);
      }}
    >
      <p className="text-sm" lang="en">
        {step.task}
      </p>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={done}
        lang="en"
        autoCapitalize="sentences"
        placeholder={T.type}
        className={`mt-2 w-full rounded-2xl border bg-black/30 p-3 text-base outline-none focus:border-[var(--primary)] ${ok === false ? "border-red-300/60" : ok ? "border-emerald-300/60" : "border-white/15"}`}
      />
      {done && (
        <p className="mt-2 flex items-center gap-1 text-sm" lang="en">
          <span className="text-muted">{T.model}</span> {step.answer}
          <LangSay text={step.answer} lang="en" className="size-10" />
        </p>
      )}
      {!done && (
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="submit" className={realmPrimary} disabled={!text.trim()}>
            {T.check}
          </button>
          <button type="button" className={realmSecondary} onClick={() => onAnswer("casual", `"${step.answer}" ${step.why}`, true)}>
            {T.show}
          </button>
        </div>
      )}
    </form>
  );
}

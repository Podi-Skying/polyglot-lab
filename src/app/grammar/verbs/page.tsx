"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { fmt } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { LangSay } from "@/components/game/SayButton";
import { Jp, type Reading } from "@/components/grammar/Jp";
import { ReadingToggles, useJaReading } from "@/components/grammar/useJaReading";
import { useVerbGuideText } from "@/components/grammar/verbGuideText";
import { fx } from "@/lib/fx";
import { toRomaji as romaji } from "@/lib/japanese/romaji";
import { seededShuffle } from "@/lib/japanese/sentence";
import {
  CASTLE,
  castleIsRight,
  form,
  GUIDE_CHECKS,
  GUIDE_SECTIONS,
  guideVerb,
  loadGuideProgress,
  saveGuideProgress,
  slide,
  U_ENDINGS,
  VOWELS,
  type GuideCheck,
  type GuideSection,
  type JaText,
} from "@/lib/japanese/verbGuide";

type T = ReturnType<typeof useVerbGuideText>;

/** Inside a question: English and Japanese only (quiz rule). */
const QUIZ = { correct: "Correct", wrong: "Not quite", tryAgain: "Try again", listen: "Listen" } as const;

/** Japanese with its reading aids and a read-aloud button. */
function Ja({ v, reading, big, say = true }: { v: JaText; reading: Reading; big?: boolean; say?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <Jp text={v.text} kana={v.kana ?? v.text} reading={reading} className={big ? "text-2xl" : "text-lg"} />
      {say && <LangSay text={v.kana ?? v.text} lang="ja" label={`${QUIZ.listen}: ${v.text}`} className="size-9" />}
    </span>
  );
}

const card = "rounded-2xl border border-white/10 bg-black/25 p-4";
const block = (tone: string) => `rounded-xl border px-3 py-2 text-sm ${tone}`;

export default function VerbGuidePage() {
  return (
    <Suspense>
      <VerbGuide />
    </Suspense>
  );
}

function VerbGuide() {
  const T = useVerbGuideText();
  const params = useSearchParams();
  const router = useRouter();
  const [reading, setReading] = useJaReading();
  const [done, setDone] = useState<Set<GuideSection>>(new Set());
  useEffect(() => setDone(loadGuideProgress()), []);
  const index = Math.max(0, Math.min(GUIDE_SECTIONS.length - 1, Number(params.get("s") ?? 1) - 1 || 0));
  const section = GUIDE_SECTIONS[index];
  const go = (i: number) => {
    router.replace(`/grammar/verbs/?s=${i + 1}`, { scroll: false });
    requestAnimationFrame(() => document.getElementById("guide-top")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };
  const pass = (s: GuideSection) => {
    if (done.has(s)) return;
    const next = new Set(done).add(s);
    setDone(next);
    saveGuideProgress(next);
  };

  return (
    <RealmFrame backdrop={false}>
      <Link href="/grammar/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <section id="guide-top" className="mt-2 scroll-mt-4 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">{T.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 text-sm text-muted">
          <span className="tabular-nums">{fmt(T.progress, { done: done.size, total: GUIDE_SECTIONS.length })}</span>
          <span className="flex items-center gap-3">
            <ReadingToggles reading={reading} onChange={setReading} kanaLabel={T.readingKana} romajiLabel={T.readingRomaji} />
          </span>
        </div>
        <ol className="mt-3 flex flex-wrap gap-1.5" aria-label={T.title}>
          {GUIDE_SECTIONS.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                onClick={() => go(i)}
                aria-current={i === index ? "step" : undefined}
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm ${i === index ? "border-[var(--primary)] bg-[var(--primary)]/15 text-text" : "border-white/10 text-muted hover:text-text"}`}
              >
                {done.has(s) ? <Check className="size-4 text-[var(--success)]" aria-label={T.passed} /> : <span className="tabular-nums">{i + 1}</span>}
                <span className={i === index ? "" : "hidden sm:inline"}>{T.sectionNames[i]}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <article key={section} className="realm-rise mt-5 space-y-4">
        <h2 className="font-display text-xl normal-case sm:text-2xl">
          {index + 1}. {T.sectionNames[index]}
        </h2>
        {section === "u-row" && <URow T={T} reading={reading} />}
        {section === "stem" && <Stem T={T} reading={reading} />}
        {section === "families" && <Families T={T} reading={reading} />}
        {section === "irregular" && <Irregular T={T} reading={reading} />}
        {section === "detective" && <Detective T={T} reading={reading} />}
        {section === "sentence" && <Castle T={T} reading={reading} passed={done.has("sentence")} onPass={() => pass("sentence")} />}
        {section === "challenge" && <Summary T={T} reading={reading} />}

        {GUIDE_CHECKS[section].length > 0 && <Checks key={section} T={T} checks={GUIDE_CHECKS[section]} reading={reading} passed={done.has(section)} onPass={() => pass(section)} />}
        {section === "challenge" && done.has("challenge") && (
          <div className={`${card} border-[var(--success)]/40`}>
            <p className="text-sm">{T.s7.done}</p>
            <Link href="/grammar/play/?chapter=forge" className={`${realmPrimary} mt-3`}>
              {T.toForge}
            </Link>
          </div>
        )}
      </article>

      <nav className="mt-6 flex items-center justify-between gap-3">
        {index > 0 ? (
          <button type="button" onClick={() => go(index - 1)} className={realmSecondary}>
            <ChevronLeft className="size-4" aria-hidden />
            {T.prev}
          </button>
        ) : (
          <span />
        )}
        {index < GUIDE_SECTIONS.length - 1 && (
          <button type="button" onClick={() => go(index + 1)} className={done.has(section) ? realmPrimary : realmSecondary}>
            {T.next}
            <ChevronRight className="size-4" aria-hidden />
          </button>
        )}
      </nav>
    </RealmFrame>
  );
}

/* --------------------------------- sections -------------------------------- */

function URow({ T, reading }: { T: T; reading: Reading }) {
  const S = T.s1;
  const ids = ["aruku", "nomu", "oyogu", "hashiru", "taberu", "miru", "kiru-wear"];
  return (
    <>
      <p>{S.p1}</p>
      <p>{S.p2}</p>
      <p className="flex flex-wrap gap-1.5" aria-hidden>
        {U_ENDINGS.map((k) => (
          <span key={k} lang="ja" className="rounded-lg bg-[var(--gold)]/15 px-2.5 py-0.5 text-lg text-[var(--gold)]">
            {k}
          </span>
        ))}
      </p>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 pr-3 font-normal">{S.tableVerb}</th>
              <th className="py-1 pr-3 font-normal">{S.tableMeaning}</th>
              <th className="py-1 font-normal">{S.tableLast}</th>
            </tr>
          </thead>
          <tbody>
            {ids.map((id) => {
              const v = guideVerb(id);
              return (
                <tr key={id} className="border-t border-white/5">
                  <td className="py-1.5 pr-3">
                    <Ja v={{ text: v.dict, kana: v.kana }} reading={reading} />
                  </td>
                  <td className="py-1.5 pr-3 text-text/85">{isEn(T) ? v.meaningEn : v.meaning}</td>
                  <td lang="ja" className="py-1.5 text-lg text-[var(--gold)]">
                    {v.kana.slice(-1)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">{S.tip}</p>
    </>
  );
}

const isEn = (T: T) => T.title === "Verb Building Blocks";

function Stem({ T, reading }: { T: T; reading: Reading }) {
  const S = T.s2;
  const keys = ["polite-nonpast-positive", "polite-past-positive", "polite-nonpast-negative", "plain-nonpast-positive", "plain-nonpast-negative"];
  const polite = form("taberu", "polite-nonpast-positive");
  return (
    <>
      <p>{S.p1}</p>
      <div className="flex flex-wrap items-stretch gap-2" aria-hidden>
        <span className={block("border-[var(--mist)]/40 bg-[var(--mist)]/10")}>
          <span lang="ja" className="block text-2xl">{polite.stem}</span>
          {S.stem}
        </span>
        <span className="self-center text-2xl text-muted">+</span>
        <span className={block("border-[var(--gold)]/40 bg-[var(--gold)]/10")}>
          <span lang="ja" className="block text-2xl">{polite.ending}</span>
          {S.ending}
        </span>
        <span className="self-center text-2xl text-muted">=</span>
        <span className={block("border-white/15 bg-white/5")}>
          <span lang="ja" className="block text-2xl">{polite.text}</span>
          {S.meanings[0]}
        </span>
      </div>
      <p>{S.p2}</p>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 pr-3 font-normal">{S.form}</th>
              <th className="py-1 pr-3 font-normal" lang="ja">食べる</th>
              <th className="py-1 font-normal">{S.meaning}</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k, i) => {
              const f = form("taberu", k);
              return (
                <tr key={k} className="border-t border-white/5">
                  <td className="py-1.5 pr-3 text-text/80">{S.forms[i]}</td>
                  <td className="py-1.5 pr-3">
                    <span className="inline-flex items-center gap-1">
                      <span lang="ja" className="text-lg">
                        <span className="text-[var(--mist)]">{f.stem}</span>
                        <span className="text-[var(--gold)]">{f.ending}</span>
                      </span>
                      <LangSay text={f.kana} lang="ja" label={`${QUIZ.listen}: ${f.text}`} className="size-9" />
                    </span>
                    {reading.romaji && <span className="block text-xs text-[var(--mist)]">{romaji(f.kana)}</span>}
                  </td>
                  <td className="py-1.5 text-text/85">{S.meanings[i]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-sm text-muted">{S.tip}</p>
    </>
  );
}

function Families({ T, reading }: { T: T; reading: Reading }) {
  const S = T.s3;
  return (
    <>
      <p>{S.p1}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <section className={card}>
          <h3 className="font-semibold text-[var(--mist)]">{S.ichidanTitle}</h3>
          <p className="mt-1 text-sm text-text/85">{S.ichidanRule}</p>
          <ul className="mt-3 space-y-2">
            {["taberu", "miru", "kiru-wear"].map((id) => {
              const v = guideVerb(id);
              return (
                <li key={id} className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Ja v={{ text: v.dict, kana: v.kana }} reading={reading} say={false} />
                  <span className="text-muted">→</span>
                  <Ja v={tx(form(id, "polite-nonpast-positive"))} reading={reading} />
                  <Ja v={tx(form(id, "plain-nonpast-negative"))} reading={reading} />
                </li>
              );
            })}
          </ul>
        </section>
        <section className={card}>
          <h3 className="font-semibold text-[var(--gold)]">{S.godanTitle}</h3>
          <p className="mt-1 text-sm text-text/85">{S.godanRule}</p>
          <ul className="mt-3 space-y-2">
            {["aruku", "nomu", "oyogu"].map((id) => {
              const v = guideVerb(id);
              return (
                <li key={id} className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Ja v={{ text: v.dict, kana: v.kana }} reading={reading} say={false} />
                  <span className="text-muted">→</span>
                  <Ja v={tx(form(id, "polite-nonpast-positive"))} reading={reading} />
                  <Ja v={tx(form(id, "plain-nonpast-negative"))} reading={reading} />
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <p>{S.slideNote}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {["aruku", "nomu"].map((id) => (
          <div key={id} className={card}>
            <ol className="space-y-1.5">
              {VOWELS.map((vw, i) => {
                const s = slide(id, vw);
                const on = vw === "a" || vw === "i";
                return (
                  <li key={vw} className={`grid grid-cols-[3.5rem_auto_1fr] items-center gap-2 rounded-lg px-2 py-1 ${on ? "bg-[var(--gold)]/10" : ""}`}>
                    <span className="text-xs text-muted">{S.rowNames[i]}</span>
                    <Jp text={s.text} kana={s.kana} reading={reading} className="text-lg" />
                    <span className="text-xs text-text/75">{S.rowUse[i]}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
      <p className="rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 text-sm">🔑 {S.key}</p>
      <p className="text-sm text-muted">{S.special}</p>
    </>
  );
}

const tx = (f: { text: string; kana: string }): JaText => ({ text: f.text, kana: f.kana });

function Irregular({ T, reading }: { T: T; reading: Reading }) {
  const S = T.s4;
  const rows: { id: string; title: string; wrong: string[] }[] = [
    { id: "suru", title: S.suru, wrong: ["すります", "すらない"] },
    { id: "kuru", title: S.kuru, wrong: ["来ります", "来らない"] },
  ];
  return (
    <>
      <p>{S.p1}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <section key={r.id} className={card}>
            <h3 className="font-semibold" lang="ja">
              {r.title}
            </h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {["polite-nonpast-positive", "plain-nonpast-negative", "polite-past-positive"].map((k) => (
                <li key={k} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-[var(--success)]" aria-hidden />
                  <Ja v={tx(form(r.id, k))} reading={reading} />
                </li>
              ))}
              <li className="flex items-center gap-2 text-muted">
                <X className="size-4 shrink-0 text-[var(--error)]" aria-hidden />
                {S.wrong}{" "}
                <s lang="ja">{r.wrong.join("、")}</s>
              </li>
            </ul>
          </section>
        ))}
      </div>
      <p className="text-sm text-muted">{S.tip}</p>
    </>
  );
}

function Detective({ T, reading }: { T: T; reading: Reading }) {
  const S = T.s5;
  const cases = [
    { name: S.caseA, a: { id: "kiru-wear", word: { text: "着物", kana: "きもの" } }, b: { id: "kiru-cut", word: { text: "切り替え", kana: "きりかえ" } } },
    { name: S.caseB, a: { id: "deru", word: { text: "出口", kana: "でぐち" } }, b: { id: "hairu", word: { text: "入口", kana: "いりぐち" } } },
  ];
  return (
    <>
      <p>{S.p1}</p>
      <p>{S.p2}</p>
      <div className="space-y-3">
        {cases.map((c) => (
          <section key={c.name} className={card}>
            <h3 className="text-xs font-semibold tracking-wide text-muted">{c.name}</h3>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              {[
                { side: c.a, tone: "text-[var(--mist)]", verdict: S.noRi },
                { side: c.b, tone: "text-[var(--gold)]", verdict: S.ri },
              ].map(({ side, tone, verdict }) => {
                const v = guideVerb(side.id);
                return (
                  <div key={side.id} className="rounded-xl bg-white/[0.03] p-3">
                    <p className="flex flex-wrap items-center gap-x-2">
                      <Ja v={{ text: v.dict, kana: v.kana }} reading={reading} />
                      <span className="text-sm text-muted">{isEn(T) ? v.meaningEn : v.meaning}</span>
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
                      <span className="text-muted">🔍</span>
                      <Ja v={side.word} reading={reading} />
                      <span className={tone}>{verdict}</span>
                    </p>
                    <p className="mt-1 flex items-center gap-x-2 text-sm">
                      <span className="text-muted">→</span>
                      <Ja v={tx(form(side.id, "polite-nonpast-positive"))} reading={reading} />
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <p className="text-sm text-muted">{S.tip}</p>
    </>
  );
}

function Castle({ T, reading, passed, onPass }: { T: T; reading: Reading; passed: boolean; onPass: () => void }) {
  const S = T.s6;
  const pieces = [CASTLE.topic, ...CASTLE.middle, CASTLE.verb];
  const [pool] = useState(() => {
    const p = seededShuffle(pieces, "castle");
    return castleIsRight(p.map((x) => x.text)) ? [...p].reverse() : p;
  });
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const sentence = pieces.map((p) => p.text).join("");
  const check = (el: Element) => {
    const ok = castleIsRight(placed.map((i) => pool[i].text));
    setVerdict(ok);
    if (ok) {
      fx.success(el);
      onPass();
    } else fx.error(el);
  };
  return (
    <>
      <p>{S.p1}</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_2fr_1fr]" aria-hidden>
        <span className={block("border-[var(--mist)]/40 bg-[var(--mist)]/10")}>{S.topic}</span>
        <span className={block("border-white/15 bg-white/5")}>{S.middle}</span>
        <span className={block("border-[var(--gold)]/40 bg-[var(--gold)]/10")}>{S.verb}</span>
      </div>
      <p className="text-sm text-text/85">{S.particles}</p>
      <div className={card}>
        <p className="flex flex-wrap items-end gap-x-1.5 gap-y-1">
          {pieces.map((p, k) => (
            <Jp key={k} text={p.text} kana={p.kana ?? p.text} reading={reading} className={`text-lg ${k === 0 ? "text-[var(--mist)]" : k === pieces.length - 1 ? "text-[var(--gold)]" : ""}`} />
          ))}
          <LangSay text={pieces.map((p) => p.kana ?? p.text).join("")} lang="ja" label={`${QUIZ.listen}: ${sentence}`} className="size-9" />
        </p>
        <p className="mt-1 text-sm text-muted">{S.meaning}</p>
      </div>
      <p>{S.p2}</p>
      <div className={card}>
        <p className="text-sm text-muted" lang="en">
          Put the sentence in order: the verb goes last.
        </p>
        <div className={`mt-3 flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed px-2 py-2 ${verdict === null ? "border-white/20" : verdict ? "border-[var(--success)]" : "border-[var(--error)]"}`}>
          {placed.map((i, k) => (
            <button key={k} type="button" disabled={verdict === true} onClick={() => { setPlaced((p) => p.filter((_, j) => j !== k)); setVerdict(null); }} className="min-h-11 rounded-lg bg-white/10 px-3 py-1" aria-label={pool[i].text}>
              <Jp text={pool[i].text} kana={pool[i].kana ?? pool[i].text} reading={reading} className="text-lg" />
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {pool.map((p, i) =>
            placed.includes(i) ? null : (
              <button key={i} type="button" onClick={() => { setPlaced((x) => [...x, i]); setVerdict(null); }} className="min-h-11 rounded-lg border border-white/15 px-3 py-1 hover:border-white/30" aria-label={p.text}>
                <Jp text={p.text} kana={p.kana ?? p.text} reading={reading} className="text-lg" />
              </button>
            ),
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <button type="button" className={realmSecondary} onClick={() => { setPlaced([]); setVerdict(null); }}>
            <RotateCcw className="size-4" aria-hidden />
            {S.reset}
          </button>
          <button type="button" className={`${realmPrimary} flex-1`} disabled={placed.length !== pool.length || verdict === true} onClick={(e) => check(e.currentTarget)}>
            {S.check}
          </button>
        </div>
        {verdict !== null && (
          <p role="status" className={`mt-2 text-sm ${verdict ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
            {verdict ? S.right : S.wrong}
          </p>
        )}
        {passed && verdict === null && <p className="mt-2 text-sm text-[var(--success)]">✓ {T.passed}</p>}
      </div>
    </>
  );
}

function Summary({ T, reading }: { T: T; reading: Reading }) {
  const S = T.s7;
  const examples = [["taberu", "miru"], ["aruku", "nomu"], ["suru", "kuru"]];
  return (
    <>
      <p>{S.p1}</p>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 pr-3 font-normal">{S.family}</th>
              <th className="py-1 pr-3 font-normal">{S.how}</th>
              <th className="py-1 pr-3 font-normal">{S.masu}</th>
              <th className="py-1 font-normal">{S.example}</th>
            </tr>
          </thead>
          <tbody>
            {S.rows.map((r, i) => (
              <tr key={r[0]} className="border-t border-white/5 align-top">
                <td className="py-2 pr-3 font-semibold">{r[0]}</td>
                <td className="py-2 pr-3 text-text/85">{r[1]}</td>
                <td className="py-2 pr-3 text-text/85">{r[2]}</td>
                <td className="py-2">
                  {examples[i].map((id) => {
                    const v = guideVerb(id);
                    return (
                      <span key={id} className="flex items-center gap-1 whitespace-nowrap">
                        <span lang="ja">{v.dict}</span>
                        <span className="text-muted">→</span>
                        <Ja v={tx(form(id, "polite-nonpast-positive"))} reading={reading} />
                      </span>
                    );
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/* ---------------------------------- checks --------------------------------- */

/** A section's check questions, one after another; the section passes when each is answered right. */
function Checks({ T, checks, reading, passed, onPass }: { T: T; checks: GuideCheck[]; reading: Reading; passed: boolean; onPass: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [allRight, setAllRight] = useState(true);
  const [finished, setFinished] = useState(false);
  const c = checks[i];
  const right = picked === c.answer;
  const choose = (k: number, el: Element) => {
    if (picked !== null) return;
    setPicked(k);
    (k === c.answer ? fx.success : fx.error)(el);
    if (k !== c.answer) setAllRight(false);
  };
  const next = () => {
    if (i + 1 < checks.length) {
      setI(i + 1);
      setPicked(null);
      return;
    }
    setFinished(true);
    if (allRight) onPass();
  };
  const restart = () => {
    setI(0);
    setPicked(null);
    setAllRight(true);
    setFinished(false);
  };
  return (
    <section className={`${card} border-[var(--primary)]/30`} aria-labelledby="guide-check">
      <h3 id="guide-check" className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted">
        <span>
          {T.checkTitle}
          {checks.length > 1 && !finished && <span className="ml-2 tabular-nums">{i + 1} / {checks.length}</span>}
        </span>
        {passed && <span className="text-[var(--success)]">✓ {T.passed}</span>}
      </h3>
      {finished ? (
        <div className="mt-3">
          <p role="status" className={`text-sm ${allRight ? "text-[var(--success)]" : "text-text/85"}`}>
            {allRight ? `✓ ${T.passed}` : QUIZ.tryAgain}
          </p>
          {!allRight && (
            <button type="button" className={`${realmSecondary} mt-3`} onClick={restart}>
              <RotateCcw className="size-4" aria-hidden />
              {QUIZ.tryAgain}
            </button>
          )}
        </div>
      ) : (
        <div lang="en" className="mt-2">
          <p className="font-medium">{c.prompt}</p>
          {c.cue && (
            <p className="mt-1">
              <Ja v={c.cue} reading={reading} />
            </p>
          )}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {c.options.map((o, k) => {
              const tone = picked === null ? "border-white/15 hover:border-[var(--primary)]/60" : k === c.answer ? "border-[var(--success)] bg-[var(--success)]/10" : k === picked ? "border-[var(--error)] bg-[var(--error)]/10" : "border-white/10 opacity-60";
              return (
                <button key={k} type="button" disabled={picked !== null} onClick={(e) => choose(k, e.currentTarget)} aria-label={o.kana && o.kana !== o.text ? `${o.text} (${o.kana})` : o.text} className={`min-h-12 rounded-xl border px-3 py-2 text-left ${tone}`}>
                  <Jp text={o.text} kana={o.kana ?? o.text} reading={reading} className="text-lg" />
                </button>
              );
            })}
          </div>
          {picked !== null && (
            <div className="mt-3">
              <p role="status" className={`text-sm font-medium ${right ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
                {right ? QUIZ.correct : QUIZ.wrong}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-text/85">
                {c.why}
                <LangSay text={c.options[c.answer].kana ?? c.options[c.answer].text} lang="ja" label={QUIZ.listen} className="size-9" />
              </p>
              <button type="button" className={`${realmPrimary} mt-3 w-full`} onClick={next} autoFocus>
                {i + 1 < checks.length ? "Next" : "Done"}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

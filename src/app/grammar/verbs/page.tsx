"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { LangSay } from "@/components/game/SayButton";
import { CatTeacher } from "@/components/game/Art";
import { Jp, type Reading } from "@/components/grammar/Jp";
import { ReadingToggles, useJaReading } from "@/components/grammar/useJaReading";
import { useVerbGuideText } from "@/components/grammar/verbGuideText";
import { fx } from "@/lib/fx";
import { shuffle } from "@/lib/cards/battle";
import { toRomaji } from "@/lib/japanese/romaji";
import { seededShuffle } from "@/lib/japanese/sentence";
import {
  CASTLE,
  castleIsRight,
  EXAMPLES,
  extra,
  FIVE_FORMS,
  form,
  GUIDE_CHECKS,
  GUIDE_SECTIONS,
  guideVerb,
  lineKana,
  lineText,
  loadGuideProgress,
  saveGuideProgress,
  slide,
  TE_GROUPS,
  U_ENDINGS,
  VOWELS,
  type Example,
  type ExtraForm,
  type GuideCheck,
  type GuideSection,
  type JaLine,
  type JaText,
} from "@/lib/japanese/verbGuide";

type T = ReturnType<typeof useVerbGuideText>;
type P = { T: T; reading: Reading; en: boolean };

/** Inside a question: English and Japanese only (quiz rule). */
const QUIZ = { correct: "Correct", wrong: "Not quite", tryAgain: "Try again", listen: "Listen", next: "Next", done: "Done" } as const;

const card = "rounded-2xl border border-white/10 bg-black/25 p-4";
const block = (tone: string) => `rounded-xl border px-3 py-2 text-sm ${tone}`;
const th = "py-1 pr-3 font-normal";
const td = "py-1.5 pr-3 align-middle";

/* --------------------------------- pieces --------------------------------- */

/** Japanese with its reading aids and an optional read-aloud button. */
function Ja({ v, reading, big, say = true }: { v: JaText; reading: Reading; big?: boolean; say?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 align-middle">
      <Jp text={v.text} kana={v.kana ?? v.text} reading={reading} className={big ? "text-2xl" : "text-lg"} />
      {say && <LangSay text={v.text} lang="ja" label={`${QUIZ.listen}: ${v.text}`} className="size-9" />}
    </span>
  );
}

/** A line in pieces, so each kanji run gets its own furigana. */
function Line({ l, reading, say = true }: { l: JaLine; reading: Reading; say?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-end gap-y-1 align-middle">
      {l.map((p, i) => (
        <Jp key={i} text={p.text} kana={p.kana ?? p.text} reading={reading} className="text-lg" />
      ))}
      {say && <LangSay text={lineText(l)} lang="ja" label={`${QUIZ.listen}: ${lineText(l)}`} className="ml-1 size-9 self-center" />}
    </span>
  );
}

function ExampleRow({ e, reading, en }: { e: Example; reading: Reading; en: boolean }) {
  return (
    <div className="rounded-xl bg-white/[0.03] px-3 py-2">
      <Line l={e.ja} reading={reading} />
      <p className="text-sm text-muted">{en ? e.en : e.zh}</p>
    </div>
  );
}

const meaningOf = (id: string, en: boolean) => {
  const v = guideVerb(id);
  return en ? v.meaningEn : v.meaning;
};
const dictOf = (id: string): JaText => {
  const v = guideVerb(id);
  return { text: v.dict, kana: v.kana };
};
const tx = (id: string, key: string): JaText => {
  const f = form(id, key);
  return { text: f.text, kana: f.kana };
};

/** A form with its stem and ending in two colours. */
function Split({ id, k, reading }: { id: string; k: string; reading: Reading }) {
  const f = form(id, k);
  return (
    <span className="inline-flex flex-wrap items-center gap-x-1">
      <span lang="ja" className="text-lg">
        <span className="text-[var(--mist)]">{f.stem}</span>
        <span className="text-[var(--gold)]">{f.ending}</span>
      </span>
      <LangSay text={f.text} lang="ja" label={`${QUIZ.listen}: ${f.text}`} className="size-9" />
      {(reading.kana || reading.romaji) && (
        <span className="text-xs text-muted">
          {reading.kana && f.kana !== f.text && f.kana}
          {reading.kana && reading.romaji && f.kana !== f.text && " · "}
          {reading.romaji && toRomaji(f.kana)}
        </span>
      )}
    </span>
  );
}

function Table({ head, children, min }: { head: ReactNode[]; children: ReactNode; min?: string }) {
  return (
    <div className={`${card} overflow-x-auto`}>
      <table className={`w-full text-left text-sm ${min ?? ""}`}>
        <thead className="text-xs text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const Tip = ({ children }: { children: ReactNode }) => <p className="text-sm text-muted">{children}</p>;
const Key = ({ children }: { children: ReactNode }) => <p className="rounded-xl border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-3 py-2 text-sm">🔑 {children}</p>;
const Chip = ({ k }: { k: string }) => (
  <span lang="ja" className="rounded-lg bg-[var(--gold)]/15 px-2.5 py-0.5 text-lg text-[var(--gold)]">
    {k}
  </span>
);

/* ---------------------------------- page ---------------------------------- */

export default function VerbGuidePage() {
  return (
    <Suspense>
      <VerbGuide />
    </Suspense>
  );
}

function VerbGuide() {
  const T = useVerbGuideText();
  const { locale } = useI18n();
  const en = locale === "en";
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
  const p: P = { T, reading, en };

  return (
    <RealmFrame backdrop={false}>
      <Link href="/grammar/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <section id="guide-top" className="mt-2 scroll-mt-4 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <div className="flex items-end gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl sm:text-3xl">{T.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
          </div>
          <CatTeacher className="h-28 w-[5.6rem] shrink-0 sm:h-36 sm:w-[7.2rem]" />
        </div>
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
                aria-label={`${fmt(T.lesson, { n: i + 1 })}: ${T.sectionNames[i]}${done.has(s) ? ` (${T.passed})` : ""}`}
                className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border px-3 text-sm ${i === index ? "border-[var(--primary)] bg-[var(--primary)]/15 text-text" : "border-white/10 text-muted hover:text-text"}`}
              >
                {done.has(s) ? <Check className="size-4 text-[var(--success)]" aria-hidden /> : <span className="tabular-nums">{i + 1}</span>}
                {i === index && <span>{T.sectionNames[i]}</span>}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <article key={section} className="realm-rise mt-5 space-y-4 leading-relaxed">
        <header>
          <p className="text-xs tracking-wide text-muted">{fmt(T.lesson, { n: index + 1 })}</p>
          <h2 className="mt-0.5 text-xl font-semibold sm:text-2xl">{T.sectionNames[index]}</h2>
        </header>
        {section === "what" && <What {...p} />}
        {section === "five" && <Five {...p} />}
        {section === "families" && <Families {...p} />}
        {section === "group2" && <Group2 {...p} />}
        {section === "group1" && <Group1 {...p} />}
        {section === "teta" && <TeTa {...p} />}
        {section === "group3" && <Group3 {...p} />}
        {section === "detective" && <Detective {...p} />}
        {section === "polite" && <Polite {...p} />}
        {section === "more" && <More {...p} />}
        {section === "teUse" && <TeUse {...p} />}
        {section === "sentence" && <Castle {...p} passed={done.has("sentence")} onPass={() => pass("sentence")} />}
        {section === "challenge" && <Summary {...p} />}

        {GUIDE_CHECKS[section].length > 0 && <Checks key={section} T={T} checks={GUIDE_CHECKS[section]} reading={reading} passed={done.has(section)} onPass={() => pass(section)} />}
        {section === "challenge" && done.has("challenge") && (
          <div className={`${card} border-[var(--success)]/40`}>
            <p className="text-sm">{T.challenge.done}</p>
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

/* --------------------------------- lessons -------------------------------- */

function What({ T, reading, en }: P) {
  const S = T.what;
  const clothes = ["plain-nonpast-positive", "plain-past-positive", "plain-nonpast-negative", "te", "polite-nonpast-positive"];
  return (
    <>
      <p>{S.p1}</p>
      <p>{S.p2}</p>
      <p className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm text-muted">{S.uRow}</span>
        {U_ENDINGS.map((k) => (
          <Chip key={k} k={k} />
        ))}
      </p>
      <Table head={[S.tableVerb, T.meaning, S.tableLast]}>
        {["taberu", "nomu", "neru", "aruku", "oyogu", "miru"].map((id) => (
          <tr key={id} className="border-t border-white/5">
            <td className={td}>
              <Ja v={dictOf(id)} reading={reading} />
            </td>
            <td className={`${td} text-text/85`}>{meaningOf(id, en)}</td>
            <td lang="ja" className={`${td} text-lg text-[var(--gold)]`}>
              {guideVerb(id).kana.slice(-1)}
            </td>
          </tr>
        ))}
      </Table>
      <p>{S.p3}</p>
      <Table
        head={[
          <span key="v" lang="ja">
            食べる
          </span>,
          T.meaning,
        ]}
      >
        {clothes.map((k, i) => (
          <tr key={k} className="border-t border-white/5">
            <td className={td}>
              <Split id="taberu" k={k} reading={reading} />
            </td>
            <td className={`${td} text-text/85`}>{S.clothes[i]}</td>
          </tr>
        ))}
      </Table>
      <p>{S.p4}</p>
      <Tip>{S.tip}</Tip>
    </>
  );
}

function Five({ T, reading, en }: P) {
  const S = T.five;
  return (
    <>
      <p>{S.p1}</p>
      <ol className="space-y-3">
        {FIVE_FORMS.map((f, i) => (
          <li key={f.key} className={card}>
            <p className="font-semibold text-[var(--gold)]">
              {i + 1}. {S.names[i]}
            </p>
            <p className="mt-1">
              <Ja v={tx("taberu", f.key)} reading={reading} big />
            </p>
            <p className="mt-1 text-sm text-text/85">{S.uses[i]}</p>
            <div className="mt-2">
              <ExampleRow e={EXAMPLES.five[i]} reading={reading} en={en} />
            </div>
          </li>
        ))}
      </ol>
      <div className={`${card} border-[var(--mist)]/30`}>
        <p className="font-semibold">{S.timeTitle}</p>
        <p className="mt-1 text-sm text-text/85">{S.timeBody}</p>
        <div className="mt-2">
          <ExampleRow e={EXAMPLES.tomorrow} reading={reading} en={en} />
        </div>
      </div>
    </>
  );
}

const FAMILY_VERBS = [
  ["nomu", "kaku", "kau", "hanasu", "iku"],
  ["taberu", "miru", "okiru", "neru"],
  ["suru", "kuru", "benkyou"],
];
const FAMILY_TONE = ["text-[var(--gold)]", "text-[var(--mist)]", "text-[var(--primary)]"];

function Families({ T, reading, en }: P) {
  const S = T.families;
  return (
    <>
      <p>{S.p1}</p>
      <div className="space-y-3">
        {S.fam.map((f, i) => (
          <section key={f.name} className={card}>
            <h3 className={`font-semibold ${FAMILY_TONE[i]}`}>
              {f.name} <span className="ml-1 text-xs font-normal text-muted">{f.alias}</span>
            </h3>
            <p className="mt-1 text-sm text-text/85">{f.body}</p>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {FAMILY_VERBS[i].map((id) => (
                <li key={id} className="inline-flex items-center gap-1 text-sm">
                  <Ja v={dictOf(id)} reading={reading} />
                  <span className="text-muted">{meaningOf(id, en)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <div className={`${card} border-[var(--warning)]/40`}>
        <p className="font-semibold text-[var(--warning)]">⚠ {S.trapTitle}</p>
        <p className="mt-1 text-sm text-text/85">{S.trapBody}</p>
        <table className="mt-2 w-full text-left text-sm">
          <thead className="text-xs text-muted">
            <tr>
              <th className={th}>{S.fam[1].name}</th>
              <th className={th}>{S.fam[0].name}</th>
            </tr>
          </thead>
          <tbody>
            {["plain-nonpast-positive", "polite-nonpast-positive", "plain-nonpast-negative", "te"].map((k) => (
              <tr key={k} className="border-t border-white/5">
                <td className={td}>
                  <Ja v={tx("taberu", k)} reading={reading} />
                </td>
                <td className={td}>
                  <Ja v={tx("kaeru", k)} reading={reading} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Tip>{S.trapTip}</Tip>
    </>
  );
}

const FOUR = ["polite-nonpast-positive", "plain-nonpast-negative", "plain-past-positive", "te"];

function Group2({ T, reading, en }: P) {
  const S = T.group2;
  const v = guideVerb("taberu");
  return (
    <>
      <p>{S.p1}</p>
      <Key>{S.rule}</Key>
      <div className="grid gap-2 sm:grid-cols-[auto_auto_1fr] sm:items-center">
        <div className={block("border-white/15 bg-white/5")}>
          <span className="block text-xs text-muted">{S.step1}</span>
          <span lang="ja" className="text-2xl">
            {v.dict.slice(0, -1)}
            <span className="text-[var(--error)] line-through decoration-2">る</span>
          </span>
        </div>
        <div className={block("border-[var(--mist)]/40 bg-[var(--mist)]/10")}>
          <span className="block text-xs text-muted">{S.step2}</span>
          <span lang="ja" className="text-2xl text-[var(--mist)]">
            {v.dict.slice(0, -1)}
          </span>
        </div>
        <div className={block("border-[var(--gold)]/40 bg-[var(--gold)]/10")}>
          <span className="block text-xs text-muted">{S.step3}</span>
          <ul className="mt-1 space-y-1">
            {FOUR.map((k, i) => (
              <li key={k} className="flex flex-wrap items-center gap-x-2">
                <Split id="taberu" k={k} reading={reading} />
                <span className="text-xs text-text/75">{S.endingMeanings[i]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p>{S.p2}</p>
      <Table
        head={[
          "",
          ...FOUR.map((k) => (
            <span key={k} lang="ja">
              ＋{form("taberu", k).ending}
            </span>
          )),
        ]}
        min="min-w-[30rem]"
      >
        {["miru", "neru", "okiru"].map((id) => (
          <tr key={id} className="border-t border-white/5">
            <td className={td}>
              <Ja v={dictOf(id)} reading={reading} say={false} />
              <span className="block text-xs text-muted">{meaningOf(id, en)}</span>
            </td>
            {FOUR.map((k) => (
              <td key={k} className={td}>
                <Ja v={tx(id, k)} reading={reading} />
              </td>
            ))}
          </tr>
        ))}
      </Table>
      <Tip>{S.tip}</Tip>
    </>
  );
}

function SlideCard({ id, T, reading, en }: { id: string } & P) {
  const S = T.group1;
  return (
    <div className={card}>
      <p className="mb-2 flex items-center gap-2">
        <Ja v={dictOf(id)} reading={reading} />
        <span className="text-sm text-muted">{meaningOf(id, en)}</span>
      </p>
      <ol className="space-y-1">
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
  );
}

function Group1(p: P) {
  const { T, reading, en } = p;
  const S = T.group1;
  const keys = ["plain-nonpast-positive", "polite-nonpast-positive", "plain-nonpast-negative", "plain-past-positive", "te"];
  const names = [T.five.names[1], T.five.names[0], T.five.names[4], T.five.names[3], T.five.names[2]];
  return (
    <>
      <p>{S.p1}</p>
      <p>{S.p2}</p>
      <div className="grid gap-3 lg:grid-cols-3">
        {["nomu", "kaku", "kau"].map((id) => (
          <SlideCard key={id} id={id} {...p} />
        ))}
      </div>
      <Key>{S.key}</Key>
      <Tip>{S.special}</Tip>
      <p>{S.p3}</p>
      <Table head={[T.form, ...["nomu", "kaku"].map((id) => `${guideVerb(id).dict} ${meaningOf(id, en)}`)]}>
        {keys.map((k, i) => (
          <tr key={k} className="border-t border-white/5">
            <td className={`${td} text-text/80`}>{names[i]}</td>
            {["nomu", "kaku"].map((id) => (
              <td key={id} className={td}>
                <Split id={id} k={k} reading={reading} />
              </td>
            ))}
          </tr>
        ))}
      </Table>
    </>
  );
}

function TeTa({ T, reading }: P) {
  const S = T.teta;
  return (
    <>
      <p>{S.p1}</p>
      <ol className="space-y-3">
        {TE_GROUPS.map((g, i) => (
          <li key={g.te} className={card}>
            <p className="flex flex-wrap items-center gap-2">
              {g.ends.map((k) => (
                <Chip key={k} k={k} />
              ))}
              <span className="text-muted">→</span>
              <span lang="ja" className="text-lg">
                {g.te}・{g.ta}
              </span>
            </p>
            <p className="mt-1 text-sm text-text/85">{S.groups[i]}</p>
            <ul className="mt-2 space-y-1">
              {g.verbs.map((id) => (
                <li key={id} className="flex flex-wrap items-center gap-x-2 text-sm">
                  <Ja v={dictOf(id)} reading={reading} say={false} />
                  <span className="text-muted">→</span>
                  <Ja v={tx(id, "te")} reading={reading} />
                  <Ja v={tx(id, "plain-past-positive")} reading={reading} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <div className={`${card} border-[var(--warning)]/40`}>
        <p className="font-semibold text-[var(--warning)]">⭐ {S.ikuTitle}</p>
        <p className="mt-1 text-sm text-text/85">{S.ikuBody}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-2 text-sm">
          <Ja v={dictOf("iku")} reading={reading} say={false} />
          <span className="text-muted">→</span>
          <Ja v={tx("iku", "te")} reading={reading} />
          <Ja v={tx("iku", "plain-past-positive")} reading={reading} />
          <span className="text-muted">
            <X className="inline size-4 text-[var(--error)]" aria-hidden /> <s lang="ja">行いて</s>
          </span>
        </p>
      </div>
    </>
  );
}

function Group3({ T, reading, en }: P) {
  const S = T.group3;
  const cols: [string, string][] = [
    [T.five.names[1], "plain-nonpast-positive"],
    [T.five.names[0], "polite-nonpast-positive"],
    [T.five.names[2], "te"],
    [T.five.names[3], "plain-past-positive"],
    [T.five.names[4], "plain-nonpast-negative"],
  ];
  return (
    <>
      <p>{S.p1}</p>
      <Table head={[T.form, ...["suru", "kuru"].map((id) => `${guideVerb(id).dict} ${meaningOf(id, en)}`)]}>
        {cols.map(([name, k]) => (
          <tr key={k} className="border-t border-white/5">
            <td className={`${td} text-text/80`}>{name}</td>
            {["suru", "kuru"].map((id) => (
              <td key={id} className={td}>
                <Ja v={tx(id, k)} reading={reading} />
              </td>
            ))}
          </tr>
        ))}
        <tr className="border-t border-white/5">
          <td className={`${td} text-text/80`}>{S.potential}</td>
          {["suru", "kuru"].map((id) => (
            <td key={id} className={td}>
              <Ja v={extra(id, "potential")} reading={reading} />
            </td>
          ))}
        </tr>
      </Table>
      <div className={`${card} border-[var(--mist)]/30`}>
        <p className="font-semibold">{S.readingTitle}</p>
        <p className="mt-1 text-sm text-text/85">{S.readingBody}</p>
      </div>
      <p>{S.benkyou}</p>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {["polite-nonpast-positive", "te", "plain-past-positive", "plain-nonpast-negative"].map((k) => (
          <Ja key={k} v={tx("benkyou", k)} reading={reading} />
        ))}
      </p>
      <Tip>{S.iku}</Tip>
    </>
  );
}

function Detective({ T, reading, en }: P) {
  const S = T.detective;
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
              ].map(({ side, tone, verdict }) => (
                <div key={side.id} className="rounded-xl bg-white/[0.03] p-3">
                  <p className="flex flex-wrap items-center gap-x-2">
                    <Ja v={dictOf(side.id)} reading={reading} />
                    <span className="text-sm text-muted">{meaningOf(side.id, en)}</span>
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
                    <span aria-hidden>🔍</span>
                    <Ja v={side.word} reading={reading} />
                    <span className={tone}>{verdict}</span>
                  </p>
                  <p className="mt-1 flex items-center gap-x-2 text-sm">
                    <span className="text-muted">→</span>
                    <Ja v={tx(side.id, "polite-nonpast-positive")} reading={reading} />
                  </p>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      <Tip>{S.tip}</Tip>
    </>
  );
}

function Polite({ T, reading, en }: P) {
  const S = T.polite;
  const rows: [string, string][] = [
    ["plain-nonpast-positive", "polite-nonpast-positive"],
    ["plain-past-positive", "polite-past-positive"],
    ["plain-nonpast-negative", "polite-nonpast-negative"],
    ["plain-past-negative", "polite-past-negative"],
  ];
  return (
    <>
      <p>{S.p1}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <p className={block("border-[var(--gold)]/40 bg-[var(--gold)]/10")}>🎩 {S.politeWho}</p>
        <p className={block("border-[var(--mist)]/40 bg-[var(--mist)]/10")}>👋 {S.plainWho}</p>
      </div>
      <Key>{S.safe}</Key>
      <p>{S.p2}</p>
      <ul className="list-inside list-decimal space-y-1 text-sm text-text/85">
        <li>{S.q1}</li>
        <li>{S.q2}</li>
      </ul>
      <Table head={[T.meaning, S.plain, S.politeCol]}>
        {rows.map(([a, b], i) => (
          <tr key={a} className="border-t border-white/5">
            <td className={`${td} text-text/85`}>{S.meanings[i]}</td>
            <td className={td}>
              <Ja v={tx("nomu", a)} reading={reading} />
            </td>
            <td className={td}>
              <Ja v={tx("nomu", b)} reading={reading} />
            </td>
          </tr>
        ))}
      </Table>
      <p>{S.p3}</p>
      <div className="space-y-2">
        {EXAMPLES.coffee.map((e, i) => (
          <ExampleRow key={i} e={e} reading={reading} en={en} />
        ))}
      </div>
    </>
  );
}

function FormPairs({ ids, a, b, headA, headB, reading, en }: { ids: string[]; a: ExtraForm; b: ExtraForm; headA: string; headB: string; reading: Reading; en: boolean }) {
  return (
    <table className="mt-2 w-full text-left text-sm">
      <thead className="text-xs text-muted">
        <tr>
          <th className={th} />
          <th className={th}>{headA}</th>
          <th className={th}>{headB}</th>
        </tr>
      </thead>
      <tbody>
        {ids.map((id) => (
          <tr key={id} className="border-t border-white/5">
            <td className={td}>
              <span lang="ja">{guideVerb(id).dict}</span>
              <span className="block text-xs text-muted">{meaningOf(id, en)}</span>
            </td>
            <td className={td}>
              <Ja v={extra(id, a)} reading={reading} />
            </td>
            <td className={td}>
              <Ja v={extra(id, b)} reading={reading} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function More({ T, reading, en }: P) {
  const S = T.more;
  const parts: { title: string; body: string; ids: string[]; a: ExtraForm; b: ExtraForm; ex: number[]; note: string }[] = [
    { title: S.taiTitle, body: S.taiBody, ids: ["taberu", "iku", "nomu"], a: "tai", b: "taiPolite", ex: [0, 1], note: S.taiNote },
    { title: S.letsTitle, body: S.letsBody, ids: ["taberu", "nomu", "iku"], a: "volitional", b: "mashou", ex: [2], note: "" },
    { title: S.canTitle, body: S.canBody, ids: ["taberu", "nomu", "kaku", "hanasu", "iku"], a: "potential", b: "potentialPolite", ex: [3], note: S.canNote },
  ];
  return (
    <>
      <p>{S.p1}</p>
      {parts.map((x) => (
        <section key={x.title} className={card}>
          <h3 className="font-semibold text-[var(--gold)]">{x.title}</h3>
          <p className="mt-1 text-sm text-text/85">{x.body}</p>
          <div className="overflow-x-auto">
            <FormPairs ids={x.ids} a={x.a} b={x.b} headA={S.casual} headB={S.politeCol} reading={reading} en={en} />
          </div>
          <div className="mt-2 space-y-2">
            {x.ex.map((i) => (
              <ExampleRow key={i} e={EXAMPLES.more[i]} reading={reading} en={en} />
            ))}
          </div>
          {x.note && <p className="mt-2 text-xs text-muted">{x.note}</p>}
        </section>
      ))}
    </>
  );
}

function TeUse({ T, reading, en }: P) {
  const S = T.teUse;
  const forms: { ids: string[]; kind?: ExtraForm; ex: number[] }[] = [
    { ids: ["taberu", "miru", "kiku", "matsu"], kind: "teKudasai", ex: [0] },
    { ids: ["taberu", "nomu", "benkyou"], kind: "teImasu", ex: [1] },
    { ids: [], ex: [2, 3] },
    { ids: [], ex: [4] },
  ];
  return (
    <>
      <p>{S.p1}</p>
      {S.uses.map((u, i) => {
        const f = forms[i];
        return (
          <section key={u.title} className={card}>
            <h3 className="font-semibold text-[var(--gold)]">
              {i + 1}. {u.title}
            </h3>
            <p className="mt-1 text-sm text-text/85">{u.body}</p>
            {f.kind && (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                {f.ids.map((id) => (
                  <Ja key={id} v={extra(id, f.kind!)} reading={reading} />
                ))}
              </p>
            )}
            <div className="mt-2 space-y-2">
              {f.ex.map((n) => (
                <ExampleRow key={n} e={EXAMPLES.te[n]} reading={reading} en={en} />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Castle({ T, reading, passed, onPass }: P & { passed: boolean; onPass: () => void }) {
  const S = T.sentence;
  const pieces = [CASTLE.topic, ...CASTLE.middle, CASTLE.verb];
  const [pool] = useState(() => {
    const p = seededShuffle(pieces, "castle");
    return castleIsRight(p.map((x) => x.text)) ? [...p].reverse() : p;
  });
  const [placed, setPlaced] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);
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
        <Line l={pieces} reading={reading} />
        <p className="mt-1 text-sm text-muted">{S.meaning}</p>
      </div>
      <p>{S.p2}</p>
      <div className={card}>
        <p className="text-sm text-muted" lang="en">
          Put the sentence in order: the verb goes last.
        </p>
        <div className={`mt-3 flex min-h-14 flex-wrap items-center gap-2 rounded-xl border border-dashed px-2 py-2 ${verdict === null ? "border-white/20" : verdict ? "border-[var(--success)]" : "border-[var(--error)]"}`}>
          {placed.map((i, k) => (
            <button
              key={k}
              type="button"
              disabled={verdict === true}
              onClick={() => {
                setPlaced((p) => p.filter((_, j) => j !== k));
                setVerdict(null);
              }}
              className="min-h-11 rounded-lg bg-white/10 px-3 py-1"
              aria-label={pool[i].text}
            >
              <Jp text={pool[i].text} kana={pool[i].kana ?? pool[i].text} reading={reading} className="text-lg" />
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {pool.map((p, i) =>
            placed.includes(i) ? null : (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setPlaced((x) => [...x, i]);
                  setVerdict(null);
                }}
                className="min-h-11 rounded-lg border border-white/15 px-3 py-1 hover:border-white/30"
                aria-label={p.text}
              >
                <Jp text={p.text} kana={p.kana ?? p.text} reading={reading} className="text-lg" />
              </button>
            ),
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            className={realmSecondary}
            onClick={() => {
              setPlaced([]);
              setVerdict(null);
            }}
          >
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

function Summary({ T, reading }: P) {
  const S = T.challenge;
  const examples = [
    ["taberu", "miru"],
    ["nomu", "kaku"],
    ["suru", "kuru"],
  ];
  const tone = [FAMILY_TONE[1], FAMILY_TONE[0], FAMILY_TONE[2]];
  return (
    <>
      <p>{S.p1}</p>
      <Table head={[S.family, S.how, S.masu, S.example]} min="min-w-[34rem]">
        {S.rows.map((r, i) => (
          <tr key={r[0]} className="border-t border-white/5 align-top">
            <td className={`${td} font-semibold ${tone[i]}`}>{r[0]}</td>
            <td className={`${td} text-text/85`}>{r[1]}</td>
            <td className={`${td} text-text/85`}>{r[2]}</td>
            <td className={td}>
              {examples[i].map((id) => (
                <span key={id} className="flex items-center gap-1 whitespace-nowrap">
                  <span lang="ja">{guideVerb(id).dict}</span>
                  <span className="text-muted">→</span>
                  <Ja v={tx(id, "polite-nonpast-positive")} reading={reading} />
                </span>
              ))}
            </td>
          </tr>
        ))}
      </Table>
      <section className={card}>
        <h3 className="font-semibold">{S.roadmapTitle}</h3>
        <ol className="mt-2 space-y-2">
          {S.stages.map(([step, body]) => (
            <li key={step} className="flex gap-3 text-sm">
              <span className="h-fit shrink-0 rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs text-[var(--primary)]">{step}</span>
              <span className="text-text/85">{body}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-muted">{S.outro}</p>
      </section>
    </>
  );
}

/* ---------------------------------- checks --------------------------------- */

/** An option in Latin letters is an English meaning, not Japanese to read aloud. */
const isJa = (o: JaLine) => !/[A-Za-z]/.test(lineText(o));

/** A lesson's check questions, one after another; the lesson passes when each is answered right. */
function Checks({ T, checks, reading, passed, onPass }: { T: T; checks: GuideCheck[]; reading: Reading; passed: boolean; onPass: () => void }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [allRight, setAllRight] = useState(true);
  const [finished, setFinished] = useState(false);
  // Option order per check, shuffled at the start of each attempt so the answer's place isn't fixed.
  const order = () => checks.map((x) => shuffle(x.options.map((_, k) => k)));
  const [orders, setOrders] = useState(order);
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
    setOrders(order());
  };
  const answer = c.options[c.answer];
  return (
    <section className={`${card} border-[var(--primary)]/30`} aria-labelledby="guide-check">
      <h3 id="guide-check" className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted">
        <span>
          {T.checkTitle}
          {checks.length > 1 && !finished && (
            <span className="ml-2 tabular-nums">
              {i + 1} / {checks.length}
            </span>
          )}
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
              <Line l={c.cue} reading={reading} />
            </p>
          )}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(orders[i] ?? c.options.map((_, k) => k)).map((k) => {
              const o = c.options[k];
              const tone =
                picked === null ? "border-white/15 hover:border-[var(--primary)]/60" : k === c.answer ? "border-[var(--success)] bg-[var(--success)]/10" : k === picked ? "border-[var(--error)] bg-[var(--error)]/10" : "border-white/10 opacity-60";
              const ja = isJa(o);
              const label = lineText(o) + (ja && lineKana(o) !== lineText(o) ? ` (${lineKana(o)})` : "");
              return (
                <button key={k} type="button" disabled={picked !== null} onClick={(e) => choose(k, e.currentTarget)} aria-label={label} className={`min-h-12 rounded-xl border px-3 py-2 text-left ${tone}`}>
                  {ja ? <Line l={o} reading={reading} say={false} /> : <span>{lineText(o)}</span>}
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
                {isJa(answer) && <LangSay text={lineText(answer)} lang="ja" label={QUIZ.listen} className="size-9" />}
              </p>
              <button type="button" className={`${realmPrimary} mt-3 w-full`} onClick={next} autoFocus>
                {i + 1 < checks.length ? QUIZ.next : QUIZ.done}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

"use client";

import { ArchiveLandmark } from "@/components/game/ArchiveLandmark";
import { Loading } from "@/components/ui/Loading";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, Blocks, Check, Hammer, Library, Lock, ScrollText, Swords, Tent } from "lucide-react";
import { useSentenceText } from "@/components/grammar/sentencesText";
import { JA_BOOK_COURSE, stagesOf } from "@/lib/japanese/bookSentences";
import { useLiveQuery } from "dexie-react-hooks";
import { getDB } from "@/lib/db";
import { JA_VOCAB_THEME, JA_WORDS } from "@/data/japaneseVocab";
import { useShelfText } from "@/components/grammar/wordsText";
import { useVerbGuideText } from "@/components/grammar/verbGuideText";
import { GUIDE_SECTIONS, loadGuideProgress } from "@/lib/japanese/verbGuide";
import { fmt, useI18n } from "@/i18n";
import { art } from "@/components/game/Art";
import { RealmFrame, StageLabel, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useGrammarData } from "@/components/grammar/useGrammarData";
import { grammarPoint } from "@/data/japanese";
import { chapterStates, dueGrammar, grammarStage, learnedCards, workshopNext } from "@/lib/japanese/progress";

export default function GrammarPage() {
  const { t, locale } = useI18n();
  const G = t.grammar;
  const en = locale === "en";
  const { attempts, japanese, today } = useGrammarData();
  const W = useShelfText();
  // The Word Shelf: Japanese vocabulary cards collected from the workshop's words.
  const shelf = useLiveQuery(() => getDB().vocabulary.filter((v) => !!v.themeIds?.includes(JA_VOCAB_THEME)).count(), []) ?? 0;
  // Sentence Study: the book's Japanese sentences, understood and recognised.
  const S = useSentenceText();
  const book = useLiveQuery(async () => {
    const db = getDB();
    const m = (await db.materials.toArray()).find((x) => x.courseKey === JA_BOOK_COURSE);
    if (!m) return { n: 0, u: 0 };
    const [units, acts] = await Promise.all([db.learningUnits.where("materialId").equals(m.id).count(), db.learningActivities.where("materialId").equals(m.id).toArray()]);
    const ids = new Set(acts.map((a) => a.learningUnitId));
    return { n: units, u: [...ids].filter((id) => stagesOf(acts.filter((a) => a.learningUnitId === id)).understood).length };
  }, []) ?? { n: 0, u: 0 };

  // The Verb Building Blocks guide: the teaching material, kept on this device.
  const VG = useVerbGuideText();
  const [guideDone, setGuideDone] = useState(0);
  useEffect(() => setGuideDone(loadGuideProgress().size), []);
  const guideTotal = GUIDE_SECTIONS.length;

  if (!attempts) return <RealmFrame backdrop={false}><Loading label={t.loading} /></RealmFrame>;

  const chapters = chapterStates(attempts);
  const due = new Set(dueGrammar(attempts, today));
  const learned = learnedCards(attempts);
  const next = workshopNext(attempts, today);
  const forgeState = chapters.find((c) => c.chapter.id === "forge")!;
  const learnChapter = next.kind === "chapter" ? next.chapter : chapters.filter((c) => c.unlocked).at(-1)!.chapter;
  const recommended = next.kind === "review" ? "review" : guideDone < guideTotal ? "verbs" : next.kind === "chapter" && next.chapter.id === "forge" ? "forge" : next.kind === "chapter" ? "learn" : null;
  const nodes = [
    { key: "verbs", icon: Blocks, title: VG.title, body: guideDone < guideTotal ? fmt(VG.hubBody, { done: guideDone, total: guideTotal }) : VG.hubDone, href: "/grammar/verbs/", cta: G.play },
    { key: "learn", icon: BookOpen, title: fmt(G.continueChapter, { chapter: en ? learnChapter.nameEn : learnChapter.name }), body: en ? learnChapter.loreEn : learnChapter.lore, href: learnChapter.id === "forge" ? null : `/grammar/play/?chapter=${learnChapter.id}`, cta: G.play },
    { key: "forge", icon: Hammer, title: G.forgeTitle, body: forgeState.unlocked ? fmt(G.nodeForgeBody, { done: forgeState.done, total: forgeState.total }) : G.locked, href: forgeState.unlocked ? "/grammar/play/?chapter=forge" : null, cta: G.play },
    { key: "battle", icon: Swords, title: en ? "Particle Card Battle" : "助詞卡牌對戰", body: en ? "Lay noun cards with particle badges and hit the guardian with sentences that work." : "替名詞卡配上助詞徽章，排出正確的句子攻擊守衛。", href: "/grammar/battle/", cta: G.play },
    { key: "story", icon: BookOpen, title: en ? "Picture Stories" : "日文繪本故事", body: en ? "Read a folk tale scene by scene, then clear each page of ink with the right particle." : "一場一場讀日本民間故事，每個場景用對的助詞打倒墨影。", href: "/grammar/story/?id=kasajizo", cta: G.play },
    { key: "sentences", icon: ScrollText, title: S.hubTitle, body: book.n ? fmt(S.hubBody, book) : S.hubEmpty, href: "/grammar/sentences/", cta: G.play },
    { key: "words", icon: Library, title: W.shelfLink, body: fmt(W.shelfBody, { n: shelf, total: JA_WORDS.length }), href: "/grammar/words/", cta: G.play },
    { key: "review", icon: Tent, title: G.nodeReview, body: due.size ? fmt(G.nodeReviewDue, { n: due.size }) : G.nodeReviewNone, href: due.size ? "/grammar/play/?review=1" : null, cta: G.play },
  ];

  return (
    <RealmFrame backdrop={false}>

      {/* The moonlit pagoda seen through the torii (world-ja), as on the page behind. */}
      <section className="relative overflow-hidden rounded-3xl border border-[var(--primary)]/30">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("world-ja")} alt="" aria-hidden className="absolute inset-0 size-full object-cover brightness-[0.7]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#141a2c]/90 via-[#141a2c]/55 to-transparent" aria-hidden />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art("cat-explorer")} alt="" aria-hidden className="absolute -right-4 bottom-0 hidden h-[115%] object-contain sm:block" />
        <div className="relative max-w-md p-5 sm:p-7">
          <h1 className="font-display text-2xl sm:text-3xl">
            {G.region} {!en && <span className="block text-sm font-normal text-muted">{G.regionEn}</span>}
          </h1>
          <p className="mt-2 text-sm text-text/85">{G.lore}</p>
          {!japanese && (
            <>
              <p className="mt-4 text-sm text-[var(--warning)]">{G.needJapanese}</p>
              <Link href="/languages/" className={`${realmPrimary} mt-3`}>
                {G.addJapanese}
              </Link>
            </>
          )}
        </div>
      </section>

      <ArchiveLandmark />

      {japanese && (
        <section className="mt-5 rounded-3xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm sm:p-5">
          <ol className="relative space-y-2 before:absolute before:top-5 before:bottom-5 before:left-[1.95rem] before:border-l before:border-dashed before:border-[var(--gold)]/30">
            {nodes.map((node) => {
              const rec = node.key === recommended;
              return (
                <li key={node.key} className={`relative flex flex-wrap items-center gap-3 rounded-2xl p-3 ${rec ? "bg-white/5 ring-1 ring-[var(--primary)]/40" : ""} ${node.href ? "" : "opacity-60"}`}>
                  <span className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border ${rec ? "border-[var(--primary)] bg-[#16202b] text-[var(--primary)]" : "border-white/15 bg-[#121820] text-muted"}`}>
                    <node.icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">
                      {node.title}
                      {rec && <span className="rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-xs text-[var(--primary)]">{t.learn.game.recommended}</span>}
                    </span>
                    <span className="block text-sm text-muted">{node.body}</span>
                  </span>
                  {node.href && (
                    <Link href={node.href} className={`${rec ? realmPrimary : realmSecondary} w-full sm:w-auto`}>
                      {node.cta}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <ol className="mt-6 space-y-4">
        {chapters.map((c, i) => (
          <li key={c.chapter.id}>
            <section className={`rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur-sm sm:p-5 ${c.unlocked ? "" : "opacity-60"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs tracking-wide text-muted">{fmt(G.chapter, { n: i + 1 })}</p>
                  <h2 className="mt-0.5 flex items-center gap-2 text-lg font-semibold">
                    {!c.unlocked && <Lock className="size-4 shrink-0" aria-hidden />}
                    {en ? c.chapter.nameEn : c.chapter.name}
                  </h2>
                  <p className="mt-1 text-sm text-muted">{c.unlocked ? (en ? c.chapter.loreEn : c.chapter.lore) : G.locked}</p>
                </div>
                <span className={`flex shrink-0 items-center gap-1 text-sm tabular-nums ${c.cleared ? "text-[var(--success)]" : "text-muted"}`} title={G.cards}>
                  {c.cleared && <Check className="size-4" aria-hidden />}
                  {fmt(G.cardCount, { done: c.done, total: c.total })}
                </span>
              </div>

              <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {c.points.map(({ id, mastery }) => {
                  const p = grammarPoint(id)!;
                  const stage = grammarStage(mastery, learned.has(id));
                  return (
                    <li key={id} className={`flex items-center gap-3 rounded-xl border bg-gradient-to-b from-[#1a212b] to-[#121820] px-3 py-2 ${stage === "new" ? "border-dashed border-white/10" : "border-white/15"}`}>
                      <span lang="ja" className={`flex h-10 min-w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 px-1.5 font-semibold whitespace-nowrap text-[var(--gold)] ${p.label.length > 2 ? "text-xs" : "text-sm"}`}>
                        {p.label}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{p.titleEn}</span>
                        <span className="flex flex-wrap items-center gap-x-1.5 text-xs">
                          {stage === "new" ? <span className="text-muted">{G.stages.new}</span> : <StageLabel level={mastery.level} />}
                          {stage !== "new" && <span className="text-muted">· {G.stages[stage]}</span>}
                          {due.has(id) && <span className="text-[var(--warning)]">· {t.learn.game.due}</span>}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>

              {c.unlocked && japanese && (
                <Link href={`/grammar/play/?chapter=${c.chapter.id}`} className={`${realmSecondary} mt-3`}>
                  {c.cleared ? G.practiseAgain : G.play}
                </Link>
              )}
            </section>
          </li>
        ))}
      </ol>
    </RealmFrame>
  );
}

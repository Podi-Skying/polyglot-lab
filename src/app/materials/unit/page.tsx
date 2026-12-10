"use client";

import { JA_BOOK_COURSE, isJapanesePromptUnit } from "@/lib/japanese/bookSentences";
import { SentenceQuiz } from "@/components/review/SentenceQuiz";
import { glossOf } from "@/lib/cards/gloss";
import { Loading } from "@/components/ui/Loading";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft, ChevronLeft, ChevronRight, Eye, Pencil } from "lucide-react";
import { ASSESSMENT_DIMENSIONS, type AssessmentDimension, type LearningUnit, type ReviewCard, type ReviewGrade } from "@/types";
import { useAppData } from "@/components/layout/AppProvider";
import { Badge, Button, Card, Disclosure, Field, Notice, textareaClass, inputClass } from "@/components/ui";
import { ChunkForm, VocabularyForm } from "@/components/learning/forms";
import { fmt, useI18n } from "@/i18n";
import { getDB } from "@/lib/db";
import { recordActivity, recordRecall, updateUnit } from "@/lib/db/learning";
import { isUnitReady } from "@/lib/scheduling/units";
import { previewIntervals } from "@/lib/scheduling/srs";
import { scoreRecall, type RecallScore } from "@/lib/evidence/recall";
import { gradeFromRecall } from "@/lib/review/autoGrade";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { RecallFeedback } from "@/components/learning/RecallFeedback";
import { LangSay } from "@/components/game/SayButton";

export default function UnitPage() {
  return (
    <Suspense>
      <UnitView />
    </Suspense>
  );
}

function UnitView() {
  const { t } = useI18n();
  const L = t.learn;
  const { languages, today } = useAppData();
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  const data = useLiveQuery(async () => {
    const db = getDB();
    const unit = await db.learningUnits.get(id);
    if (!unit) return { unit: null };
    const [material, siblings, card, activities, chunks, words] = await Promise.all([
      db.materials.get(unit.materialId),
      db.learningUnits.where("materialId").equals(unit.materialId).sortBy("unitNumber"),
      db.reviewCards.where("[itemType+itemId]").equals(["unit", unit.id]).first(),
      db.learningActivities.where("learningUnitId").equals(unit.id).toArray(),
      db.chunks.where("learningUnitId").equals(unit.id).toArray(),
      db.vocabulary.where("learningUnitId").equals(unit.id).toArray(),
    ]);
    return { unit, material, siblings, card, activities, chunks, words };
  }, [id]);

  const loaded = data?.unit ? data : null;
  const timer = useStudyTimer(
    loaded?.unit
      ? {
          languageId: loaded.unit.languageId,
          method: loaded.material?.learningMethods[0] ?? "chunks",
          materialId: loaded.unit.materialId,
          learningUnitId: loaded.unit.id,
        }
      : null,
    today,
    IDLE_AFTER_MS.recall,
  );

  // The book course's Japanese side has its own staged page.
  const toSentences = loaded?.material?.courseKey === JA_BOOK_COURSE ? `/grammar/sentences/?id=${loaded.unit.id}` : null;
  useEffect(() => {
    if (toSentences) router.replace(toSentences);
  }, [toSentences, router]);

  if (!data || toSentences) return <Loading label={t.loading} />;
  if (!data.unit) return <Card><p className="text-sm">{L.unit.notFound}</p></Card>;

  const { unit, material, siblings, card, activities } = data;
  const idx = siblings.findIndex((s) => s.id === unit.id);
  const prev = siblings[idx - 1];
  const next = siblings[idx + 1];
  const lang = languages.find((l) => l.id === unit.languageId);
  const ready = isUnitReady(unit);
  const history = [...activities].sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/materials/view/?id=${unit.materialId}`} className="inline-flex items-center gap-1 text-sm text-muted hover:text-text">
          <ArrowLeft className="size-4" aria-hidden />
          {material?.title ?? L.unit.backToMaterial}
        </Link>
        <nav className="flex items-center gap-1" aria-label={L.materials.units}>
          {prev ? (
            <Link href={`/materials/unit/?id=${prev.id}`} className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm text-muted hover:bg-surface-muted hover:text-text" aria-label={L.common.prev}>
              <ChevronLeft className="size-4" aria-hidden />
              {prev.title}
            </Link>
          ) : null}
          {next ? (
            <Link href={`/materials/unit/?id=${next.id}`} className="flex h-10 items-center gap-1 rounded-lg px-2 text-sm text-muted hover:bg-surface-muted hover:text-text" aria-label={L.common.next}>
              {next.title}
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </nav>
      </div>

      <header className="mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{unit.title}</h1>
        <Badge tone={unit.status === "mastered" ? "success" : unit.status === "new" ? "muted" : "primary"}>{L.unitStatuses[unit.status]}</Badge>
        <span className="text-sm text-muted">{card ? fmt(L.unit.nextReview, { date: card.dueDate }) : L.unit.notScheduled}</span>
      </header>
      <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />

      {/* Recall first: it is the evidence that counts. Everything else is one level deeper. */}
      <div className="space-y-5">
        <Card aria-labelledby="s3">
          <h2 id="s3" className="text-lg font-semibold">{isJapanesePromptUnit(unit, lang?.code) ? L.unit.quizTitle : L.unit.steps.recall}</h2>
          <p className="mb-3 text-sm text-muted">{isJapanesePromptUnit(unit, lang?.code) ? L.unit.quizHint : L.unit.recallHint}</p>
          {ready ? (
            <Recall key={unit.id} unit={unit} card={card} langCode={lang?.code} nextHref={next ? `/materials/unit/?id=${next.id}` : undefined} />
          ) : (
            <Notice>{L.unit.needContent}</Notice>
          )}
        </Card>

        <Card aria-labelledby="s4">
          <h2 id="s4" className="text-lg font-semibold">{L.unit.steps.apply}</h2>
          <p className="mb-3 text-sm text-muted">{L.unit.applyHint}</p>
          <Apply unit={unit} langCode={lang?.code} />
          {activities.some((a) => a.activityType === "apply") && (
            <>
              <h3 className="mt-4 mb-2 text-sm font-medium">{L.unit.yourSentences}</h3>
              <ul className="space-y-1 text-sm">
                {activities
                  .filter((a) => a.activityType === "apply" && a.text)
                  .map((a) => (
                    <li key={a.id} className="flex items-center gap-1 rounded-lg bg-surface-muted py-1 pr-1 pl-3">
                      <span lang={lang?.code} className="flex-1">{a.text}</span>
                      <LangSay text={a.text} lang={lang?.code} />
                    </li>
                  ))}
              </ul>
            </>
          )}
        </Card>

        <Disclosure title={L.unit.content} open={editing || !ready}>
          <div className="mb-2 flex justify-end">
            <Button size="sm" variant="ghost" onClick={() => setEditing((e) => !e)} aria-expanded={editing}>
              <Pencil className="size-4" aria-hidden />
              {editing ? L.common.close : L.common.edit}
            </Button>
          </div>
          {editing ? <UnitEditor unit={unit} onDone={() => setEditing(false)} /> : <UnitContent unit={unit} langCode={lang?.code} />}
        </Disclosure>

        <Disclosure title={L.unit.more}>
          <section aria-labelledby="s1" className="space-y-2">
            <h3 id="s1" className="font-semibold">{L.unit.steps.understand}</h3>
            <p className="text-sm text-muted">{L.unit.understandHint}</p>
            <OnceButton label={L.unit.markUnderstood} done={L.unit.understood} disabled={!unit.prompt && !unit.content} onClick={() => recordActivity(unit, "understand", today)} />
          </section>

          <section aria-labelledby="s2" className="mt-6 space-y-2 border-t border-border pt-5">
            <h3 id="s2" className="font-semibold">{L.unit.steps.extract}</h3>
            <p className="text-sm text-muted">{L.unit.extractHint}</p>
            <Extract unit={unit} />
            {(data.chunks.length > 0 || data.words.length > 0) && (
              <ul className="mt-2 space-y-1 text-sm">
                {data.chunks.map((c) => (
                  <li key={c.id} className="flex items-center gap-1">
                    <span className="flex-1">
                      <Badge className="mr-1.5">{L.itemTypes.chunk}</Badge>
                      <span lang={lang?.code}>{c.expression}</span> <span className="text-muted">— {c.translation}</span>
                    </span>
                    <LangSay text={c.expression} lang={lang?.code} />
                  </li>
                ))}
                {data.words.map((w) => (
                  <li key={w.id} className="flex items-center gap-1">
                    <span className="flex-1">
                      <Badge className="mr-1.5">{L.itemTypes.vocabulary}</Badge>
                      <span lang={lang?.code}>{w.word}</span> {glossOf(w) && <span className="text-muted">— {glossOf(w)}</span>}
                    </span>
                    <LangSay text={w.word} lang={lang?.code} />
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="s5" className="mt-6 space-y-2 border-t border-border pt-5">
            <h3 id="s5" className="font-semibold">{L.unit.steps.assess}</h3>
            <p className="text-xs text-muted">{L.assessment.hint}</p>
            <Assess unit={unit} last={[...activities].reverse().find((a) => a.activityType === "assess")?.scores} />
            <p className="text-xs text-muted">{L.unit.masteryRule}</p>
          </section>

          <section aria-labelledby="hist" className="mt-6 border-t border-border pt-5">
            <h3 id="hist" className="mb-2 font-semibold">{L.unit.history}</h3>
            {history.length === 0 ? (
              <p className="text-sm text-muted">{L.unit.noHistory}</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {history.slice(0, 30).map((a) => (
                  <li key={a.id} className="flex flex-wrap gap-x-2">
                    <span className="tabular-nums text-muted">{a.date}</span>
                    <span className="font-medium">{L.unit.activities[a.activityType]}</span>
                    {a.grade && <span className="text-muted">{L.grades[a.grade]}</span>}
                    {a.autoVerdict && <span className="text-muted">{L.evidence.autoScore} {L.evidence.verdicts[a.autoVerdict]}</span>}
                    {a.scores && (
                      <span className="text-muted">
                        {ASSESSMENT_DIMENSIONS.filter((d) => a.scores?.[d] !== undefined)
                          .map((d) => `${L.assessment[d]} ${a.scores![d]}`)
                          .join(" · ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </Disclosure>
      </div>
    </div>
  );
}

function UnitContent({ unit, langCode }: { unit: LearningUnit; langCode?: string }) {
  const { t } = useI18n();
  const L = t.learn;
  const [show, setShow] = useState(false);
  // Rows in the language being learned get a read-aloud button.
  const row = (label: string, value?: string, lang?: string) =>
    value ? (
      <div>
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="mt-0.5 flex items-start gap-1">
          <span lang={lang} className="flex-1 break-words whitespace-pre-wrap">{value}</span>
          {lang && <LangSay text={value} lang={lang} className="-mt-2" />}
        </dd>
      </div>
    ) : null;
  if (!unit.prompt && !unit.content) return <p className="text-sm text-muted italic">{t.learn.materials.emptyUnit}</p>;
  return (
    <dl className="space-y-3">
      {!isJapanesePromptUnit(unit, langCode) && row(L.unit.prompt, unit.prompt)}
      {unit.content &&
        (show ? (
          row(L.unit.answer, unit.content, langCode)
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setShow(true)}>
            <Eye className="size-4" aria-hidden />
            {L.review.showAnswer}
          </Button>
        ))}
      {row(L.unit.translation, unit.translation)}
      {row(L.unit.pattern, unit.pattern, langCode)}
      {row(L.unit.grammarNotes, unit.grammarNotes)}
      {row(L.unit.notes, unit.notes)}
    </dl>
  );
}

function UnitEditor({ unit, onDone }: { unit: LearningUnit; onDone: () => void }) {
  const { t } = useI18n();
  const L = t.learn;
  const [f, setF] = useState({
    prompt: unit.prompt ?? "",
    content: unit.content ?? "",
    translation: unit.translation ?? "",
    pattern: unit.pattern ?? "",
    grammarNotes: unit.grammarNotes ?? "",
    notes: unit.notes ?? "",
  });
  const fields: { key: keyof typeof f; label: string; area?: boolean }[] = [
    { key: "prompt", label: L.unit.prompt, area: true },
    { key: "content", label: L.unit.answer, area: true },
    { key: "translation", label: L.unit.translation },
    { key: "pattern", label: L.unit.pattern },
    { key: "grammarNotes", label: L.unit.grammarNotes, area: true },
    { key: "notes", label: L.unit.notes, area: true },
  ];
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const changes = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() ? v.trim().slice(0, 10000) : undefined]));
    await updateUnit(unit.id, changes);
    onDone();
  }
  return (
    <form onSubmit={save} className="space-y-3">
      {fields.map(({ key, label, area }) => (
        <Field key={key} label={label} htmlFor={`u-${key}`}>
          {area ? (
            <textarea id={`u-${key}`} className={`${textareaClass} min-h-16`} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
          ) : (
            <input id={`u-${key}`} className={inputClass} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} />
          )}
        </Field>
      ))}
      <p className="text-xs text-muted">{L.unit.editHint}</p>
      <div className="flex gap-2">
        <Button type="submit" variant="primary">{L.common.save}</Button>
        <Button variant="ghost" onClick={onDone}>{L.common.cancel}</Button>
      </div>
    </form>
  );
}

function OnceButton({ label, done, onClick, disabled }: { label: string; done: string; onClick: () => Promise<unknown>; disabled?: boolean }) {
  const [clicked, setClicked] = useState(false);
  return clicked ? (
    <p className="text-sm text-success" role="status">{done}</p>
  ) : (
    <Button variant="secondary" disabled={disabled} onClick={async () => { await onClick(); setClicked(true); }}>
      {label}
    </Button>
  );
}

function Recall({ unit, card, langCode, nextHref }: { unit: LearningUnit; card?: ReviewCard; langCode?: string; nextHref?: string }) {
  const { t } = useI18n();
  const L = t.learn;
  const { settings, today } = useAppData();
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [graded, setGraded] = useState<ReviewGrade | null>(null);
  const intervals = previewIntervals(card ?? { step: 0 }, settings.reviewIntervals);
  const [score, setScore] = useState<RecallScore | null>(null);

  const [round, setRound] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  /** The typed answer sets the grade (lib/review/autoGrade); showing the answer first is Again. No self-rating. */
  async function check(gaveUp: boolean) {
    if (revealed || (!gaveUp && !answer.trim())) return;
    const s = !gaveUp && unit.content ? scoreRecall(answer, unit.content) : null;
    const g = gradeFromRecall(s?.verdict, gaveUp);
    setScore(s);
    setRevealed(true);
    await recordRecall(unit, answer, g, today, settings.reviewIntervals);
    setGraded(g);
  }
  // An English book sentence: an understanding question, never its Japanese prompt, never a self-rating.
  if (isJapanesePromptUnit(unit, langCode)) {
    if (!quizDone) return <SentenceQuiz key={round} unit={unit} today={today} ladder={settings.reviewIntervals} onNext={() => setQuizDone(true)} />;
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="ghost" onClick={() => { setRound((r) => r + 1); setQuizDone(false); }}>{L.review.again}</Button>
        {nextHref && (
          <Link href={nextHref} className="ml-auto inline-flex h-11 items-center gap-1 rounded-xl bg-primary px-4 text-sm font-medium text-on-primary transition-transform active:scale-[0.97]">
            {L.unit.nextSentence}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
    );
  }
  if (graded) {
    return (
      <div>
        <div className="rounded-xl border border-success/30 bg-success/5 px-3 py-2">
          <p className="text-xs text-muted">{L.review.reference}</p>
          <div className="flex items-start gap-1">
            <p lang={langCode} className="flex-1 font-medium">{unit.content}</p>
            <LangSay text={unit.content} lang={langCode} className="-mt-1.5 -mr-1.5" />
          </div>
        </div>
        {score && <RecallFeedback score={score} />}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <p className={`text-sm ${graded === "again" ? "text-error" : graded === "hard" ? "text-warning" : "text-success"}`} role="status">
          {L.grades[graded]} · {intervals[graded] === 0 ? L.common.today : fmt(L.common.inDays, { n: intervals[graded] })}
        </p>
        <Button size="sm" variant="ghost" onClick={() => { setGraded(null); setRevealed(false); setAnswer(""); setScore(null); }}>{L.review.again}</Button>
        {nextHref && (
          <Link href={nextHref} className="ml-auto inline-flex h-11 items-center gap-1 rounded-xl bg-primary px-4 text-sm font-medium text-on-primary transition-transform active:scale-[0.97]">
            {L.unit.nextSentence}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        )}
      </div>
      </div>
    );
  }
  return (
    <div>
      <p className="mb-2 rounded-xl bg-surface-muted px-3 py-2 text-base">{unit.prompt}</p>
      <label htmlFor="u-recall" className="sr-only">{L.review.typeAnswer}</label>
      <textarea id="u-recall" lang={langCode} placeholder={L.review.typeAnswer} className={textareaClass} value={answer} readOnly={revealed} onChange={(e) => setAnswer(e.target.value)} spellCheck={false} autoComplete="off" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => void check(true)}>
          <Eye className="size-4" aria-hidden />
          {L.review.showAnswer}
        </Button>
        <Button variant="primary" disabled={!answer.trim()} onClick={() => void check(false)}>
          {L.game.check}
        </Button>
      </div>
    </div>
  );
}

function Apply({ unit, langCode }: { unit: LearningUnit; langCode?: string }) {
  const { t } = useI18n();
  const L = t.learn;
  const { today } = useAppData();
  const [text, setText] = useState("");
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim()) return;
        await recordActivity(unit, "apply", today, { text: text.trim().slice(0, 5000) });
        setText("");
      }}
    >
      <textarea lang={langCode} aria-label={L.unit.steps.apply} placeholder={L.unit.applyPlaceholder} className={`${textareaClass} min-h-16`} value={text} onChange={(e) => setText(e.target.value)} />
      <Button type="submit" variant="secondary" className="mt-2" disabled={!text.trim()}>
        {L.unit.saveApply}
      </Button>
    </form>
  );
}

function Extract({ unit }: { unit: LearningUnit }) {
  const { t } = useI18n();
  const L = t.learn;
  const { languages, today } = useAppData();
  const [open, setOpen] = useState<"chunk" | "word" | null>(null);
  const base = { languageId: unit.languageId, materialId: unit.materialId, learningUnitId: unit.id };
  if (open === "chunk")
    return <ChunkForm languages={languages} today={today} initial={{ ...base, examples: unit.content ? [unit.content] : [] }} onDone={() => setOpen(null)} />;
  if (open === "word")
    return <VocabularyForm languages={languages} today={today} initial={{ ...base, exampleSentence: unit.content }} onDone={() => setOpen(null)} />;
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" variant="secondary" onClick={() => setOpen("chunk")}>{L.unit.addChunk}</Button>
      <Button size="sm" variant="secondary" onClick={() => setOpen("word")}>{L.unit.addWord}</Button>
    </div>
  );
}

function Assess({ unit, last }: { unit: LearningUnit; last?: Partial<Record<AssessmentDimension, number>> }) {
  const { t } = useI18n();
  const L = t.learn;
  const { today } = useAppData();
  const [scores, setScores] = useState<Partial<Record<AssessmentDimension, number>>>(last ?? {});
  const [saved, setSaved] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        await recordActivity(unit, "assess", today, { scores });
        setSaved(true);
      }}
      className="space-y-2"
    >
      {ASSESSMENT_DIMENSIONS.map((d) => (
        <fieldset key={d} className="flex flex-wrap items-center justify-between gap-2">
          <legend className="sr-only">{L.assessment[d]}</legend>
          <span className="text-sm">{L.assessment[d]}</span>
          <div className="flex gap-1" role="radiogroup" aria-label={L.assessment[d]}>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={scores[d] === n}
                onClick={() => { setScores({ ...scores, [d]: n }); setSaved(false); }}
                className={`size-9 rounded-lg border text-sm tabular-nums ${scores[d] === n ? "border-primary bg-primary text-on-primary" : "border-border hover:bg-surface-muted"}`}
              >
                {n}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" variant="secondary" size="sm" disabled={Object.keys(scores).length === 0}>{L.assessment.save}</Button>
        {saved && <span className="text-sm text-success" role="status">{L.common.saved}</span>}
      </div>
    </form>
  );
}

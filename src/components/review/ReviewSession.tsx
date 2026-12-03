"use client";

import { glossOf } from "@/lib/cards/gloss";
import { dictionaryExampleOf } from "@/lib/cards/training";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eye, Timer } from "lucide-react";
import { REVIEW_GRADES, type Language, type ReviewGrade } from "@/types";
import { Badge, Button, Card, LanguageDot, ProgressBar, Select, textareaClass } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import type { ReviewItem } from "@/lib/review/queue";
import { previewIntervals } from "@/lib/scheduling/srs";
import { recordRecall, reviewCard, saveMistake } from "@/lib/db/learning";
import { methodForReview } from "@/lib/evidence/tasks";
import { scoreRecall } from "@/lib/evidence/recall";
import { IDLE_AFTER_MS } from "@/lib/evidence/timer";
import { useStudyTimer } from "@/hooks/useStudyTimer";
import { StudyTimerBar } from "@/components/learning/StudyTimerBar";
import { RecallFeedback } from "@/components/learning/RecallFeedback";
import { MISTAKE_CATEGORIES, type MasteryLevel, type MistakeCategory, type Vocabulary } from "@/types";
import { getDB } from "@/lib/db";
import { masteryMap, type CardMastery } from "@/lib/cards/mastery";
import { CardEvolution } from "@/components/fx/CardEvolution";

/** A vocabulary card's level replayed from its saved answers and reviews (the same rule as everywhere else). */
async function savedMastery(vocabId: string): Promise<{ card: Vocabulary; mastery: CardMastery } | null> {
  const db = getDB();
  const card = await db.vocabulary.get(vocabId);
  if (!card) return null;
  const [attempts, logs] = await Promise.all([db.cardAttempts.where("cardId").equals(vocabId).toArray(), db.reviewLogs.toArray()]);
  const mastery = masteryMap([card], attempts, logs.filter((l) => l.itemType === "vocabulary" && l.itemId === vocabId)).get(vocabId);
  return mastery ? { card, mastery } : null;
}

export function ReviewSession({
  items,
  languages,
  today,
  ladder,
  deadlineMs,
  short,
  onExit,
}: {
  items: ReviewItem[];
  languages: Language[];
  today: string;
  ladder: number[];
  /** Hidden Moments: session length in ms. */
  deadlineMs?: number;
  /** Started from "5-minute session": recorded as its own short session. */
  short?: boolean;
  onExit: () => void;
}) {
  const { t } = useI18n();
  const L = t.learn;
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [answer, setAnswer] = useState("");
  const [reviewed, setReviewed] = useState<ReviewItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [mistakeCat, setMistakeCat] = useState<MistakeCategory>("grammar");
  const [mistakeSaved, setMistakeSaved] = useState(false);
  /** A card the saved review just moved up a Box: shown beside the next card, never blocking it. */
  const [evolution, setEvolution] = useState<{ card: Vocabulary; mastery: CardMastery; from: MasteryLevel; key: number } | null>(null);
  useEffect(() => {
    if (!evolution) return;
    const id = window.setTimeout(() => setEvolution(null), 3200);
    return () => window.clearTimeout(id);
  }, [evolution]);
  const startedAt = useRef(Date.now());
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!deadlineMs) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [deadlineMs]);

  const timeLeft = deadlineMs ? Math.max(0, deadlineMs - (now - startedAt.current)) : null;
  const timeUp = timeLeft === 0;
  const finished = index >= items.length || (timeUp && !revealed);
  const current = finished ? undefined : items[index];
  const lang = current ? languages.find((l) => l.id === current.card.languageId) : undefined;
  const timer = useStudyTimer(
    current
      ? {
          languageId: current.card.languageId,
          method: methodForReview(current.card.itemType),
          materialId: current.kind === "unit" ? current.item.materialId : undefined,
          short,
        }
      : null,
    today,
    current?.kind === "unit" ? IDLE_AFTER_MS.recall : IDLE_AFTER_MS.flashcards,
  );
  const score = revealed && current?.kind === "unit" && answer.trim() && current.item.content ? scoreRecall(answer, current.item.content) : null;

  const grade = useCallback(
    async (g: ReviewGrade) => {
      if (!current || busy) return;
      setBusy(true);
      try {
        if (current.kind === "unit") await recordRecall(current.item, answer, g, today, ladder);
        else {
          const vocabId = current.card.itemType === "vocabulary" ? current.card.itemId : null;
          const before = vocabId ? await savedMastery(vocabId) : null;
          await reviewCard(current.card.id, g, today, ladder);
          // Only when the saved review, replayed, puts the card on a higher Box.
          const after = vocabId ? await savedMastery(vocabId) : null;
          if (before && after && after.mastery.level > before.mastery.level) setEvolution({ card: after.card, mastery: after.mastery, from: before.mastery.level, key: Date.now() });
        }
        setReviewed((r) => [...r, current]);
        setIndex((i) => i + 1);
        setRevealed(false);
        setAnswer("");
        setMistakeSaved(false);
      } finally {
        setBusy(false);
      }
    },
    [current, busy, answer, today, ladder],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA" || target.tagName === "INPUT" || target.tagName === "SELECT") return;
      if (!current) return;
      if (!revealed && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && ["1", "2", "3", "4"].includes(e.key)) {
        grade(REVIEW_GRADES[Number(e.key) - 1]);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, revealed, grade]);

  if (finished || !current) {
    const minutes = Math.round(timer.activeMs / 6_000) / 10;
    return (
      <Card className="mx-auto max-w-xl py-10 text-center">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-success/10 text-success">
          <Check className="size-6" aria-hidden />
        </div>
        <h2 className="text-xl font-semibold">{timeUp ? L.review.timeUp : L.review.doneTitle}</h2>
        {evolution && <CardEvolution key={evolution.key} card={evolution.card} mastery={evolution.mastery} from={evolution.from} className="mx-auto max-w-sm text-left" />}
        <p className="mt-1 text-sm text-muted">{fmt(L.review.doneBody, { n: reviewed.length })}</p>
        {short && timeUp && <p className="mt-1 text-sm text-muted">{L.evidence.quickDone}</p>}
        {minutes > 0 && (
          <p className="mt-2 text-sm text-success" role="status">
            {fmt(L.review.timedLogged, { n: minutes })}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={onExit}>
            {L.review.backToReview}
          </Button>
        </div>
      </Card>
    );
  }

  const intervals = previewIntervals(current.card, ladder);
  const label = (d: number) => (d === 0 ? L.common.today : fmt(L.common.inDays, { n: d }));

  async function addMistake() {
    if (!current || current.kind !== "unit" || !answer.trim()) return;
    await saveMistake(
      {
        languageId: current.item.languageId,
        context: "recall",
        original: answer.trim().slice(0, 5000),
        correction: current.item.content ?? "",
        category: mistakeCat,
        materialId: current.item.materialId,
        learningUnitId: current.item.id,
      },
      today,
    );
    setMistakeSaved(true);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span className="tabular-nums">{fmt(L.review.progress, { done: index + 1, total: items.length })}</span>
        {timeLeft !== null && (
          <span className="flex items-center gap-1 tabular-nums font-medium text-text" aria-live="polite">
            <Timer className="size-4" aria-hidden />
            {fmt(L.review.timeLeft, { time: `${Math.floor(timeLeft / 60000)}:${String(Math.floor((timeLeft % 60000) / 1000)).padStart(2, "0")}` })}
          </span>
        )}
        <Button size="sm" variant="ghost" onClick={onExit}>
          {L.common.close}
        </Button>
      </div>
      <ProgressBar value={index} max={items.length} label={L.review.title} className="mb-4" />
      <StudyTimerBar activeMs={timer.activeMs} status={timer.status} onPause={timer.pause} />
      {evolution && <CardEvolution key={evolution.key} card={evolution.card} mastery={evolution.mastery} from={evolution.from} className="mb-4" />}

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs">
          <LanguageDot color={lang?.color ?? "#94a3b8"} />
          <span className="font-medium">{lang?.name}</span>
          <Badge>{L.itemTypes[current.kind]}</Badge>
          {current.kind === "unit" && (
            <span className="text-muted">
              {current.materialTitle} {current.item.title}
            </span>
          )}
        </div>

        <Front item={current} langName={lang?.name ?? ""} />

        {current.kind === "unit" && (
          <div className="mt-4">
            <label htmlFor="recall" className="mb-1.5 block text-sm font-medium">
              {L.review.typeAnswer}
            </label>
            <textarea
              id="recall"
              lang={lang?.code}
              className={textareaClass}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              readOnly={revealed}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        )}

        {!revealed ? (
          <Button variant="primary" className="mt-5 w-full" onClick={() => setRevealed(true)}>
            <Eye className="size-4" aria-hidden />
            {L.review.showAnswer}
          </Button>
        ) : (
          <>
            <div className="mt-5 border-t border-border pt-5">
              <Back item={current} />
              {current.kind === "unit" && (
                <>
                  {score && <RecallFeedback score={score} />}
                  {answer.trim() && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {mistakeSaved ? (
                        <p className="text-sm text-success" role="status">
                          {L.review.mistakeAdded}
                        </p>
                      ) : (
                        <>
                          <Select
                            ariaLabel={L.common.category}
                            value={mistakeCat}
                            onChange={setMistakeCat}
                            className="h-9 w-auto"
                            options={MISTAKE_CATEGORIES.map((c) => ({ value: c, label: L.mistakeCategories[c] }))}
                          />
                          <Button size="sm" variant="secondary" onClick={addMistake}>
                            {L.review.addToMistakes}
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
            <p className="mt-5 text-xs font-medium">{L.evidence.selfRating}</p>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REVIEW_GRADES.map((g, i) => (
                <button
                  key={g}
                  type="button"
                  disabled={busy}
                  onClick={() => grade(g)}
                  title={L.gradeHelp[g]}
                  className={`flex min-h-14 flex-col items-center justify-center rounded-xl border px-2 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${
                    g === "again"
                      ? "border-error/40 text-error hover:bg-error/10"
                      : g === "hard"
                        ? "border-warning/40 text-warning hover:bg-warning/10"
                        : g === "good"
                          ? "border-primary/40 text-primary hover:bg-primary/10"
                          : "border-success/40 text-success hover:bg-success/10"
                  }`}
                >
                  <span>
                    <span className="mr-1 hidden text-xs opacity-60 sm:inline">{i + 1}</span>
                    {L.grades[g]}
                  </span>
                  <span className="text-xs font-normal opacity-80">{label(intervals[g])}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>
      <p className="mt-3 hidden text-center text-xs text-muted sm:block">{L.review.keyboard}</p>
    </div>
  );
}

function Front({ item, langName }: { item: ReviewItem; langName: string }) {
  const { t } = useI18n();
  const L = t.learn;
  switch (item.kind) {
    case "chunk":
      return <p className="text-2xl font-semibold break-words">{item.item.expression}</p>;
    case "vocabulary":
      return <p className="text-3xl font-semibold break-words">{item.item.word}</p>;
    case "unit":
      return (
        <>
          <p className="mb-2 text-xs text-muted">{fmt(L.review.recallPrompt, { lang: langName })}</p>
          <p className="text-xl leading-relaxed font-medium break-words">{item.item.prompt}</p>
        </>
      );
    case "mistake":
      return (
        <>
          <p className="mb-2 text-xs text-muted">{L.review.fixMistake}</p>
          <p className="text-xl break-words">{item.item.original}</p>
        </>
      );
  }
}

function Back({ item }: { item: ReviewItem }) {
  const { t } = useI18n();
  const L = t.learn;
  const row = (label: string, value?: string) =>
    value ? (
      <div className="mt-2">
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="break-words">{value}</dd>
      </div>
    ) : null;
  switch (item.kind) {
    case "chunk":
      return (
        <dl>
          <p className="text-lg font-medium">{item.item.translation}</p>
          {item.item.examples.slice(0, 3).map((ex) => (
            <p key={ex} className="mt-1 text-sm italic text-muted">
              {ex}
            </p>
          ))}
          {row(L.library.usageNotes, item.item.usageNotes)}
        </dl>
      );
    case "vocabulary":
      // English words are reviewed in English: the definition, never a Chinese translation.
      if (item.item.languageId === "lang-en")
        return (
          <dl lang="en">
            <p className="text-lg font-medium">{[item.item.partOfSpeech, glossOf(item.item)].filter(Boolean).join(" · ") || item.item.word}</p>
            {row("Pronunciation", item.item.pronunciation)}
            {row("Example", item.item.exampleSentence ?? dictionaryExampleOf(item.item))}
            {row("Collocations", item.item.collocations?.join(" · "))}
            {row("Synonyms", item.item.dictionary?.synonyms?.join(" · "))}
          </dl>
        );
      return (
        <dl>
          <p className="text-lg font-medium">{[item.item.partOfSpeech, item.item.translation].filter(Boolean).join(" · ")}</p>
          {row(L.review.pronunciation, item.item.pronunciation)}
          {row(L.review.example, [item.item.exampleSentence, item.item.exampleTranslation].filter(Boolean).join(" — ") || undefined)}
          {row(L.review.mnemonic, item.item.mnemonic)}
        </dl>
      );
    case "unit":
      return (
        <dl>
          <dt className="text-xs text-muted">{L.review.reference}</dt>
          <dd className="text-lg font-medium break-words">{item.item.content}</dd>
          {row(L.unit.pattern, item.item.pattern)}
          {row(L.unit.grammarNotes, item.item.grammarNotes)}
        </dl>
      );
    case "mistake":
      return (
        <dl>
          <p className="text-lg font-medium text-success break-words">{item.item.correction}</p>
          {row(L.review.explanation, item.item.explanation)}
        </dl>
      );
  }
}

"use client";

import { useState } from "react";
import {
  CHUNK_CATEGORIES,
  MISTAKE_CATEGORIES,
  VOCAB_CATEGORIES,
  type Chunk,
  type ChunkCategory,
  type Language,
  type Mistake,
  type MistakeCategory,
  type VocabCategory,
  type Vocabulary,
} from "@/types";
import { Button, Field, Select, inputClass, textareaClass } from "@/components/ui";
import { useI18n } from "@/i18n";
import { saveChunk, saveMistake, saveVocabulary } from "@/lib/db/learning";

const clean = (s: string) => {
  const v = s.trim();
  return v ? v : undefined;
};

interface FormProps<T> {
  languages: Language[];
  today: string;
  initial?: Partial<T>;
  onDone: (id?: string) => void;
}

function LanguageSelect({ languages, value, onChange, id }: { languages: Language[]; value: string; onChange: (v: string) => void; id: string }) {
  return <Select id={id} value={value} onChange={onChange} options={languages.map((l) => ({ value: l.id, label: l.name }))} />;
}

export function ChunkForm({ languages, today, initial, onDone }: FormProps<Chunk>) {
  const { t } = useI18n();
  const L = t.learn;
  const [languageId, setLanguageId] = useState(initial?.languageId ?? languages[0]?.id ?? "");
  const [expression, setExpression] = useState(initial?.expression ?? "");
  const [translation, setTranslation] = useState(initial?.translation ?? "");
  const [category, setCategory] = useState<ChunkCategory>(initial?.category ?? "other");
  const [examples, setExamples] = useState((initial?.examples ?? []).join("\n"));
  const [usageNotes, setUsageNotes] = useState(initial?.usageNotes ?? "");
  const [formality, setFormality] = useState<"" | "formal" | "neutral" | "casual">(initial?.formality ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const valid = expression.trim() && translation.trim() && languageId;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const id = await saveChunk(
      {
        id: initial?.id,
        languageId,
        expression: expression.trim().slice(0, 1000),
        translation: translation.trim().slice(0, 1000),
        category,
        examples: examples.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 50),
        usageNotes: clean(usageNotes),
        formality: formality || undefined,
        notes: clean(notes),
        materialId: initial?.materialId,
        learningUnitId: initial?.learningUnitId,
      },
      today,
    );
    onDone(id);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label={L.common.language} htmlFor="c-lang">
        <LanguageSelect id="c-lang" languages={languages} value={languageId} onChange={setLanguageId} />
      </Field>
      <Field label={L.common.category} htmlFor="c-cat">
        <Select id="c-cat" value={category} onChange={setCategory} options={CHUNK_CATEGORIES.map((c) => ({ value: c, label: L.chunkCategories[c] }))} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={L.library.expression} htmlFor="c-exp">
          <input id="c-exp" required maxLength={1000} className={inputClass} value={expression} onChange={(e) => setExpression(e.target.value)} placeholder="I'm not entirely sure whether…" />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={L.library.translation} htmlFor="c-tr">
          <input id="c-tr" required maxLength={1000} className={inputClass} value={translation} onChange={(e) => setTranslation(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={L.library.examples} htmlFor="c-ex">
          <textarea id="c-ex" className={textareaClass} value={examples} onChange={(e) => setExamples(e.target.value)} />
        </Field>
      </div>
      <Field label={`${L.library.usageNotes} ${L.common.optional}`} htmlFor="c-use">
        <input id="c-use" maxLength={5000} className={inputClass} value={usageNotes} onChange={(e) => setUsageNotes(e.target.value)} />
      </Field>
      <Field label={`${L.library.formality} ${L.common.optional}`} htmlFor="c-form">
        <Select
          id="c-form"
          value={formality}
          onChange={setFormality}
          options={[{ value: "", label: "—" }, ...(["formal", "neutral", "casual"] as const).map((f) => ({ value: f, label: L.formality[f] }))]}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label={`${L.common.notes} ${L.common.optional}`} htmlFor="c-notes">
          <input id="c-notes" maxLength={5000} className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </div>
      <FormButtons valid={Boolean(valid)} onCancel={() => onDone()} />
    </form>
  );
}

export function VocabularyForm({ languages, today, initial, onDone }: FormProps<Vocabulary>) {
  const { t } = useI18n();
  const L = t.learn;
  const [languageId, setLanguageId] = useState(initial?.languageId ?? languages[0]?.id ?? "");
  const [word, setWord] = useState(initial?.word ?? "");
  const [pronunciation, setPronunciation] = useState(initial?.pronunciation ?? "");
  const [translation, setTranslation] = useState(initial?.translation ?? "");
  const [partOfSpeech, setPartOfSpeech] = useState(initial?.partOfSpeech ?? "");
  const [category, setCategory] = useState<VocabCategory>(initial?.category ?? "everyday");
  const [exampleSentence, setExampleSentence] = useState(initial?.exampleSentence ?? "");
  const [exampleTranslation, setExampleTranslation] = useState(initial?.exampleTranslation ?? "");
  const [mnemonic, setMnemonic] = useState(initial?.mnemonic ?? "");
  const [source, setSource] = useState(initial?.source ?? "");
  const valid = word.trim() && translation.trim() && languageId;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const id = await saveVocabulary(
      {
        id: initial?.id,
        languageId,
        word: word.trim().slice(0, 300),
        pronunciation: clean(pronunciation),
        translation: translation.trim().slice(0, 1000),
        partOfSpeech: clean(partOfSpeech),
        category,
        exampleSentence: clean(exampleSentence),
        exampleTranslation: clean(exampleTranslation),
        mnemonic: clean(mnemonic),
        source: clean(source),
        materialId: initial?.materialId,
        learningUnitId: initial?.learningUnitId,
      },
      today,
    );
    onDone(id);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label={L.common.language} htmlFor="v-lang">
        <LanguageSelect id="v-lang" languages={languages} value={languageId} onChange={setLanguageId} />
      </Field>
      <Field label={L.common.category} htmlFor="v-cat">
        <Select id="v-cat" value={category} onChange={setCategory} options={VOCAB_CATEGORIES.map((c) => ({ value: c, label: L.vocabCategories[c] }))} />
      </Field>
      <Field label={L.library.word} htmlFor="v-word">
        <input id="v-word" required maxLength={300} className={inputClass} value={word} onChange={(e) => setWord(e.target.value)} />
      </Field>
      <Field label={`${L.library.pronunciation} ${L.common.optional}`} htmlFor="v-pron">
        <input id="v-pron" maxLength={300} className={inputClass} value={pronunciation} onChange={(e) => setPronunciation(e.target.value)} />
      </Field>
      <Field label={L.library.translation} htmlFor="v-tr">
        <input id="v-tr" required maxLength={1000} className={inputClass} value={translation} onChange={(e) => setTranslation(e.target.value)} />
      </Field>
      <Field label={`${L.library.partOfSpeech} ${L.common.optional}`} htmlFor="v-pos">
        <input id="v-pos" maxLength={50} className={inputClass} value={partOfSpeech} onChange={(e) => setPartOfSpeech(e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label={`${L.library.exampleSentence} ${L.common.optional}`} htmlFor="v-ex">
          <input id="v-ex" maxLength={2000} className={inputClass} value={exampleSentence} onChange={(e) => setExampleSentence(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={`${L.library.exampleTranslation} ${L.common.optional}`} htmlFor="v-ext">
          <input id="v-ext" maxLength={2000} className={inputClass} value={exampleTranslation} onChange={(e) => setExampleTranslation(e.target.value)} />
        </Field>
      </div>
      <Field label={`${L.library.mnemonic} ${L.common.optional}`} htmlFor="v-mn">
        <input id="v-mn" maxLength={2000} className={inputClass} value={mnemonic} onChange={(e) => setMnemonic(e.target.value)} />
      </Field>
      <Field label={`${L.library.source} ${L.common.optional}`} htmlFor="v-src">
        <input id="v-src" maxLength={300} className={inputClass} value={source} onChange={(e) => setSource(e.target.value)} />
      </Field>
      <FormButtons valid={Boolean(valid)} onCancel={() => onDone()} />
    </form>
  );
}

const CONTEXTS = ["recall", "writing", "conversation", "speaking", "other"] as const;

export function MistakeForm({ languages, today, initial, onDone }: FormProps<Mistake>) {
  const { t } = useI18n();
  const L = t.learn;
  const [languageId, setLanguageId] = useState(initial?.languageId ?? languages[0]?.id ?? "");
  const [context, setContext] = useState<string>(initial?.context ?? "writing");
  const [original, setOriginal] = useState(initial?.original ?? "");
  const [correction, setCorrection] = useState(initial?.correction ?? "");
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [category, setCategory] = useState<MistakeCategory | "">(initial?.category ?? "grammar");
  const valid = original.trim() && correction.trim() && languageId;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    const id = await saveMistake(
      {
        id: initial?.id,
        languageId,
        context,
        original: original.trim().slice(0, 5000),
        correction: correction.trim().slice(0, 5000),
        explanation: clean(explanation),
        category: category || undefined,
        materialId: initial?.materialId,
        learningUnitId: initial?.learningUnitId,
        resolved: initial?.resolved,
      },
      today,
    );
    onDone(id);
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
      <Field label={L.common.language} htmlFor="m-lang">
        <LanguageSelect id="m-lang" languages={languages} value={languageId} onChange={setLanguageId} />
      </Field>
      <Field label={L.common.category} htmlFor="m-cat">
        <Select id="m-cat" value={category} onChange={setCategory} options={MISTAKE_CATEGORIES.map((c) => ({ value: c, label: L.mistakeCategories[c] }))} />
      </Field>
      <Field label={L.library.context} htmlFor="m-ctx">
        <Select
          id="m-ctx"
          value={(CONTEXTS as readonly string[]).includes(context) ? context : "other"}
          onChange={setContext}
          options={CONTEXTS.map((c) => ({ value: c, label: L.library.contexts[c] }))}
        />
      </Field>
      <div className="sm:col-span-2">
        <Field label={L.library.original} htmlFor="m-orig">
          <textarea id="m-orig" required maxLength={5000} className={textareaClass} value={original} onChange={(e) => setOriginal(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={L.library.correction} htmlFor="m-corr">
          <textarea id="m-corr" required maxLength={5000} className={textareaClass} value={correction} onChange={(e) => setCorrection(e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label={`${L.library.explanation} ${L.common.optional}`} htmlFor="m-exp">
          <input id="m-exp" maxLength={5000} className={inputClass} value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </Field>
      </div>
      <FormButtons valid={Boolean(valid)} onCancel={() => onDone()} />
    </form>
  );
}

function FormButtons({ valid, onCancel }: { valid: boolean; onCancel: () => void }) {
  const { t } = useI18n();
  return (
    <div className="flex gap-2 sm:col-span-2">
      <Button type="submit" variant="primary" disabled={!valid}>
        {t.learn.common.save}
      </Button>
      <Button variant="ghost" onClick={onCancel}>
        {t.learn.common.cancel}
      </Button>
    </div>
  );
}

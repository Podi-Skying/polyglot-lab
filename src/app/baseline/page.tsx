"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Download, ExternalLink, Headphones, Mic, Pause, Play, RotateCcw, Square, Trash2 } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { useAppData } from "@/components/layout/AppProvider";
import { addDays } from "@/lib/dates";
import { newId } from "@/lib/id";
import { CUE_CARDS, FREEZE_START, bandFor, retestDate, baselineDB, recorderMime, speechStats, type BaselineRecord, type Module } from "@/lib/baseline";

/**
 * The baseline test page (lib/baseline.ts): listening and reading on the official IELTS samples with a
 * timer here, the scores saved; and an IELTS Part 2 long turn recorded here, kept to compare in four weeks.
 */

const OFFICIAL = "https://ielts.org/take-a-test/preparation-resources/sample-test-questions";
const MODULE_KEY = "polyglot.baseline.module";

const TEXT = {
  en: {
    back: "World map",
    title: "Baseline test",
    lore: "An outside measure of your English, so progress isn't judged by the app's own points. Take it today, then again on the retest day, the same way.",
    retest: "Retest on {date}",
    freeze: "Feature freeze until {date}: only fixes, no new features, so the retest measures your progress, not changes to the app.",
    firstTime: "Take your first baseline today. The retest date appears once it's saved.",
    lrTitle: "Listening and reading",
    lrBody: "Take them here: timed, marked for you, and saved with an approximate band.",
    mockListening: "Listening test · 40 questions · about 30 minutes",
    mockReading: "Reading test (Academic) · 40 questions · 60 minutes",
    mockNote: "Written for Polyglot Lab in the IELTS format, so the band is an estimate.",
    mockTag: "app mock test",
    officialTag: "official sample",
    officialTitle: "Official IELTS samples (optional, you mark them)",
    officialBody: "For a check against the real thing: answer on ielts.org, time yourself here, then save how many you got right.",
    official: "Open the official IELTS samples",
    module: "Your test",
    academic: "Academic",
    general: "General Training",
    timer: "Timer",
    listening: "Listening",
    reading: "Reading",
    start: "Start",
    pause: "Pause",
    reset: "Reset",
    timeUp: "Time's up.",
    section: "Section",
    correct: "Right",
    outOf: "out of",
    save: "Save score",
    saved: "Saved.",
    bandNote: "Approximate band, from the commonly published conversion. Shorter samples are kept as a score only.",
    spTitle: "Speaking: Part 2 long turn",
    spBody: "You get one minute to prepare and two minutes to speak. Speak until the timer stops; the recording saves itself.",
    card: "Cue card",
    youShould: "You should say:",
    prep: "Prepare (1 minute)",
    skipPrep: "Start speaking now",
    speak: "Speaking",
    stop: "Stop",
    record: "Start: 1 minute to prepare",
    again: "Try another card",
    micDenied: "The microphone isn't available. Allow it for this site in your browser settings, then try again.",
    noRecorder: "This browser can't record audio. Try Chrome or Safari.",
    transcribe: "Also make a transcript (pace, range, fillers)",
    transcribeNote: "Uses your browser's speech recognition. Chrome sends the audio to Google to do this; leave it off to keep the recording on this device only.",
    stats: "{words} words · {wpm} words a minute · {unique} different words · {fillers} possible fillers",
    history: "Your results",
    none: "Nothing saved yet.",
    download: "Download",
    remove: "Delete",
    confirmRemove: "Delete this result? This can't be undone.",
    band: "about band {b}",
  },
  "zh-Hant": {
    back: "世界地圖",
    title: "基準測試",
    lore: "用外部標準量你的英文，進步與否不看 app 自己給的分數。今天做一次，重測日再用同樣方式做一次。",
    retest: "重測日：{date}",
    freeze: "功能凍結到 {date}：這段期間只修錯誤、不加新功能，讓重測量到的是你的進步，而不是 app 的改變。",
    firstTime: "今天先做第一次基準測試，存檔後會顯示重測日。",
    lrTitle: "聽力與閱讀",
    lrBody: "直接在這裡作答：自動計時、自動批改，存下分數和約略 band。",
    mockListening: "聽力測驗 · 40 題 · 約 30 分鐘",
    mockReading: "閱讀測驗（學術組）· 40 題 · 60 分鐘",
    mockNote: "題目由 Polyglot Lab 依 IELTS 格式自編，band 為估計值。",
    mockTag: "站內模擬考",
    officialTag: "官方範例題",
    officialTitle: "IELTS 官方範例題（選做，自己對答案）",
    officialBody: "想跟正式題目對照時用：在 ielts.org 作答、在這裡計時，做完把答對題數存進來。",
    official: "打開 IELTS 官方範例題",
    module: "你的考試類別",
    academic: "學術組 Academic",
    general: "培訓組 General Training",
    timer: "計時器",
    listening: "聽力",
    reading: "閱讀",
    start: "開始",
    pause: "暫停",
    reset: "重設",
    timeUp: "時間到。",
    section: "科目",
    correct: "答對",
    outOf: "題，共",
    save: "存檔",
    saved: "已存檔。",
    bandNote: "band 為依常見公開換算表推估的近似值。題數不足 40 題的範例只記錄分數。",
    spTitle: "口說：第二部分個人陳述",
    spBody: "準備 1 分鐘、說 2 分鐘。一直說到計時結束，錄音會自動存檔。",
    card: "題卡",
    youShould: "You should say:",
    prep: "準備時間（1 分鐘）",
    skipPrep: "現在開始說",
    speak: "錄音中",
    stop: "停止",
    record: "開始：先準備 1 分鐘",
    again: "換一張題卡",
    micDenied: "無法使用麥克風。請在瀏覽器設定允許這個網站使用麥克風後再試一次。",
    noRecorder: "這個瀏覽器不能錄音，請改用 Chrome 或 Safari。",
    transcribe: "同時產生逐字稿（語速、用字量、贅詞）",
    transcribeNote: "使用瀏覽器的語音辨識。Chrome 會把聲音送到 Google 處理；不開啟的話，錄音只存在這台裝置上。",
    stats: "{words} 字 · 每分鐘 {wpm} 字 · {unique} 個不同的字 · 可能的贅詞 {fillers} 次",
    history: "你的紀錄",
    none: "還沒有存檔。",
    download: "下載",
    remove: "刪除",
    confirmRemove: "確定刪除這筆紀錄？刪除後無法復原。",
    band: "約 band {b}",
  },
} as const;
type Txt = (typeof TEXT)[keyof typeof TEXT];

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`;

export default function BaselinePage() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const { today } = useAppData();
  const records = useLiveQuery(() => baselineDB().records.orderBy("date").reverse().toArray(), []);
  const [module, setModule] = useState<Module>("academic");
  useEffect(() => {
    try {
      if (localStorage.getItem(MODULE_KEY) === "general") setModule("general");
    } catch {}
  }, []);
  const pickModule = (m: Module) => {
    setModule(m);
    try {
      localStorage.setItem(MODULE_KEY, m);
    } catch {}
  };
  const retestOn = records ? retestDate(records, addDays) : null;

  return (
    <RealmFrame backdrop={false}>
      <Link href="/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl sm:text-3xl">{T.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{T.lore}</p>
        <p className="mt-3 text-sm font-medium text-[var(--gold)]">{retestOn ? fmt(T.retest, { date: retestOn }) : T.firstTime}</p>
        {retestOn && today >= FREEZE_START && today < retestOn && <p className="mt-1 text-xs text-muted">{fmt(T.freeze, { date: retestOn })}</p>}
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ListeningReading T={T} today={today} module={module} onModule={pickModule} />
        <Speaking T={T} today={today} />
      </div>

      <History T={T} records={records ?? []} />
    </RealmFrame>
  );
}

/* ---------------------------------- timer ---------------------------------- */

function Timer({ T }: { T: Txt }) {
  const [preset, setPreset] = useState<30 | 60>(30);
  const [left, setLeft] = useState(30 * 60);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const end = Date.now() + left * 1000;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setRunning(false);
    }, 250);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  const choose = (m: 30 | 60) => {
    setPreset(m);
    setRunning(false);
    setLeft(m * 60);
  };
  return (
    <div className="rounded-2xl bg-black/25 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted">{T.timer}</p>
        <div className="flex gap-1 text-xs" role="radiogroup" aria-label={T.timer}>
          {([30, 60] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={preset === m} onClick={() => choose(m)} className={`min-h-9 rounded-lg px-2.5 ${preset === m ? "bg-[var(--gold)]/15 text-[var(--gold)]" : "text-muted hover:text-text"}`}>
              {m === 30 ? T.listening : T.reading} {m}′
            </button>
          ))}
        </div>
      </div>
      <p className={`mt-1 text-center font-display text-5xl tabular-nums ${left === 0 ? "text-[var(--warning)]" : ""}`} aria-live={left === 0 ? "assertive" : "off"}>
        {left === 0 ? T.timeUp : mmss(left)}
      </p>
      <div className="mt-2 flex justify-center gap-2">
        <button type="button" className={realmSecondary} onClick={() => setRunning(!running)} disabled={left === 0}>
          {running ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          {running ? T.pause : T.start}
        </button>
        <button type="button" className={realmSecondary} onClick={() => choose(preset)}>
          <RotateCcw className="size-4" aria-hidden />
          {T.reset}
        </button>
      </div>
    </div>
  );
}

/* ------------------------- listening and reading ------------------------- */

function ListeningReading({ T, today, module, onModule }: { T: Txt; today: string; module: Module; onModule: (m: Module) => void }) {
  const [kind, setKind] = useState<"listening" | "reading">("listening");
  const [correct, setCorrect] = useState("");
  const [total, setTotal] = useState("40");
  const [saved, setSaved] = useState(false);
  const c = Number(correct);
  const n = Number(total);
  const valid = correct !== "" && Number.isInteger(c) && Number.isInteger(n) && n > 0 && c >= 0 && c <= n;
  const band = valid ? bandFor(kind, c, n, module) : null;
  const save = async () => {
    if (!valid) return;
    await baselineDB().records.add({ id: newId(), date: today, kind, correct: c, total: n, module, source: "official", createdAt: new Date().toISOString() });
    setSaved(true);
    setCorrect("");
  };
  const seg = (on: boolean) => `min-h-11 flex-1 rounded-xl border px-3 text-sm ${on ? "border-[var(--gold)] bg-[var(--gold)]/10 text-[var(--gold)]" : "border-white/10 text-muted hover:text-text"}`;
  return (
    <section className="space-y-4 rounded-3xl border border-white/10 bg-black/30 p-5">
      <div>
        <h2 className="font-display text-xl">{T.lrTitle}</h2>
        <p className="mt-1 text-sm text-text/85">{T.lrBody}</p>
      </div>
      <div className="grid gap-2">
        <Link href="/baseline/listening/" className={`${realmPrimary} w-full`}>
          <Headphones className="size-4" aria-hidden />
          {T.mockListening}
        </Link>
        <Link href="/baseline/reading/" className={`${realmPrimary} w-full`}>
          <BookOpen className="size-4" aria-hidden />
          {T.mockReading}
        </Link>
        <p className="text-[11px] text-muted">{T.mockNote}</p>
      </div>
      <details className="group rounded-2xl border border-white/10 bg-black/20 p-3">
        <summary className="cursor-pointer text-sm font-medium">{T.officialTitle}</summary>
        <div className="mt-3 space-y-4">
      <p className="text-sm text-text/85">{T.officialBody}</p>
      <div>
        <p className="text-xs text-muted">{T.module}</p>
        <div className="mt-1 flex gap-2" role="radiogroup" aria-label={T.module}>
          {(["academic", "general"] as const).map((m) => (
            <button key={m} type="button" role="radio" aria-checked={module === m} onClick={() => onModule(m)} className={seg(module === m)}>
              {m === "academic" ? T.academic : T.general}
            </button>
          ))}
        </div>
      </div>
      <a href={OFFICIAL} target="_blank" rel="noopener noreferrer" className={`${realmSecondary} w-full`}>
        <ExternalLink className="size-4" aria-hidden />
        {T.official}
      </a>
      <Timer T={T} />
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="flex gap-2" role="radiogroup" aria-label={T.section}>
          {(["listening", "reading"] as const).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={seg(kind === k)}>
              {k === "listening" ? T.listening : T.reading}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span>{T.correct}</span>
          <input inputMode="numeric" value={correct} onChange={(e) => (setSaved(false), setCorrect(e.target.value.replace(/\D/g, "")))} aria-label={T.correct} className="h-11 w-14 rounded-xl border border-white/15 bg-black/30 px-2 text-center text-base tabular-nums outline-none focus:border-[var(--gold)]" />
          <span>{T.outOf}</span>
          <input inputMode="numeric" value={total} onChange={(e) => (setSaved(false), setTotal(e.target.value.replace(/\D/g, "")))} aria-label={T.outOf} className="h-11 w-14 rounded-xl border border-white/15 bg-black/30 px-2 text-center text-base tabular-nums outline-none focus:border-[var(--gold)]" />
          {band !== null && <span className="text-[var(--gold)]">{fmt(T.band, { b: band })}</span>}
        </div>
        <button type="submit" className={`${realmSecondary} w-full`} disabled={!valid}>
          {saved ? T.saved : T.save}
        </button>
        <p className="text-[11px] text-muted">{T.bandNote}</p>
      </form>
        </div>
      </details>
    </section>
  );
}

/* --------------------------------- speaking -------------------------------- */

type Phase = "idle" | "prep" | "speak" | "done";
const PREP = 60;
const SPEAK = 120;

type Recognition = { continuous: boolean; interimResults: boolean; lang: string; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onend: (() => void) | null };

function recognitionCtor(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

function Speaking({ T, today }: { T: Txt; today: string }) {
  const [cueIndex, setCueIndex] = useState(0);
  const cue = CUE_CARDS[cueIndex];
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(PREP);
  const [error, setError] = useState<string | null>(null);
  const [transcribe, setTranscribe] = useState(false);
  const [canTranscribe, setCanTranscribe] = useState(false);
  const [result, setResult] = useState<{ url: string; transcript: string; seconds: number } | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const recog = useRef<Recognition | null>(null);
  const finalText = useRef("");
  const startedAt = useRef(0);
  useEffect(() => setCanTranscribe(!!recognitionCtor()), []);
  // Release the microphone if the page closes mid-recording.
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);

  // The countdown for the current phase.
  useEffect(() => {
    if (phase !== "prep" && phase !== "speak") return;
    const end = Date.now() + left * 1000;
    const id = window.setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) {
        window.clearInterval(id);
        if (phase === "prep") beginSpeaking();
        else stopSpeaking();
      }
    }, 200);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const prepare = async () => {
    setError(null);
    setResult(null);
    const mime = recorderMime();
    if (!mime || !navigator.mediaDevices?.getUserMedia) return setError(T.noRecorder);
    try {
      // Ask for the microphone now, so the permission prompt doesn't eat into speaking time.
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      return setError(T.micDenied);
    }
    setLeft(PREP);
    setPhase("prep");
  };

  const beginSpeaking = () => {
    const mime = recorderMime();
    if (!stream.current || !mime) return;
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream.current, { mimeType: mime });
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      stream.current = null;
      const seconds = Math.min(SPEAK, Math.round((Date.now() - startedAt.current) / 1000));
      const blob = new Blob(chunks, { type: mime });
      const transcript = finalText.current.trim();
      await baselineDB().records.add({ id: newId(), date: today, kind: "speaking", cueId: cue.id, audio: blob, mime, seconds, transcript: transcript || undefined, createdAt: new Date().toISOString() });
      setResult({ url: URL.createObjectURL(blob), transcript, seconds });
      setPhase("done");
    };
    recorder.current = rec;
    finalText.current = "";
    const Ctor = transcribe ? recognitionCtor() : undefined;
    if (Ctor) {
      const r = new Ctor();
      r.continuous = true;
      r.interimResults = false;
      r.lang = "en-AU";
      r.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) finalText.current += ` ${e.results[i][0].transcript}`;
      };
      // Recognition stops by itself after a pause; keep it going while the recording runs.
      r.onend = () => {
        if (recorder.current?.state === "recording") {
          try {
            r.start();
          } catch {}
        }
      };
      recog.current = r;
      try {
        r.start();
      } catch {}
    }
    startedAt.current = Date.now();
    rec.start(1000);
    setLeft(SPEAK);
    setPhase("speak");
  };

  const stopSpeaking = () => {
    const r = recog.current;
    recog.current = null;
    if (r) {
      r.onend = null;
      try {
        r.stop();
      } catch {}
    }
    // Give the recogniser a moment to deliver its last words before the recording is saved.
    window.setTimeout(() => recorder.current?.state === "recording" && recorder.current.stop(), r ? 700 : 0);
  };

  const stats = result?.transcript ? speechStats(result.transcript, result.seconds) : null;

  return (
    <section className="space-y-4 rounded-3xl border border-white/10 bg-black/30 p-5">
      <div>
        <h2 className="font-display text-xl">{T.spTitle}</h2>
        <p className="mt-1 text-sm text-text/85">{T.spBody}</p>
      </div>
      <div className="rounded-2xl border border-[var(--gold)]/30 bg-[var(--gold)]/5 p-4" lang="en">
        <p className="text-xs text-[var(--gold)]" lang={undefined}>
          {T.card}
        </p>
        <p className="mt-1 font-medium">{cue.topic}</p>
        <p className="mt-2 text-sm text-text/80">{T.youShould}</p>
        <ul className="list-disc pl-5 text-sm">
          {cue.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className="text-sm">{cue.explain}</p>
      </div>

      {phase === "idle" || phase === "done" ? (
        <div className="space-y-3">
          {canTranscribe && (
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" checked={transcribe} onChange={(e) => setTranscribe(e.target.checked)} className="mt-1 size-4 accent-[var(--gold)]" />
              <span>
                {T.transcribe}
                <span className="block text-xs text-muted">{T.transcribeNote}</span>
              </span>
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={realmPrimary} onClick={() => void prepare()}>
              <Mic className="size-4" aria-hidden />
              {T.record}
            </button>
            <button type="button" className={realmSecondary} onClick={() => (setResult(null), setCueIndex((i) => (i + 1) % CUE_CARDS.length))}>
              {T.again}
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-black/25 p-4 text-center">
          <p className={`text-sm ${phase === "speak" ? "text-red-300" : "text-muted"}`}>
            {phase === "speak" && <span className="mr-1.5 inline-block size-2.5 animate-pulse rounded-full bg-red-400 align-middle motion-reduce:animate-none" aria-hidden />}
            {phase === "prep" ? T.prep : T.speak}
          </p>
          <p className="mt-1 font-display text-5xl tabular-nums" aria-live="off">
            {mmss(left)}
          </p>
          <div className="mt-3">
            {phase === "prep" ? (
              <button type="button" className={realmSecondary} onClick={beginSpeaking}>
                <Mic className="size-4" aria-hidden />
                {T.skipPrep}
              </button>
            ) : (
              <button type="button" className={realmSecondary} onClick={stopSpeaking}>
                <Square className="size-4" aria-hidden />
                {T.stop}
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-[var(--warning)]">
          {error}
        </p>
      )}
      {result && (
        <div role="status" className="space-y-2 rounded-2xl bg-black/25 p-3">
          <p className="text-sm text-emerald-300">{T.saved}</p>
          <audio controls src={result.url} className="w-full" />
          {stats && <p className="text-xs text-muted">{fmt(T.stats, { words: stats.words, wpm: stats.wpm, unique: stats.unique, fillers: stats.fillers })}</p>}
          {result.transcript && (
            <p className="text-sm text-text/80" lang="en">
              {result.transcript}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

/* ---------------------------------- history -------------------------------- */

function History({ T, records }: { T: Txt; records: BaselineRecord[] }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    const next: Record<string, string> = {};
    for (const r of records) if (r.audio) next[r.id] = URL.createObjectURL(r.audio);
    setUrls(next);
    return () => Object.values(next).forEach((u) => URL.revokeObjectURL(u));
  }, [records]);
  const label = (r: BaselineRecord) => `${r.kind === "listening" ? T.listening : r.kind === "reading" ? T.reading : T.spTitle}${r.source === "polyglot" ? ` · ${T.mockTag}` : r.source === "official" ? ` · ${T.officialTag}` : ""}`;
  return (
    <section className="mt-5 rounded-3xl border border-white/10 bg-black/30 p-5">
      <h2 className="font-display text-xl">{T.history}</h2>
      {records.length === 0 ? (
        <p className="mt-2 text-sm text-muted">{T.none}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {records.map((r) => {
            const band = r.kind !== "speaking" && r.correct !== undefined && r.total ? bandFor(r.kind, r.correct, r.total, r.module) : null;
            const stats = r.transcript && r.seconds ? speechStats(r.transcript, r.seconds) : null;
            const cue = CUE_CARDS.find((c) => c.id === r.cueId);
            return (
              <li key={r.id} className="rounded-2xl bg-black/25 p-3 text-sm">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="tabular-nums text-muted">{r.date}</span>
                  <span className="font-medium">{label(r)}</span>
                  {r.kind !== "speaking" && (
                    <span className="tabular-nums">
                      {r.correct} / {r.total}
                      {r.module && r.kind === "reading" && <span className="text-muted"> · {r.module === "academic" ? T.academic : T.general}</span>}
                    </span>
                  )}
                  {band !== null && <span className="text-[var(--gold)]">{fmt(T.band, { b: band })}</span>}
                  {r.seconds !== undefined && <span className="tabular-nums text-muted">{mmss(r.seconds)}</span>}
                  <button
                    type="button"
                    className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:text-[var(--error)]"
                    onClick={() => window.confirm(T.confirmRemove) && void baselineDB().records.delete(r.id)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    {T.remove}
                  </button>
                </div>
                {cue && (
                  <p className="mt-1 text-xs text-muted" lang="en">
                    {cue.topic}
                  </p>
                )}
                {urls[r.id] && (
                  <div className="mt-2 flex items-center gap-2">
                    <audio controls src={urls[r.id]} className="min-w-0 flex-1" />
                    <a href={urls[r.id]} download={`speaking-${r.date}.${r.mime?.includes("mp4") || r.mime?.includes("aac") ? "m4a" : "webm"}`} className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:text-text">
                      <Download className="size-4" aria-hidden />
                      {T.download}
                    </a>
                  </div>
                )}
                {stats && <p className="mt-1 text-xs text-muted">{fmt(T.stats, { words: stats.words, wpm: stats.wpm, unique: stats.unique, fillers: stats.fillers })}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

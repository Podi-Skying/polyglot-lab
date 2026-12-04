"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { fmt } from "@/i18n";
import { deviceVoice, onVoicesChanged, voicesKnown } from "@/lib/speech/device";
import { useNaturalVoice } from "@/lib/speech/natural";
import { clipCount, speak, stopSpeaking, useSpeechLog, type SpeakFailure } from "@/lib/speech/speak";
import { setSpeechCheck, speechButtons, useSpeechButtonsVersion, useSpeechCheck } from "@/lib/speech/check";
import { useSpeechReasonText } from "./speechText";

/** One button's test: play it and wait until it ends (or ten seconds pass). */
function playAndWait(text: string, lang: "en" | "ja") {
  return new Promise<{ ok: boolean; reason?: SpeakFailure }>((resolve) => {
    let result: { ok: boolean; reason?: SpeakFailure } | null = null;
    let ended = false;
    const finish = () => result && ended && resolve(result);
    const timer = window.setTimeout(() => {
      ended = true;
      finish();
    }, 10000);
    void speak({
      text,
      lang,
      onEnd: () => {
        ended = true;
        window.clearTimeout(timer);
        finish();
      },
    }).then((r) => {
      result = { ok: r.ok, reason: r.reason };
      if (!r.ok) ended = true;
      finish();
    });
  });
}

const short = (s: string) => (s.length > 28 ? `${s.slice(0, 27)}…` : s);

/** The read-aloud check panel, on every page while the switch in Settings is on. */
export function SpeechCheck() {
  const on = useSpeechCheck();
  useEffect(() => {
    document.documentElement.classList.toggle("speech-check-on", on);
  }, [on]);
  if (!on) return null;
  return <Panel />;
}

function Panel() {
  const T = useSpeechReasonText();
  const natural = useNaturalVoice();
  const log = useSpeechLog();
  useSpeechButtonsVersion();
  const [open, setOpen] = useState(true);
  const [, setVoices] = useState(0);
  useEffect(() => {
    const off = onVoicesChanged(() => setVoices((n) => n + 1));
    return () => void off();
  }, []);
  const [run, setRun] = useState<{ i: number; n: number } | null>(null);
  const [report, setReport] = useState<{ ok: number; fail: { text: string; reason?: SpeakFailure }[] } | null>(null);
  const stopRef = useRef(false);

  const buttons = speechButtons();
  const en = deviceVoice("en");
  const ja = deviceVoice("ja");
  const known = voicesKnown();
  const naturalLine = natural.voice === "device" ? T.naturalStates.device : fmt(T.naturalStates[natural.state], { p: natural.progress });

  const testAll = async () => {
    stopRef.current = false;
    const list = speechButtons();
    const fail: { text: string; reason?: SpeakFailure }[] = [];
    let ok = 0;
    list.forEach(([el]) => el.removeAttribute("data-speech-result"));
    for (let i = 0; i < list.length; i++) {
      if (stopRef.current) break;
      const [el, info] = list[i];
      setRun({ i: i + 1, n: list.length });
      el.scrollIntoView({ block: "center", behavior: "smooth" });
      el.setAttribute("data-speech-result", "testing");
      const r = await playAndWait(info.text, info.lang);
      el.setAttribute("data-speech-result", r.ok ? "ok" : "fail");
      if (r.ok) ok++;
      else fail.push({ text: info.text, reason: r.reason });
      await new Promise((res) => setTimeout(res, 250));
    }
    setRun(null);
    setReport({ ok, fail });
  };

  return (
    <aside aria-label={T.title} className="fixed right-3 bottom-3 z-[60] w-[min(92vw,22rem)] rounded-2xl border border-[var(--gold)]/40 bg-[#10151f]/95 text-sm shadow-2xl backdrop-blur">
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex min-h-9 flex-1 items-center gap-1.5 text-left font-semibold" aria-expanded={open}>
          🔊 {T.title}
          <span className="text-xs font-normal text-muted">· {fmt(T.onPage, { n: buttons.length })}</span>
          {open ? <ChevronDown className="ml-auto size-4" aria-hidden /> : <ChevronUp className="ml-auto size-4" aria-hidden />}
        </button>
        <button type="button" onClick={() => setSpeechCheck(false)} aria-label={T.close} className="inline-flex size-9 items-center justify-center rounded-full text-muted hover:bg-white/5 hover:text-text">
          <X className="size-4" aria-hidden />
        </button>
      </div>
      {open && (
        <div className="max-h-[60vh] space-y-3 overflow-y-auto border-t border-white/10 px-3 py-3">
          <section>
            <h3 className="text-xs font-semibold text-muted">{T.engines}</h3>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
              <dt className="text-muted">{T.natural}</dt>
              <dd className={natural.state === "ready" ? "text-[var(--success)]" : natural.state === "failed" ? "text-[var(--error)]" : ""}>{naturalLine}</dd>
              <dt className="text-muted">{T.deviceEn}</dt>
              <dd className={en ? "" : "text-[var(--warning)]"}>{en ? `${en.name} (${en.lang})` : known ? T.none : T.notListed}</dd>
              <dt className="text-muted">{T.deviceJa}</dt>
              <dd className={ja ? "" : "text-[var(--error)]"}>{ja ? `${ja.name} (${ja.lang})` : known ? T.none : T.notListed}</dd>
              <dt className="text-muted">{T.clips}</dt>
              <dd>{fmt(T.clipsN, { n: clipCount() })}</dd>
            </dl>
            <div className="mt-2 flex gap-2">
              <button type="button" className="min-h-9 rounded-full border border-white/15 px-3 text-xs hover:border-white/30" onClick={() => void speak({ text: "This is a read-aloud test.", lang: "en" })}>
                ▶ {T.tryEn}
              </button>
              <button type="button" className="min-h-9 rounded-full border border-white/15 px-3 text-xs hover:border-white/30" onClick={() => void speak({ text: "これは朗読のテストです。", lang: "ja" })}>
                ▶ {T.tryJa}
              </button>
            </div>
          </section>

          <section>
            <p className="text-xs text-muted">{T.hint}</p>
            {run ? (
              <div className="mt-2 flex items-center gap-2">
                <span className="flex-1 tabular-nums">{fmt(T.testing, run)}</span>
                <button
                  type="button"
                  className="min-h-9 rounded-full border border-white/15 px-3 text-xs"
                  onClick={() => {
                    stopRef.current = true;
                    stopSpeaking();
                  }}
                >
                  {T.stop}
                </button>
              </div>
            ) : (
              <button type="button" disabled={!buttons.length} onClick={() => void testAll()} className="mt-2 min-h-9 w-full rounded-full bg-[var(--primary)]/20 px-3 text-sm text-[var(--primary)] hover:bg-[var(--primary)]/30 disabled:opacity-50">
                {T.testAll}
              </button>
            )}
            {report && !run && (
              <div className="mt-2" role="status">
                <p className={report.fail.length ? "text-[var(--error)]" : "text-[var(--success)]"}>{fmt(T.summary, { ok: report.ok, fail: report.fail.length })}</p>
                {report.fail.length > 0 && (
                  <ul className="mt-1 space-y-1 text-xs">
                    {report.fail.map((f, i) => (
                      <li key={i}>
                        <span className="text-text/90">{short(f.text)}</span>
                        <span className="block text-muted">{f.reason ? T.reasons[f.reason] : ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </section>

          <section>
            <h3 className="text-xs font-semibold text-muted">{T.log}</h3>
            {log.length === 0 ? (
              <p className="mt-1 text-xs text-muted">{T.logEmpty}</p>
            ) : (
              <ol className="mt-1 space-y-1 text-xs">
                {log.slice(0, 12).map((e) => (
                  <li key={e.id} className="flex gap-2">
                    <span aria-hidden className={e.ok ? "text-[var(--success)]" : "text-[var(--error)]"}>
                      {e.ok ? "●" : "✕"}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="text-text/90">{short(e.text)}</span>
                      <span className="block text-muted">
                        {e.lang.toUpperCase()} · {e.engine ? T.engineNames[e.engine] : e.reason ? T.reasons[e.reason] : "—"}
                        {e.tried.length > 1 && ` (${e.tried.map((x) => T.engineNames[x]).join(" → ")})`} · {e.ms} ms{e.auto ? ` · ${T.auto}` : ""}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      )}
    </aside>
  );
}

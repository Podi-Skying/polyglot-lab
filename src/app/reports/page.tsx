"use client";

import Link from "next/link";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Check, Copy, Trash2 } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { RealmFrame, realmPrimary, realmSecondary } from "@/components/game/ui";
import { REASONS, reportsDB, reportsText } from "@/lib/reports";

/** The "something's off" reports (lib/reports.ts): read them, copy them all to send, mark them done. */

const TEXT = {
  en: {
    back: "Settings",
    title: "Your reports",
    body: "Lines you flagged with \"Something's off?\". They stay in this browser. Copy them and paste them into a message to get them fixed.",
    none: "No reports. Flag a line with \"Something's off?\" under a question.",
    copy: "Copy {n} open reports",
    copied: "Copied.",
    done: "Mark fixed",
    undo: "Reopen",
    remove: "Delete",
    confirmRemove: "Delete this report? This can't be undone.",
  },
  "zh-Hant": {
    back: "設定",
    title: "你的回報",
    body: "你用「Something's off?」標記的句子。只存在這個瀏覽器。全部複製後貼到訊息裡給我，我來修正。",
    none: "還沒有回報。題目下方的「Something's off?」可以標記怪怪的句子。",
    copy: "複製 {n} 則未處理的回報",
    copied: "已複製。",
    done: "標記已修正",
    undo: "改回未處理",
    remove: "刪除",
    confirmRemove: "確定刪除這則回報？刪除後無法復原。",
  },
} as const;

export default function ReportsPage() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const reports = useLiveQuery(() => reportsDB().reports.orderBy("createdAt").reverse().toArray(), []);
  const [copied, setCopied] = useState(false);
  const open = (reports ?? []).filter((r) => !r.resolved);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportsText([...open].reverse()));
      setCopied(true);
    } catch {}
  };

  return (
    <RealmFrame backdrop={false}>
      <Link href="/settings/" className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm text-muted hover:text-text">
        ← {T.back}
      </Link>
      <section className="mt-2 rounded-3xl border border-[var(--primary)]/30 bg-black/30 p-5 sm:p-7">
        <h1 className="font-display text-2xl">{T.title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-text/85">{T.body}</p>
        {open.length > 0 && (
          <button type="button" className={`${realmPrimary} mt-4`} onClick={() => void copy()}>
            {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            {copied ? T.copied : fmt(T.copy, { n: open.length })}
          </button>
        )}
      </section>
      {reports && reports.length === 0 && <p className="mt-5 text-sm text-muted">{T.none}</p>}
      <ul className="mt-5 space-y-3">
        {(reports ?? []).map((r) => (
          <li key={r.id} className={`rounded-2xl border border-white/10 bg-black/30 p-4 ${r.resolved ? "opacity-50" : ""}`}>
            <p className="text-xs text-muted">
              <span lang="en">{REASONS[r.reason]}</span> · {r.page} · {r.createdAt.slice(0, 10)}
            </p>
            <p className="mt-1" lang="en">
              {r.text}
            </p>
            {r.context && (
              <p className="mt-1 text-sm text-text/70" lang="en">
                {r.context}
              </p>
            )}
            {r.note && <p className="mt-1 text-sm text-[var(--gold)]">{r.note}</p>}
            <div className="mt-2 flex gap-2">
              <button type="button" className={realmSecondary} onClick={() => void reportsDB().reports.update(r.id, { resolved: !r.resolved })}>
                {r.resolved ? T.undo : T.done}
              </button>
              <button type="button" className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 text-sm text-muted hover:text-[var(--error)]" onClick={() => window.confirm(T.confirmRemove) && void reportsDB().reports.delete(r.id)}>
                <Trash2 className="size-4" aria-hidden />
                {T.remove}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </RealmFrame>
  );
}

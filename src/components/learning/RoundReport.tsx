"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ArrowDown, ArrowUp, Check, Moon, RotateCcw, X } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { LangSay } from "@/components/game/SayButton";
import { StageLabel, realmPrimary } from "@/components/game/ui";
import { useToday } from "@/components/dashboard/useToday";
import type { ReactNode } from "react";
import type { MasteryLevel } from "@/types";

/**
 * The shared end of a practice round (docs/PRACTICE_FLOW.md §4 and §6): the fix-up intro, the report
 * per card or point, and the next step. Grammar, word training and review all use it, so a round ends
 * the same way everywhere: what went wrong, where each one stands, when it can level up, where to go.
 */

const TEXT = {
  "zh-Hant": {
    title: "這一輪的成果",
    missed: "要再看一次",
    up: "升級",
    down: "答錯降一級，明天會再出現",
    wait: "{when}答對可升 Lv.{next}",
    max: "已到最高級",
    fixed: "訂正：已修好",
    again: "訂正：還沒修好，明天再練",
    rule: "等級只在「到期」那天答對才會升，間隔是 1、2、4、8… 天。今天多練不會升級，但能加深記憶。",
    fixTitle: "訂正回合",
    fixBody: "剛才有 {n} 題沒答好。換個問法再試一次：答對算修好；答錯也不會再扣級。",
    fixStart: "開始訂正",
    next: "下一步：{title}",
    doneTitle: "今天完成了",
    timeUpTitle: "今天的 {n} 分鐘完成了",
    timeUpBody: "到這裡就好，剩下的明天再說。休息也是學習的一部分。",
    doneBody: "到期的都複習完了。明天有 {n} 個到期。",
    doneNone: "到期的都複習完了。",
    world: "回到世界地圖",
    today: "今天",
    tomorrow: "明天",
    inDays: "{n} 天後",
  },
  en: {
    title: "This round",
    missed: "Look again",
    up: "Level up",
    down: "Dropped a level after a miss; it comes back tomorrow",
    wait: "Right again {when} to reach Lv.{next}",
    max: "Top level",
    fixed: "Fix-up: fixed",
    again: "Fix-up: not yet, practise it tomorrow",
    rule: "A card levels up only when it's due and you get it right. The gaps are 1, 2, 4, 8… days. Extra practice today won't level it up, but it makes it stick.",
    fixTitle: "Fix-up round",
    fixBody: "{n} answers didn't land. Try them once more, asked another way: right counts as fixed, and a miss costs no extra level.",
    fixStart: "Start the fix-up",
    next: "Next: {title}",
    doneTitle: "Done for today",
    timeUpTitle: "Today's {n} minutes are done",
    timeUpBody: "Stop here; the rest can wait for tomorrow. Rest is part of learning too.",
    doneBody: "Everything due is reviewed. {n} come due tomorrow.",
    doneNone: "Everything due is reviewed.",
    world: "Back to the world map",
    today: "today",
    tomorrow: "tomorrow",
    inDays: "in {n} days",
  },
} as const;

function useText() {
  const { locale } = useI18n();
  return TEXT[locale === "en" ? "en" : "zh-Hant"];
}

/** "today", "tomorrow" or "in 3 days" for a due date. */
export function useWhen(today: string) {
  const T = useText();
  return (date: string) => {
    const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
    if (days <= 0) return T.today;
    if (days === 1) return T.tomorrow;
    return fmt(T.inDays, { n: days });
  };
}

export interface ReportRow {
  id: string;
  title: string;
  subtitle?: string;
  /** Clean answers / answers in the round's main part (the fix-up pass is reported apart). */
  clean: number;
  total: number;
  before: number;
  after: number;
  nextDue: string;
  /** What to look at again: the right sentence or word, and why. */
  missed: { key: string; text: string; note?: string }[];
  /** The fix-up pass, if this one had one. */
  fix?: "fixed" | "again";
  /** Language of `missed` (for reading aloud). */
  lang?: "en" | "ja";
}

export function RoundReport({ rows, today }: { rows: ReportRow[]; today: string }) {
  const T = useText();
  const when = useWhen(today);
  if (rows.length === 0) return null;
  return (
    <section className="mt-5 text-left">
      <h2 className="text-sm font-semibold">{T.title}</h2>
      <ul className="mt-2 space-y-2">
        {rows.map((r) => {
          const up = r.after > r.before;
          const down = r.after < r.before;
          const perfect = r.total > 0 && r.clean === r.total;
          return (
            <li key={r.id} className={`rounded-xl border px-4 py-3 text-sm ${r.missed.length ? "border-[var(--error)]/30 bg-[var(--error)]/5" : "border-white/10 bg-black/30"}`}>
              <div className="flex items-start justify-between gap-3">
                <span className="min-w-0">
                  <span className="block font-medium" lang={r.lang}>
                    {r.title}
                  </span>
                  {r.subtitle && <span className="block text-xs text-muted">{r.subtitle}</span>}
                </span>
                {r.total > 0 && (
                  <span className={`flex shrink-0 items-center gap-1 tabular-nums ${perfect ? "text-[var(--success)]" : "text-[var(--error)]"}`}>
                    {perfect ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                    {r.clean} / {r.total}
                  </span>
                )}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                <StageLabel level={r.after as MasteryLevel} />
                {up ? (
                  <span className="inline-flex items-center gap-0.5 text-[var(--success)]">
                    <ArrowUp className="size-3.5" aria-hidden />
                    {T.up}
                  </span>
                ) : down ? (
                  <span className="inline-flex items-center gap-0.5 text-[var(--error)]">
                    <ArrowDown className="size-3.5" aria-hidden />
                    {T.down}
                  </span>
                ) : r.after >= 7 ? (
                  <span className="text-muted">{T.max}</span>
                ) : (
                  <span className="text-muted">{fmt(T.wait, { when: when(r.nextDue), next: r.after + 1 })}</span>
                )}
              </p>
              {r.fix && (
                <p className={`mt-1 flex items-center gap-1 text-xs ${r.fix === "fixed" ? "text-[var(--success)]" : "text-[var(--warning)]"}`}>
                  {r.fix === "fixed" ? <Check className="size-3.5" aria-hidden /> : <RotateCcw className="size-3.5" aria-hidden />}
                  {r.fix === "fixed" ? T.fixed : T.again}
                </p>
              )}
              {r.missed.length > 0 && (
                <div className="mt-2 border-t border-white/10 pt-2">
                  <p className="text-xs font-semibold text-[var(--error)]">{T.missed}</p>
                  <ul className="mt-1 space-y-1.5" lang={r.lang}>
                    {r.missed.map((m) => (
                      <li key={m.key}>
                        <span className="flex items-center gap-1">
                          <span className="flex-1">{m.text}</span>
                          <LangSay text={m.text} lang={r.lang ?? "en"} />
                        </span>
                        {m.note && <span className="block text-xs text-muted">{m.note}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted">{T.rule}</p>
    </section>
  );
}

/** The pause between a round's main questions and its fix-up pass. */
export function FixIntro({ n, onStart }: { n: number; onStart: () => void }) {
  const T = useText();
  return (
    <div className="text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-[var(--warning)]/50 text-[var(--warning)]">
        <RotateCcw className="size-6" aria-hidden />
      </span>
      <h2 className="mt-3 text-xl font-semibold">{T.fixTitle}</h2>
      <p className="mt-2 text-sm text-text/85">{fmt(T.fixBody, { n })}</p>
      <button type="button" autoFocus onClick={onStart} className={`${realmPrimary} mt-5 w-full`}>
        {T.fixStart}
      </button>
    </div>
  );
}

/** The same href with or without a trailing slash and query order. */
const samePlace = (href: string, here: string) => {
  const norm = (h: string) => {
    const [p, q = ""] = h.split("?");
    return `${p.replace(/\/+$/, "")}?${[...new URLSearchParams(q)].map(([k, v]) => `${k}=${v}`).sort().join("&")}`;
  };
  return norm(href) === norm(here);
};

/**
 * Today's next step when a mode has none of its own: the bounty poster's quest, or "done for today"
 * with what comes due tomorrow (docs/PRACTICE_FLOW.md §7). `onSame` runs instead of navigating when
 * the quest is this very page (another round of the same practice).
 */
export function TodayNext({ onSame, secondary }: { onSame?: () => void; secondary?: ReactNode }) {
  const T = useText();
  const m = useToday();
  const pathname = usePathname();
  const search = useSearchParams();
  if (!m) return null;
  const quest = m.rest ? null : m.quest;
  if (!quest)
    return (
      <div className="mt-6">
        <p className="realm-glow flex items-start gap-2 rounded-xl bg-black/30 px-4 py-3 text-left text-sm">
          <Moon className="mt-0.5 size-4 shrink-0 text-[var(--gold)]" aria-hidden />
          <span>
            <b className="block">{m.timeUp ? fmt(T.timeUpTitle, { n: m.targetMinutes }) : T.doneTitle}</b>
            {m.timeUp ? T.timeUpBody : m.tomorrowDue > 0 ? fmt(T.doneBody, { n: m.tomorrowDue }) : T.doneNone}
          </span>
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
          <Link href="/" className={realmPrimary}>
            {T.world}
          </Link>
          {secondary}
        </div>
      </div>
    );
  const here = `${pathname}?${search.toString()}`;
  const label = fmt(T.next, { title: quest.title });
  return (
    <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-center">
      {onSame && samePlace(quest.href, here) ? (
        <button type="button" className={realmPrimary} onClick={onSame}>
          {label}
        </button>
      ) : (
        <Link href={quest.href} className={realmPrimary}>
          {label}
        </Link>
      )}
      {secondary}
    </div>
  );
}

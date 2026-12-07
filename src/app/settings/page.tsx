"use client";

import { NATURAL_VOICES, setNaturalVoice, useNaturalVoice, type NaturalVoiceId } from "@/lib/speech/natural";
import { speak } from "@/lib/speech/speak";
import { setSpeechCheck, useSpeechCheck } from "@/lib/speech/check";
import { useSpeechReasonText } from "@/components/speech/speechText";
import { EffectsSetting } from "@/components/fx/EffectsSetting";
import { useRef, useState } from "react";
import { Download, ShieldCheck, Trash2, Upload } from "lucide-react";
import { useAppData } from "@/components/layout/AppProvider";
import { Button, Card, Disclosure, Field, Notice, PageHeader, Select, inputClass } from "@/components/ui";
import { fmt, useI18n } from "@/i18n";
import { ensureSeeded, SCHEMA_VERSION } from "@/lib/db";
import { ensureDailyPlan, regenerateDailyPlan, requestReplan, updateSettings } from "@/lib/db/actions";
import { clearAllData, downloadJson, exportBackup, restoreBackup } from "@/lib/storage/backup";
import Link from "next/link";
import { AccountCard } from "@/components/settings/AccountCard";
import { ProficiencyCard } from "@/components/settings/ProficiencyCard";

const MORE = {
  "zh-Hant": {
    prefs: "語言與聲音",
    goal: "每日目標",
    advanced: "進階",
    languagesHint: "目標程度、學習目標、開始日期、各種學習方式的時間分配",
    reports: "你的回報",
    stopAtTarget: "到達每日時間就停",
    stopAtTargetHint: "今天的學習時間到了，地圖上就不再出現新任務和支線，剩下的明天再做。",
    reportsHint: "用「Something's off?」標記的怪句子，可一次複製給我修正",
    privacy: "不登入也能用；登入後資料只存在你自己的 Google 雲端硬碟。沒有廣告、不收集個人資料。",
  },
  en: {
    prefs: "Language and sound",
    goal: "Daily goal",
    advanced: "Advanced",
    languagesHint: "Target level, goal, start date and how time splits between methods",
    reports: "Your reports",
    stopAtTarget: "Stop at my daily time",
    stopAtTargetHint: "Once today's study time reaches it, the map stops offering quests and side quests until tomorrow.",
    reportsHint: "Lines you flagged with \"Something's off?\", ready to copy and send",
    privacy: "Works without an account; signed in, your data stays in your own Google Drive. No ads, no personal data collected.",
  },
} as const;

export default function SettingsPage() {
  const { t, locale } = useI18n();
  const X = MORE[locale === "en" ? "en" : "zh-Hant"];
  const { settings, today } = useAppData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function toggleRestDay(day: number) {
    const restDays = settings.restDays.includes(day)
      ? settings.restDays.filter((d) => d !== day)
      : [...settings.restDays, day].sort();
    await updateSettings({ restDays });
    await regenerateDailyPlan(today);
  }

  async function onExport() {
    const backup = await exportBackup();
    downloadJson(`polyglot-lab-backup-${today}.json`, backup);
    setNotice({ tone: "success", text: t.settings.exported });
  }

  async function onImportFile(file: File) {
    setNotice(null);
    // The validator (zod) loads only when a backup is restored, not with the settings page.
    const { parseBackup } = await import("@/lib/validation/backup");
    const result = parseBackup(await file.text(), SCHEMA_VERSION);
    if (!result.ok) {
      const msg = result.error === "invalidJson" ? t.settings.invalidJson : result.error === "newerVersion" ? t.settings.newerVersion : result.error;
      setNotice({ tone: "error", text: fmt(t.settings.importError, { error: msg }) });
      return;
    }
    if (!window.confirm(t.settings.importConfirm)) return;
    try {
      await restoreBackup(result.backup);
      await ensureSeeded();
      await ensureDailyPlan(today);
      setNotice({ tone: "success", text: t.settings.importOk });
    } catch (e) {
      setNotice({ tone: "error", text: fmt(t.settings.importError, { error: String(e) }) });
    }
  }

  async function onReset() {
    if (!window.confirm(t.settings.resetConfirm)) return;
    await clearAllData();
    await ensureSeeded();
    await ensureDailyPlan(today);
    setNotice({ tone: "success", text: t.settings.resetDone });
  }

  return (
    <>
      <PageHeader title={t.settings.title} />
      {/* One column of grouped sections, the everyday ones first; the rarely changed ones are folded away. */}
      <div className="mx-auto max-w-2xl space-y-5">
        <AccountCard />
        <ProficiencyCard settings={settings} />

        <Card aria-labelledby="prefs">
          <h2 id="prefs" className="mb-4 text-lg font-semibold">
            {X.prefs}
          </h2>
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="ui-lang" className="text-sm font-medium">
                {t.settings.interfaceLanguage}
              </label>
              <Select
                id="ui-lang"
                className="w-40"
                value={settings.interfaceLanguage}
                onChange={(v) => updateSettings({ interfaceLanguage: v })}
                options={[
                  { value: "zh-Hant" as const, label: "繁體中文" },
                  { value: "en" as const, label: "English" },
                ]}
              />
            </div>
            <EnglishVoice />
            <EffectsSetting />
          </div>
        </Card>

        <Card aria-labelledby="sched">
          <h2 id="sched" className="mb-4 text-lg font-semibold">
            {X.goal}
          </h2>
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="target" className="text-sm font-medium">
                {t.settings.dailyTarget}
              </label>
              <input
                id="target"
                type="number"
                inputMode="numeric"
                min={0}
                max={600}
                step={5}
                className={`${inputClass} w-24 text-right tabular-nums`}
                value={settings.dailyTargetMinutes}
                onChange={async (e) => {
                  const v = e.target.valueAsNumber;
                  if (!Number.isFinite(v)) return;
                  await updateSettings({ dailyTargetMinutes: Math.min(600, Math.max(0, Math.round(v))) });
                  requestReplan(today);
                }}
              />
            </div>
            <div>
              <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                <span className="text-sm font-medium">{X.stopAtTarget}</span>
                <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={settings.stopAtTarget !== false} onChange={(e) => void updateSettings({ stopAtTarget: e.target.checked })} />
              </label>
              <p className="text-xs text-muted">{X.stopAtTargetHint}</p>
            </div>
            <fieldset>
              <legend className="text-sm font-medium">{t.settings.restDays}</legend>
              <p className="mb-2 text-xs text-muted">{t.settings.restDaysHint}</p>
              <div className="flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const on = settings.restDays.includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleRestDay(d)}
                      className={`size-11 rounded-full border text-sm font-medium transition-colors ${
                        on ? "border-primary bg-primary text-on-primary" : "border-border bg-surface hover:bg-surface-muted"
                      }`}
                    >
                      {t.weekdays[d]}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </div>
        </Card>

        <Card aria-labelledby="data">
          <h2 id="data" className="mb-1 text-lg font-semibold">
            {t.settings.data}
          </h2>
          <p className="mb-2 text-sm text-muted">{t.settings.dataHint}</p>
          <p className="mb-4 text-xs text-muted">{t.learn.materials.copyright}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={onExport}>
              <Download className="size-4" aria-hidden />
              {t.settings.export}
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="size-4" aria-hidden />
              {t.settings.import}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) onImportFile(f);
              }}
            />
          </div>
          {notice && (
            <div className="mt-4">
              <Notice tone={notice.tone}>{notice.text}</Notice>
            </div>
          )}
          <div className="mt-6 border-t border-border pt-4">
            <Button variant="danger" size="sm" onClick={onReset}>
              <Trash2 className="size-4" aria-hidden />
              {t.settings.reset}
            </Button>
          </div>
        </Card>

        <Disclosure title={X.advanced}>
          <div className="space-y-5">
            <ReviewSettings />
            <label className="flex items-center justify-between gap-3 text-sm font-medium">
              {t.settings.showStreak}
              <input type="checkbox" className="size-5 accent-[var(--primary)]" checked={settings.showStreak} onChange={(e) => updateSettings({ showStreak: e.target.checked })} />
            </label>
            <SpeechCheckSwitch />
            <Link href="/reports/" className="flex min-h-11 items-center justify-between rounded-xl border border-border px-4 text-sm hover:bg-surface-muted">
              <span>
                <span className="block font-medium">{X.reports}</span>
                <span className="block text-xs text-muted">{X.reportsHint}</span>
              </span>
              <span aria-hidden className="text-muted">›</span>
            </Link>
            <Link href="/languages/" className="flex min-h-11 items-center justify-between rounded-xl border border-border px-4 text-sm hover:bg-surface-muted">
              <span>
                <span className="block font-medium">{t.languages.title}</span>
                <span className="block text-xs text-muted">{X.languagesHint}</span>
              </span>
              <span aria-hidden className="text-muted">›</span>
            </Link>
            <section aria-labelledby="exp" className="border-t border-border pt-4">
              <h3 id="exp" className="text-sm font-semibold">{t.learn.quest.howExp}</h3>
              <p className="mt-1 text-sm text-muted">{t.learn.quest.howExpBody}</p>
              <ul className="mt-2 space-y-1 text-sm">
                {t.learn.quest.rules.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-muted" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </Disclosure>

        <p className="flex items-center justify-center gap-2 pb-4 text-xs text-muted">
          <ShieldCheck className="size-4 text-success" aria-hidden />
          {X.privacy}
        </p>
      </div>
    </>
  );
}

function ReviewSettings() {
  const { t } = useI18n();
  const S = t.learn.settingsExtra;
  const { settings } = useAppData();
  const [text, setText] = useState(settings.reviewIntervals.join(", "));
  const [error, setError] = useState(false);

  async function saveIntervals() {
    const values = text.split(/[,，\s]+/).filter(Boolean).map(Number);
    const ok =
      values.length > 0 &&
      values.length <= 20 &&
      values.every((v, i) => Number.isInteger(v) && v >= 0 && v <= 3650 && (i === 0 || v > values[i - 1]));
    setError(!ok);
    if (ok) await updateSettings({ reviewIntervals: values });
  }

  return (
    <fieldset className="space-y-4">
      <legend className="sr-only">{S.review}</legend>
      <Field label={S.intervals} htmlFor="intervals" hint={error ? S.intervalsInvalid : S.intervalsHint}>
        <input
          id="intervals"
          inputMode="numeric"
          className={`${inputClass} tabular-nums`}
          aria-invalid={error}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={saveIntervals}
        />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="new-units" className="text-sm font-medium">
          {S.newUnits}
          <span className="block text-xs font-normal text-muted">{S.newUnitsHint}</span>
        </label>
        <input
          id="new-units"
          type="number"
          inputMode="numeric"
          min={0}
          max={20}
          className={`${inputClass} w-20 text-right tabular-nums`}
          value={settings.newUnitsPerDay}
          onChange={(e) => {
            const v = e.target.valueAsNumber;
            if (Number.isInteger(v) && v >= 0 && v <= 20) updateSettings({ newUnitsPerDay: v });
          }}
        />
      </div>
    </fieldset>
  );
}

function EnglishVoice() {
  const { t } = useI18n();
  const voice = useNaturalVoice();
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="en-voice" className="text-sm font-medium">
          {t.settings.englishVoice}
        </label>
        <Select id="en-voice" className="w-48" value={voice.voice} onChange={(v: NaturalVoiceId) => setNaturalVoice(v)} options={NATURAL_VOICES.map((v) => ({ value: v, label: t.settings.voices[v] }))} />
      </div>
      <p className="mt-1 text-xs text-muted">{t.settings.englishVoiceHint}</p>
      <button type="button" onClick={() => void speak({ text: "Welcome to Polyglot Lab. Let's learn some new words today.", lang: "en" })} className="mt-1 inline-flex min-h-11 items-center text-sm text-[var(--primary)] underline-offset-2 hover:underline">
        ▶ {t.settings.voiceTry}
      </button>
    </div>
  );
}

/** Turns the read-aloud check panel on or off (components/speech/SpeechCheck). */
function SpeechCheckSwitch() {
  const T = useSpeechReasonText();
  const on = useSpeechCheck();
  return (
    <div>
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
        <span className="text-sm font-medium">{T.settingsLabel}</span>
        <input type="checkbox" checked={on} onChange={(e) => setSpeechCheck(e.target.checked)} className="size-5 accent-[var(--primary)]" />
      </label>
      <p className="text-xs text-muted">{T.settingsHint}</p>
    </div>
  );
}

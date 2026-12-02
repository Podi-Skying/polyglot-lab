"use client";

import { useAppData } from "@/components/layout/AppProvider";
import { PageHeader } from "@/components/ui";
import { AllocationCard } from "@/components/languages/AllocationCard";
import { LanguageCard } from "@/components/languages/LanguageCard";
import { AddLanguage } from "@/components/languages/AddLanguage";
import { useI18n } from "@/i18n";
import { languageMinutes } from "@/lib/scheduling/plan";
import { SectionSwitch } from "@/components/layout/SectionSwitch";

export default function LanguagesPage() {
  const { t } = useI18n();
  const { settings, languages, today } = useAppData();
  const minutes = languageMinutes(settings.dailyTargetMinutes, languages);

  return (
    <>
      <SectionSwitch section="gear" current="/languages/" />
      <PageHeader title={t.languages.title} subtitle={t.languages.subtitle} />
      <div className="grid gap-5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="lg:sticky lg:top-10">
            <AllocationCard settings={settings} languages={languages} today={today} />
          </div>
        </div>
        <div className="space-y-5 lg:col-span-3">
          {languages.map((l) => (
            <LanguageCard key={l.id} lang={l} dailyMinutes={minutes[l.id] ?? 0} today={today} />
          ))}
          <AddLanguage languages={languages} today={today} />
        </div>
      </div>
    </>
  );
}

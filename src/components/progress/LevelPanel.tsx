"use client";

import type { ProficiencyRecord } from "@/types";
import { fmt, useI18n } from "@/i18n";
import { PLACEMENT_MIN_WORDS, PLACEMENT_PASS, type PlacementEstimate } from "@/lib/game/proficiency";

export const dateText = (iso: string | undefined, locale: string) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" }) : "";

export function LevelRow({ label, value, basis, muted }: { label: string; value: string; basis?: string; muted?: boolean }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-x-3">
      <dt className="text-text/70">{label}</dt>
      <dd>
        <span className={muted ? "text-muted" : "font-semibold text-text"}>{value}</span>
        {basis && <span className="block text-xs text-muted">{basis}</span>}
      </dd>
    </div>
  );
}

/** A language's level, each by its source: the learner's own estimate, past exams, and the re-test estimate. */
export function LevelPanel({ self, exams, placement }: { self?: ProficiencyRecord; exams: ProficiencyRecord[]; placement?: PlacementEstimate }) {
  const { t, locale } = useI18n();
  const H = t.learn.home;
  return (
    <dl className="space-y-3 text-sm">
      <LevelRow label={H.self} value={self ? `${self.framework} ${self.value}` : H.notSet} basis={self ? `${H.selfNote} · ${fmt(H.updated, { date: dateText(self.assessedOn ?? self.updatedAt, locale) })}` : undefined} />
      {exams.length ? (
        exams.map((x) => (
          <LevelRow
            key={x.id}
            label={H.official}
            value={`${x.framework} ${x.value}`}
            basis={[H.examPast, x.assessedOn ? fmt(H.examOn, { date: dateText(x.assessedOn, locale) }) : x.note].filter(Boolean).join(" · ")}
          />
        ))
      ) : (
        <LevelRow label={H.official} value={H.noExam} muted />
      )}
      {placement && (
        <LevelRow
          label={H.placement}
          value={placement.level ? `≈ CEFR ${placement.level}` : H.noPlacement}
          muted={!placement.level}
          basis={
            placement.level
              ? fmt(H.placementBasis, { n: placement.words, date: dateText(placement.lastDate, locale) })
              : fmt(H.placementNeed, { min: PLACEMENT_MIN_WORDS, pct: Math.round(PLACEMENT_PASS * 100), n: placement.words })
          }
        />
      )}
    </dl>
  );
}

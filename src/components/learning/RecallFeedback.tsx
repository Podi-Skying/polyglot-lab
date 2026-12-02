"use client";

import type { RecallScore } from "@/lib/evidence/recall";
import { Badge } from "@/components/ui";
import { useI18n } from "@/i18n";

/** Automatic comparison of a typed recall with the reference. Shown next to, never instead of, the learner's own grade. */
export function RecallFeedback({ score }: { score: RecallScore }) {
  const { t } = useI18n();
  const E = t.learn.evidence;
  const tone = score.verdict === "correct" ? "success" : score.verdict === "almost" ? "warning" : "error";
  return (
    <div className="mt-3 rounded-xl bg-surface-muted px-3 py-2 text-sm">
      <p className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">{E.autoScore}</span>
        <Badge tone={tone}>{E.verdicts[score.verdict]}</Badge>
        <span className="tabular-nums text-xs text-muted">{Math.round(score.score * 100)}%</span>
      </p>
      {score.missing.length > 0 && (
        <p className="mt-1 break-words text-xs">
          <span className="text-muted">{E.missing}：</span>
          {score.missing.slice(0, 12).join(" · ")}
        </p>
      )}
      {score.extra.length > 0 && (
        <p className="mt-0.5 break-words text-xs">
          <span className="text-muted">{E.extra}：</span>
          {score.extra.slice(0, 12).join(" · ")}
        </p>
      )}
      <p className="mt-1 text-xs text-muted">{E.autoNote}</p>
    </div>
  );
}

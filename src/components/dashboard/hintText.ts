import { fmt } from "@/i18n";
import type { Dictionary } from "@/i18n/zh-Hant";
import type { TaskHint } from "@/lib/review/hints";

/** Plain-language description of what a task will open, e.g. "Dragon English 100: review 2, learn #3–4". */
export function hintText(hint: TaskHint, t: Dictionary): string {
  const H = t.learn.dashboardHints;
  const M = t.learn.materials;
  switch (hint.kind) {
    case "cards":
      return fmt(H.cardsDue, { n: hint.n ?? 0 });
    case "noCards":
      return H.noCards;
    case "course": {
      const plan =
        hint.due && hint.range
          ? fmt(M.todayPlanBody, { due: hint.due, range: hint.range })
          : hint.due
            ? fmt(M.todayPlanDueOnly, { due: hint.due })
            : hint.range
              ? fmt(M.todayPlanNewOnly, { range: hint.range })
              : M.todayPlanNone;
      return fmt(H.course, { title: hint.title ?? "", plan });
    }
    case "noCourse":
      return H.noCourse;
    case "material":
      return fmt(H.material, { title: hint.title ?? "" });
    case "noMaterial":
      return fmt(H.noMaterial, {
        type: hint.materialType ? t.learn.materialTypes[hint.materialType] : "",
      });
  }
}

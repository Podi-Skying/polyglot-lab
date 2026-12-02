import type { DailyTask } from "@/types";
import type { TaskHint } from "@/lib/review/hints";
import type { TaskEvidence } from "./tasks";

/**
 * One-click start (spec §6.1): the first open task that has something concrete
 * to practise. Due reviews come first, then the current course, then the rest
 * of the plan in order.
 */
export interface NextStep {
  href: string;
  task: DailyTask;
  hint: TaskHint;
}

export function nextStep(tasks: DailyTask[], evidence: Map<string, TaskEvidence>, hints: Map<string, TaskHint>): NextStep | null {
  const open = tasks
    .filter((t) => {
      const s = evidence.get(t.id)?.state;
      return s === "planned" || s === "in_progress";
    })
    .sort((a, b) => a.order - b.order);
  const hintOf = (t: DailyTask) => hints.get(`${t.languageId}:${t.method}`);
  const reviews = open.find((t) => {
    const h = hintOf(t);
    return h?.kind === "cards" && (h.n ?? 0) > 0;
  });
  if (reviews) return { href: withStart(hintOf(reviews)!.href, "due"), task: reviews, hint: hintOf(reviews)! };
  for (const kind of ["course", "material"] as const) {
    const task = open.find((t) => hintOf(t)?.kind === kind);
    if (task) return { href: hintOf(task)!.href, task, hint: hintOf(task)! };
  }
  return null;
}

/** Where tapping a task row goes: review tasks start the review right away. */
export function taskHref(hint: TaskHint): string {
  return hint.kind === "cards" && (hint.n ?? 0) > 0 ? withStart(hint.href, "due") : hint.href;
}

/** Five-minute session (spec §6.2): a quick timed review if there are cards, else one course sentence. */
export function quickHref(hasCards: boolean, hints: Map<string, TaskHint>): string {
  if (hasCards) return "/review/?start=quick";
  const course = [...hints.values()].find((h) => h.kind === "course");
  return course?.href ?? "/materials/";
}

function withStart(href: string, start: string): string {
  return `${href}${href.includes("?") ? "&" : "?"}start=${start}`;
}

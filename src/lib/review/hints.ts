import type { Language, LearningMethod, LearningUnit, Material, MaterialType, ReviewCard } from "@/types";
import { coursePlan } from "./plan";
import { isUnitReady } from "@/lib/scheduling/units";

export interface TaskHint {
  kind: "cards" | "noCards" | "course" | "noCourse" | "material" | "noMaterial";
  href: string;
  n?: number;
  title?: string;
  due?: number;
  range?: string;
  materialType?: MaterialType;
}

const METHOD_MATERIAL: Partial<Record<LearningMethod, MaterialType>> = { listening: "listening", reading: "reading" };

/**
 * Connect each abstract daily task ("Chunks 20 min") to concrete content
 * (materials spec §8): due reviews first, then in-progress material, then new units.
 */
export function buildTaskHints(
  languages: Language[],
  materials: Material[],
  units: LearningUnit[],
  cards: ReviewCard[],
  today: string,
  newPerDay: number,
): Map<string, TaskHint> {
  const hints = new Map<string, TaskHint>();
  const unitCards = new Map(cards.filter((c) => c.itemType === "unit").map((c) => [c.itemId, c]));
  const active = (m: Material) => m.status !== "archived" && m.status !== "completed";
  const rank = (m: Material) => (m.status === "in_progress" ? 0 : 1) + (m.isFavourite ? 0 : 2);

  for (const lang of languages) {
    const dueCards = cards.filter((c) => c.languageId === lang.id && c.dueDate <= today);
    const anyCards = cards.some((c) => c.languageId === lang.id);
    hints.set(
      `${lang.id}:vocabulary`,
      anyCards || dueCards.length
        ? { kind: "cards", n: dueCards.length, href: `/review/?lang=${lang.id}` }
        : { kind: "noCards", href: "/library/" },
    );

    // Chunks: the best structured course in this language (units with content).
    const courses = materials
      .filter((m) => m.languageId === lang.id && active(m) && units.some((u) => u.materialId === m.id && isUnitReady(u)))
      .sort((a, b) => rank(a) - rank(b) || b.updatedAt.localeCompare(a.updatedAt));
    const course = courses[0];
    if (course) {
      const plan = coursePlan(
        units.filter((u) => u.materialId === course.id),
        unitCards,
        today,
        newPerDay,
        dueCards.length,
      );
      const next = plan.dueUnits[0] ?? plan.newUnits[0];
      hints.set(`${lang.id}:chunks`, {
        kind: "course",
        title: course.title.split(" — ")[0],
        due: plan.label.due,
        range: plan.label.range,
        href: next ? `/materials/unit/?id=${next.id}` : `/materials/view/?id=${course.id}`,
      });
    } else {
      hints.set(`${lang.id}:chunks`, { kind: "noCourse", href: "/materials/" });
    }

    for (const [method, type] of Object.entries(METHOD_MATERIAL) as [LearningMethod, MaterialType][]) {
      const m = materials
        .filter((x) => x.languageId === lang.id && x.type === type && active(x))
        .sort((a, b) => rank(a) - rank(b) || b.updatedAt.localeCompare(a.updatedAt))[0];
      hints.set(
        `${lang.id}:${method}`,
        m ? { kind: "material", title: m.title, href: `/materials/view/?id=${m.id}` } : { kind: "noMaterial", materialType: type, href: "/materials/" },
      );
    }
  }
  return hints;
}

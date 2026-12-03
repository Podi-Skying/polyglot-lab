"use client";

import { useI18n } from "@/i18n";
import { useFxText } from "./text";
import { StageSigil } from "@/components/game/Art";
import { CardTile } from "@/components/game/ui";
import type { CardMastery } from "@/lib/cards/mastery";
import type { MasteryLevel, Vocabulary } from "@/types";

/**
 * A word card moving up a Leitner Box. Shown only when the saved answers, replayed by masteryFor,
 * already put the card on a higher level than before the answer: this component never changes a level,
 * it only shows one that the records confirm. The card keeps its size; its frame metal and rune are the
 * new level's (more ornate as the level climbs).
 */
/** Effect tier by the new Box: 1 = Box 2–3, 2 = Box 4–5, 3 = Box 6–7. Higher tiers add sparks and light. */
export const evolutionTier = (level: MasteryLevel) => (level >= 6 ? 3 : level >= 4 ? 2 : 1);

export function CardEvolution({ card, mastery, from, className = "" }: { card: Vocabulary; mastery: CardMastery; from: MasteryLevel; className?: string }) {
  const { t } = useI18n();
  const G = t.learn.game;
  const X = useFxText();
  const to = mastery.level;
  return (
    <div className={`mt-4 flex items-center gap-4 rounded-2xl border border-[var(--gold)]/30 bg-black/30 p-3 ${className}`} role="status" data-tier={evolutionTier(to)}>
      <div className="fx-evolve w-40 shrink-0 rounded-2xl" data-tier={evolutionTier(to)} style={{ ["--metal" as string]: evolutionTier(to) === 3 ? "var(--fx-violet)" : "var(--fx-gold)" }}>
        <CardTile card={{ ...card, translation: "" }} mastery={mastery} compact framed />
      </div>
      <div className="min-w-0">
        <StageSigil level={to} className="fx-evolve-rune size-11" />
        <p className="fx-evolve-level mt-1 text-sm font-semibold text-[var(--gold)]">
          <span className="text-muted line-through decoration-1">Lv.{from}</span> → Lv.{to} {G.stages[to]}
        </p>
        <p className="fx-evolve-level text-xs text-muted">{X.evolved}</p>
      </div>
    </div>
  );
}

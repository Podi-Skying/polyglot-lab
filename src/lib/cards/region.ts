import type { BattleRun, Deck, Mistake, Vocabulary } from "@/types";
import type { BossDef, ThemeDef } from "@/data/realms";
import { themeCardId } from "@/data/realms";
import { isDueCard, type CardMastery } from "./mastery";
import { canFight, gateStatus, type GateStatus } from "./battle";

export type RegionNode = "discovery" | "training" | "rest" | "gate";

export interface RegionState {
  cards: Vocabulary[];
  undiscovered: number;
  /** Below trained, or answered wrong last time. */
  weak: Vocabulary[];
  belowSkilled: Vocabulary[];
  due: number;
  mistakes: number;
  gate: GateStatus;
  cleared: boolean;
  recommended: RegionNode;
}

/**
 * Where a region stands and the one node worth doing next (spec §12.3):
 * due reviews and battle mistakes, then the boss if it's ready, then weak
 * cards, then new cards, then polishing cards towards skilled.
 */
export function regionState(
  theme: ThemeDef,
  boss: BossDef,
  data: { vocabulary: Vocabulary[]; mastery: Map<string, CardMastery>; decks: Deck[]; battleRuns: BattleRun[]; openMistakes: Mistake[] },
  dueIds: Set<string>,
  today: string,
): RegionState {
  const cards = data.vocabulary.filter((v) => v.themeIds?.includes(theme.id));
  const ids = new Set(cards.map((c) => c.id));
  // A word counts as found when a card with that word is in the theme, whatever its id: an imported
  // card tagged into the theme is the same word, not a missing one.
  const words = new Set(cards.map((c) => c.word.trim().toLowerCase()));
  const undiscovered = theme.words.filter((w) => !ids.has(themeCardId(theme.id, w.key)) && !words.has(w.word.toLowerCase())).length;
  const m = (id: string) => data.mastery.get(id);
  // Training only helps a card that is new, waiting for a re-test, missed last time, or due to climb.
  // A card that isn't due yet can't move up, so it isn't sent back to training.
  const workable = (c: Vocabulary) => {
    const x = m(c.id);
    return !x || x.attempts === 0 || x.needsPlacement || x.shaky || isDueCard(x, today);
  };
  const weak = cards.filter((c) => workable(c) && ((m(c.id)?.level ?? 1) < boss.masteryLevel || m(c.id)?.needsPlacement || m(c.id)?.shaky || !m(c.id)?.attempts));
  const belowSkilled = cards.filter((c) => workable(c) && (m(c.id)?.level ?? 1) < boss.skilledLevel);
  // A card never answered is "due" in the review queue from the day it's found, but it needs a
  // first training round, not a review: new cards go to training first.
  const fresh = cards.filter((c) => !m(c.id)?.attempts).length;
  const due = cards.filter((c) => dueIds.has(c.id) && m(c.id)?.attempts).length;
  const mistakes = data.openMistakes.filter((m) => m.context === "boss").length;
  const deck = data.decks.find((d) => d.themeId === theme.id);
  const gate = gateStatus(boss, cards, data.mastery, deck?.cardIds.length ?? Math.min(cards.length, boss.recommendedDeckSize));
  const cleared = data.battleRuns.some((r) => r.bossId === boss.id && r.status === "victory");
  const recommended: RegionNode =
    cards.length === 0
      ? "discovery"
      : fresh > 0
        ? "training"
        : due > 0 || mistakes > 0
        ? "rest"
        : canFight(gate) && !cleared
          ? "gate"
          : weak.length > 0
            ? "training"
            : undiscovered > 0
              ? "discovery"
              : belowSkilled.length > 0
                ? "training"
                : "gate";
  return { cards, undiscovered, weak, belowSkilled, due, mistakes, gate, cleared, recommended };
}

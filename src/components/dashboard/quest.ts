/** Today's main quest on the home portal. */
export interface Quest {
  eyebrow: "main" | "recover" | "welcome";
  regionName?: string;
  title: string;
  body: string;
  href: string;
  minutes: number;
  /** EXP if the quest is finished as planned. The real amount comes from the answers. */
  exp: number;
  secondary?: { href: string; label: string };
  /** What kind of step it is: the portal glows blue for review, gold for learning, violet for a boss. */
  kind?: "review" | "learn" | "boss";
  /** The number on the portal's badge (cards or points in the step). */
  count?: number;
}

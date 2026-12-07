/**
 * Every restaurant line that has a pre-recorded clip (public/audio/en), so a tap plays at once: the names
 * on the menu and drinks list, and the full answer to every manager's-check question (data/restaurant/drill)
 * and the two banquets read out in the study view. Regenerate the clips when the menu or the check changes:
 * scripts/en-audio-list.ts + scripts/en_audio.py.
 */
import { BANQUETS, DRINKS, MENU } from "./menu";
import { DRILL_POOL } from "./drill";

export type ClipVoice = "guest" | "waiter";
export interface ClipLine {
  text: string;
  voice: ClipVoice;
}

/** Everything with a clip. */
export function allRestaurantLines(): ClipLine[] {
  const seen = new Map<string, ClipLine>();
  const add = (l: ClipLine) => {
    if (!seen.has(l.text)) seen.set(l.text, l);
  };
  for (const d of MENU) add({ text: d.name.trim(), voice: "waiter" });
  for (const b of BANQUETS) add({ text: b.name.trim(), voice: "waiter" });
  for (const d of DRINKS) add({ text: d.name.trim(), voice: "waiter" });
  for (const q of DRILL_POOL) add({ text: q.say.trim(), voice: "waiter" });
  return [...seen.values()];
}

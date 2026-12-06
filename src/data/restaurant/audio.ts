/**
 * Every restaurant line that has a pre-recorded clip (public/audio/en), so a tap plays at once and the
 * player can hear a new word (coeliac, crustacean) before saying it. Guests speak in one voice, the
 * waiter's answers and the menu in another. Regenerate the clips when the tables or menu change:
 * scripts/en-audio-list.ts + scripts/en_audio.py.
 */
import { BANQUETS, DRINKS, MENU, dishById } from "./menu";
import { TABLES, type Table } from "./tables";

export type ClipVoice = "guest" | "waiter";
export interface ClipLine {
  text: string;
  voice: ClipVoice;
}

/** A guest line in brackets is a stage direction, not speech. */
export const spoken = (text: string) => !!text.trim() && !text.trim().startsWith("(");

/** The lines of one table: what the guests say, the waiter's answers and the dishes on its menu questions. */
export function tableLines(t: Table): ClipLine[] {
  const out: ClipLine[] = [];
  for (const s of t.steps) {
    if (spoken(s.guest)) out.push({ text: s.guest.trim(), voice: "guest" });
    if (s.kind === "choose") for (const o of s.options) out.push({ text: o.text.trim(), voice: "waiter" });
    if (s.kind === "type") out.push({ text: s.answer.trim(), voice: "waiter" });
    if (s.kind === "menu") for (const id of s.candidates) out.push({ text: dishById(id)!.name.trim(), voice: "waiter" });
  }
  return out;
}

/** Everything with a clip: every table, plus the names on the menu and drinks list. */
export function allRestaurantLines(): ClipLine[] {
  const seen = new Map<string, ClipLine>();
  const add = (l: ClipLine) => {
    if (!seen.has(l.text)) seen.set(l.text, l);
  };
  TABLES.flatMap(tableLines).forEach(add);
  for (const d of MENU) add({ text: d.name.trim(), voice: "waiter" });
  for (const b of BANQUETS) add({ text: b.name.trim(), voice: "waiter" });
  for (const d of DRINKS) add({ text: d.name.trim(), voice: "waiter" });
  return [...seen.values()];
}

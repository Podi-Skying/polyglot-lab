/**
 * Progress and preferences kept in localStorage that must travel with the learner's data (Kai's revamp,
 * item C, 2026-12-07): they go into backups, are restored from them, and are carried by sync. Before this,
 * the Core 30, the word mailbox's priority list and the restaurant's rank lived only in one browser.
 *
 * A save to one of these keys calls `localProgressChanged()`, so sync runs soon after, as it does for
 * database writes.
 */

/** The keys, each holding one JSON or plain string value. */
export const SYNCED_LOCAL_KEYS = [
  // Progress
  "polyglot.core30.v1",
  "polyglot.mailbox.v1",
  "polyglot.restaurant.v1",
  "polyglot.schemas.v1",
  "polyglot.patterns.v1",
  "polyglot.reading.v1",
  "pl-verb-guide",
  "pl-explorer-level",
  // Preferences
  "pl-en-voice",
  "pl-fx",
  "pl-ja-reading",
  "pl-lang",
  "pl-battle-skill",
  "polyglot.speak.transcribe",
] as const;

/** This browser's values for the synced keys. */
export function readLocalProgress(): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof localStorage === "undefined") return out;
  for (const k of SYNCED_LOCAL_KEYS) {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) out[k] = v;
    } catch {}
  }
  return out;
}

/** Writes values back (from a backup or a sync); unknown keys are ignored. */
export function writeLocalProgress(values: Record<string, string>) {
  const known = new Set<string>(SYNCED_LOCAL_KEYS);
  for (const [k, v] of Object.entries(values)) {
    if (!known.has(k) || typeof v !== "string") continue;
    try {
      if (localStorage.getItem(k) !== v) localStorage.setItem(k, v);
    } catch {}
  }
}

const listeners = new Set<() => void>();
/** Runs after a synced key is saved here. */
export function onLocalProgressChange(cb: () => void) {
  listeners.add(cb);
  return () => void listeners.delete(cb);
}
export function localProgressChanged() {
  listeners.forEach((l) => l());
}

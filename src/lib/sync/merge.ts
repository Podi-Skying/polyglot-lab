/**
 * Merging two copies of the learning data (this device and the copy in the learner's Google Drive).
 * Rows are matched by id. The newer row wins: `_syncAt` (stamped on every write since sync existed), else
 * the row's own time fields. Deleted rows are remembered as tombstones so a deletion on one device isn't
 * undone by the other. Append-only rows (answers, logs) simply add up.
 */

export type Row = { id: string; _syncAt?: string } & Record<string, unknown>;
export type Tables = Record<string, Row[]>;
/** table → id → when it was deleted (ISO). */
export type Tombstones = Record<string, Record<string, string>>;

const TIME_FIELDS = ["_syncAt", "updatedAt", "lastReviewedAt", "completedAt", "lastActiveAt", "createdAt"] as const;

/** When this row was last written, as best as its fields tell. */
export function stampOf(row: Row): string {
  if (typeof row._syncAt === "string") return row._syncAt;
  let best = "";
  for (const f of TIME_FIELDS) {
    const v = row[f];
    if (typeof v === "string" && v > best) best = v;
  }
  return best;
}

/** A tie on time: the row with more reviews behind it has seen more. */
const reviews = (row: Row) => (typeof row.reviewCount === "number" ? row.reviewCount : 0);

export function mergeTombstones(a: Tombstones, b: Tombstones): Tombstones {
  const out: Tombstones = {};
  for (const src of [a, b])
    for (const [table, ids] of Object.entries(src ?? {})) {
      const t = (out[table] ??= {});
      for (const [id, at] of Object.entries(ids)) if (!t[id] || at > t[id]) t[id] = at;
    }
  return out;
}

/**
 * `preferRemote`: this device has never synced, so its rows are fresh defaults (settings, languages,
 * starter cards) that must not beat the learner's real data just for being written a moment ago.
 */
export function mergeTables(local: Tables, remote: Tables, deleted: Tombstones, preferRemote = false): Tables {
  const out: Tables = {};
  const names = new Set([...Object.keys(local), ...Object.keys(remote)]);
  for (const name of names) {
    const byId = new Map<string, Row>();
    for (const r of local[name] ?? []) byId.set(r.id, r);
    for (const r of remote[name] ?? []) {
      const mine = byId.get(r.id);
      if (!mine) byId.set(r.id, r);
      else {
        const a = stampOf(mine);
        const b = stampOf(r);
        if (preferRemote || b > a || (b === a && reviews(r) > reviews(mine))) byId.set(r.id, r);
      }
    }
    const gone = deleted[name] ?? {};
    out[name] = [...byId.values()].filter((r) => !gone[r.id] || stampOf(r) > gone[r.id]);
  }
  return out;
}

/**
 * Small settings kept outside the database (localStorage): a key changed on this device since the last
 * sync keeps this device's value; otherwise the other copy's value comes in.
 */
export function mergeLocal(local: Record<string, string>, remote: Record<string, string>, lastSynced: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = { ...remote };
  for (const [k, v] of Object.entries(local)) {
    const changedHere = lastSynced[k] !== v;
    if (changedHere || !(k in remote)) out[k] = v;
  }
  return out;
}

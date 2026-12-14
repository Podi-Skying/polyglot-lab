"use client";

import { useSyncExternalStore } from "react";
import { allTables, getDB, onLocalChange, readTombstones, SCHEMA_VERSION, setApplyingSync, writeTombstones } from "@/lib/db";
import { exportBackup } from "@/lib/storage/backup";
import { onLocalProgressChange, readLocalProgress, writeLocalProgress } from "@/lib/storage/localProgress";
import { downloadSnapshot, fetchAccount, getToken, signOutGoogle, syncAvailable, takeRedirectResult, uploadSnapshot, type GoogleAccount } from "./google";
import { mergeLocal, mergeTables, mergeTombstones, type Row, type Tables, type Tombstones } from "./merge";

/**
 * Keeps the learning data the same on every device the learner signs in on. One file in their Google
 * Drive's app folder holds the whole snapshot; each sync downloads it, merges it with this device's data
 * (newer rows win, deletions carry over), saves the result here and uploads it back. It runs on sign-in,
 * a few seconds after local changes, when the app comes back to the front, and from the Sync now button.
 */

const ACCOUNT = "pl-sync-account";
const LAST_LOCAL = "pl-sync-last-local";
const LAST_AT = "pl-sync-last-at";

interface Snapshot {
  app: "polyglot-lab";
  schemaVersion: number;
  savedAt: string;
  data: Tables;
  local: Record<string, string>;
  deleted: Tombstones;
}

export type SyncPhase = "off" | "idle" | "syncing" | "error" | "needs-sign-in";
interface State {
  account: GoogleAccount | null;
  phase: SyncPhase;
  lastAt?: string;
  error?: string;
}

const read = <T,>(k: string): T | undefined => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : undefined;
  } catch {
    return undefined;
  }
};
const write = (k: string, v: unknown) => {
  try {
    if (v === undefined) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    // storage blocked
  }
};

let state: State = { account: null, phase: "off" };
let loaded = false;
const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const account = read<GoogleAccount>(ACCOUNT) ?? null;
  state = { account, phase: account ? "idle" : "off", lastAt: read<string>(LAST_AT) };
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const SERVER: State = { account: null, phase: "off" };

export function useSync(): State {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => SERVER,
  );
}

/** Progress and preferences kept in localStorage that travel with the data (lib/storage/localProgress). */
const localValues = readLocalProgress;

let running: Promise<void> | null = null;
let again = false;

/** Downloads, merges, saves here and uploads. Only one runs at a time; a request meanwhile runs once after. */
export function syncNow(interactive = false): Promise<void> {
  load();
  if (!state.account && !interactive) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    set({ phase: "syncing", error: undefined });
    try {
      const t = await getToken(interactive, state.account?.email);
      if (!state.account) {
        const account = await fetchAccount(t);
        write(ACCOUNT, account);
        set({ account });
      }
      const remote = await downloadSnapshot(t);
      const snap = remote?.body as Partial<Snapshot> | undefined;
      if (snap && (snap.app !== "polyglot-lab" || typeof snap.data !== "object")) throw new Error("bad-file");
      if (snap?.schemaVersion && snap.schemaVersion > SCHEMA_VERSION) throw new Error("newer-version");

      const mine = (await exportBackup()).data as unknown as Tables;
      const deleted = mergeTombstones(readTombstones(), snap?.deleted ?? {});
      const firstHere = !read<string>(LAST_AT);
      const merged = mergeTables(mine, snap?.data ?? {}, deleted, firstHere);
      await applyHere(merged, deleted);
      writeTombstones(deleted);

      const here = localValues();
      const local = mergeLocal(here, snap?.local ?? {}, firstHere ? here : (read<Record<string, string>>(LAST_LOCAL) ?? {}));
      writeLocalProgress(local);

      const out: Snapshot = { app: "polyglot-lab", schemaVersion: SCHEMA_VERSION, savedAt: new Date().toISOString(), data: merged, local, deleted };
      await uploadSnapshot(t, out, remote?.id ?? null);
      write(LAST_LOCAL, local);
      write(LAST_AT, out.savedAt);
      set({ phase: "idle", lastAt: out.savedAt });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      // Google wants the learner to choose an account again (the session ended): ask with a tap.
      const needsTap = /popup|interaction|consent|login|denied|none|access_denied|immediate_failed/i.test(msg);
      set({ phase: needsTap && !interactive ? "needs-sign-in" : "error", error: msg });
      if (interactive) throw e;
    } finally {
      running = null;
      if (again) {
        again = false;
        void syncNow();
      }
    }
  })();
  return running;
}

/** Writes the merged rows here: changed rows are put, rows gone from the merge are deleted. */
async function applyHere(merged: Tables, deleted: Tombstones) {
  const db = getDB();
  const tables = allTables(db);
  setApplyingSync(true);
  try {
    await db.transaction("rw", tables, async () => {
      for (const table of tables) {
        const rows = (merged[table.name] ?? []) as Row[];
        const gone = Object.keys(deleted[table.name] ?? {});
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const tbl = table as any;
        if (rows.length) await tbl.bulkPut(rows);
        const kept = new Set(rows.map((r) => r.id));
        if (gone.length) await tbl.bulkDelete(gone.filter((id) => !kept.has(id)));
      }
    });
  } finally {
    setApplyingSync(false);
  }
}

export async function signIn() {
  await syncNow(true);
}

export async function signOut() {
  await signOutGoogle();
  write(ACCOUNT, undefined);
  write(LAST_LOCAL, undefined);
  write(LAST_AT, undefined);
  set({ account: null, phase: "off", lastAt: undefined, error: undefined });
}

let started = false;
/** Starts automatic syncing (once per page): on load, after changes, and when the app returns to the front. */
export function startAutoSync() {
  if (started || typeof window === "undefined" || !syncAvailable()) return;
  started = true;
  load();
  let timer: number | undefined;
  const soon = () => {
    if (!state.account) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void syncNow(), 8000);
  };
  onLocalChange(soon);
  onLocalProgressChange(soon);
  let lastFront = 0;
  document.addEventListener("visibilitychange", () => {
    if (!state.account) return;
    if (document.visibilityState === "hidden" && timer !== undefined) {
      window.clearTimeout(timer);
      void syncNow();
    } else if (document.visibilityState === "visible" && Date.now() - lastFront > 60_000) {
      lastFront = Date.now();
      void syncNow();
    }
  });
  // Back from Google's sign-in page: sync with the new token (and learn who signed in), or say why not.
  const back = takeRedirectResult();
  if (back === "ok") void syncNow(true).catch(() => {});
  else if (back) set({ phase: "error", error: back });
  else if (state.account) void syncNow();
}

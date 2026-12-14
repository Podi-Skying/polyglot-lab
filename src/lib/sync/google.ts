"use client";

import { BASE_PATH } from "@/lib/basePath";

/**
 * Google sign-in for syncing, with no server of our own: Google gives the browser a short-lived access
 * token for the learner's own Google Drive "app data" folder (a hidden folder only this app can see), and
 * the learning data is kept there as one file. Nothing goes to any other server.
 *
 * Sign-in is a full-page redirect (OAuth 2.0 implicit flow), not a popup (Kai, 2026-12-14): on an iPhone
 * home-screen app the popup opened in another browser, so the site saw "popup_closed" and Google showed
 * "400 malformed". Now the page itself goes to Google and Google sends it back to /settings/ with the token
 * in the address (#access_token=...). The token lasts about an hour; after that, a tap on Sync now signs
 * in again (Google skips the account chooser when it still knows the learner).
 */

/**
 * The OAuth client of this site. A client ID is public by design (it is sent to every browser); only
 * the origins and redirect addresses listed in Google Cloud can use it. NEXT_PUBLIC_GOOGLE_CLIENT_ID
 * overrides it at build time.
 */
const DEFAULT_CLIENT_ID = "108117255303-mocosdsueuj4umq9qknin28gi76bdvkm.apps.googleusercontent.com";
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || DEFAULT_CLIENT_ID;
export const syncAvailable = () => GOOGLE_CLIENT_ID.length > 0;

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const SCOPES = `${DRIVE_SCOPE} openid email profile`;
const FILE = "polyglot-lab-sync.json";

export interface GoogleAccount {
  email: string;
  name: string;
  picture?: string;
}

/** The error a sync shows when the token can't open the app's Drive folder (lib/sync/sync, AccountCard). */
export const DRIVE_SCOPE_MISSING = "drive-scope";
/** No usable token and no tap to sign in with: the sync waits for the learner (lib/sync/sync shows "tap Sync now"). */
export const NEEDS_INTERACTION = "interaction_required";

const TOKEN_KEY = "pl-google-token";
const STATE_KEY = "pl-google-oauth-state";
/** The Drive box was left unticked (or Drive refused the token's scopes): ask again with the consent screen. */
const CONSENT_KEY = "pl-google-ask-consent";

/** Where Google sends the learner back. It must be listed as an authorised redirect URI in Google Cloud. */
export const redirectUri = () => `${window.location.origin}${BASE_PATH}/settings/`;

type Token = { value: string; until: number };
let token: Token | null = null;

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      // storage blocked
    }
  },
};

function savedToken(): Token | null {
  if (token) return token;
  try {
    const t = JSON.parse(store.get(TOKEN_KEY) ?? "null") as Token | null;
    if (t?.value && t.until > Date.now()) token = t;
  } catch {
    // not JSON
  }
  return token;
}
function setToken(t: Token | null) {
  token = t;
  store.set(TOKEN_KEY, t ? JSON.stringify(t) : null);
}

/**
 * Reads Google's answer when it sends the learner back to this page. Returns null when the address holds
 * no answer, "ok" when a token arrived, or the reason it didn't (access_denied, DRIVE_SCOPE_MISSING...).
 */
export function takeRedirectResult(): string | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash;
  if (!/[#&](access_token|error)=/.test(hash)) return null;
  const p = new URLSearchParams(hash.slice(1));
  const expected = store.get(STATE_KEY);
  store.set(STATE_KEY, null);
  // The token must not stay in the address bar or the history.
  window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
  if (!expected || p.get("state") !== expected) return "state-mismatch";
  const error = p.get("error");
  if (error) return error;
  const value = p.get("access_token");
  if (!value) return "denied";
  // Signed in, but without the Drive box ticked: every Drive call would answer 403.
  const scope = p.get("scope");
  if (scope !== null && !scope.split(/[ +]/).includes(DRIVE_SCOPE)) {
    store.set(CONSENT_KEY, "1");
    return DRIVE_SCOPE_MISSING;
  }
  store.set(CONSENT_KEY, null);
  setToken({ value, until: Date.now() + Number(p.get("expires_in") ?? 3600) * 1000 });
  return "ok";
}

/** Google's sign-in page for this site, as a full-page address. */
export function signInUrl(state: string, hint?: string): string {
  const askConsent = store.get(CONSENT_KEY) === "1";
  const q = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: "token",
    scope: SCOPES,
    include_granted_scopes: "true",
    state,
  });
  if (askConsent) q.set("prompt", "consent");
  else if (!hint) q.set("prompt", "select_account");
  if (hint) q.set("login_hint", hint);
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/**
 * An access token. Without one, `interactive` (call it inside a tap) leaves for Google's sign-in page and
 * the promise never settles, since the page is going away; otherwise it fails with NEEDS_INTERACTION.
 */
export async function getToken(interactive: boolean, hint?: string): Promise<string> {
  const t = savedToken();
  if (t && t.until > Date.now() + 60_000) return t.value;
  if (!interactive) throw new Error(NEEDS_INTERACTION);
  const state = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  store.set(STATE_KEY, state);
  window.location.assign(signInUrl(state, hint));
  return new Promise<string>(() => {});
}

export async function signOutGoogle() {
  const t = savedToken()?.value;
  setToken(null);
  store.set(CONSENT_KEY, null);
  if (!t) return;
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(t)}`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  } catch {
    // offline: the token simply expires
  }
}

async function api(path: string, init: RequestInit & { token: string }) {
  const res = await fetch(path, { ...init, headers: { Authorization: `Bearer ${init.token}`, ...(init.headers ?? {}) } });
  if (res.status === 401) setToken(null);
  if (!res.ok) {
    // Google's reason, so the message can say what to do: ACCESS_TOKEN_SCOPE_INSUFFICIENT (the Drive box
    // unticked), SERVICE_DISABLED / accessNotConfigured (Drive API off in Google Cloud), rateLimitExceeded…
    let reason = "";
    try {
      const body = await res.json();
      const details: { reason?: string }[] = body?.error?.details ?? [];
      reason = details.find((d) => d.reason)?.reason ?? body?.error?.errors?.[0]?.reason ?? body?.error?.status ?? "";
    } catch {
      // not JSON
    }
    if (/SCOPE_INSUFFICIENT|insufficientPermissions|insufficientScopes/i.test(reason)) {
      setToken(null);
      store.set(CONSENT_KEY, "1");
      throw new Error(DRIVE_SCOPE_MISSING);
    }
    throw new Error(`drive ${res.status}${reason ? ` ${reason}` : ""}`);
  }
  return res;
}

export async function fetchAccount(t: string): Promise<GoogleAccount> {
  const r = await (await api("https://www.googleapis.com/oauth2/v3/userinfo", { token: t })).json();
  return { email: r.email ?? "", name: r.name ?? r.email ?? "", picture: r.picture };
}

async function findFile(t: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${FILE}'`);
  const r = await (await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id)`, { token: t })).json();
  return r.files?.[0]?.id ?? null;
}

/** The synced copy in the learner's Drive, or null if there isn't one yet. */
export async function downloadSnapshot(t: string): Promise<{ id: string; body: unknown } | null> {
  const id = await findFile(t);
  if (!id) return null;
  const r = await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`, { token: t });
  return { id, body: await r.json() };
}

export async function uploadSnapshot(t: string, body: unknown, id: string | null): Promise<string> {
  const json = JSON.stringify(body);
  if (id) {
    await api(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { token: t, method: "PATCH", headers: { "Content-Type": "application/json" }, body: json });
    return id;
  }
  const boundary = `pl${Math.random().toString(36).slice(2)}`;
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: FILE, parents: ["appDataFolder"] })}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${json}\r\n--${boundary}--`;
  const r = await api("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", { token: t, method: "POST", headers: { "Content-Type": `multipart/related; boundary=${boundary}` }, body: multipart });
  return (await r.json()).id;
}

"use client";

/**
 * Google sign-in for syncing, with no server of our own: Google Identity Services gives the browser a
 * short-lived access token for the learner's own Google Drive "app data" folder (a hidden folder only
 * this app can see), and the learning data is kept there as one file. Nothing goes to any other server.
 */

/**
 * The OAuth client of this site. A client ID is public by design (it is sent to every browser); only
 * the origins listed in Google Cloud can use it. NEXT_PUBLIC_GOOGLE_CLIENT_ID overrides it at build time.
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

interface TokenResponse {
  access_token?: string;
  expires_in?: number;
  /** The scopes actually granted: Google lets the learner untick some of them on its consent screen. */
  scope?: string;
  error?: string;
}
interface TokenClient {
  requestAccessToken: (o?: { prompt?: string; login_hint?: string }) => void;
  callback: (r: TokenResponse) => void;
}
interface GoogleOAuth2 {
  initTokenClient: (o: { client_id: string; scope: string; callback: (r: TokenResponse) => void; error_callback?: (e: { type: string }) => void }) => TokenClient;
  revoke: (token: string, done?: () => void) => void;
}
declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } };
  }
}

let scriptPromise: Promise<GoogleOAuth2> | null = null;
function loadGis(): Promise<GoogleOAuth2> {
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error("gis")));
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("gis"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

let token: { value: string; until: number } | null = null;
/** The Drive box was left unticked (or Drive refused the token's scopes): ask again with the consent screen. */
let askConsent = false;

/** The error a sync shows when the token can't open the app's Drive folder (lib/sync/sync, AccountCard). */
export const DRIVE_SCOPE_MISSING = "drive-scope";

/**
 * An access token. `interactive` shows Google's sign-in or account chooser (call it inside a tap);
 * otherwise it tries silently and fails if Google needs the learner to choose.
 */
export async function getToken(interactive: boolean, hint?: string): Promise<string> {
  if (token && token.until > Date.now() + 60_000) return token.value;
  const oauth = await loadGis();
  return new Promise((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: SCOPES,
      callback: (r) => {
        if (!r.access_token) return reject(new Error(r.error ?? "denied"));
        // Signed in, but without the Drive box ticked: every Drive call would answer 403.
        if (r.scope !== undefined && !r.scope.split(" ").includes(DRIVE_SCOPE)) {
          askConsent = true;
          return reject(new Error(DRIVE_SCOPE_MISSING));
        }
        askConsent = false;
        token = { value: r.access_token, until: Date.now() + (r.expires_in ?? 3600) * 1000 };
        resolve(r.access_token);
      },
      error_callback: (e) => reject(new Error(e.type)),
    });
    client.requestAccessToken({ prompt: interactive ? (askConsent ? "consent" : hint ? "" : "select_account") : "none", login_hint: hint });
  });
}

export async function signOutGoogle() {
  const t = token?.value;
  token = null;
  if (!t) return;
  try {
    (await loadGis()).revoke(t);
  } catch {
    // offline: the token simply expires
  }
}

async function api(path: string, init: RequestInit & { token: string }) {
  const res = await fetch(path, { ...init, headers: { Authorization: `Bearer ${init.token}`, ...(init.headers ?? {}) } });
  if (res.status === 401) token = null;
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
      token = null;
      askConsent = true;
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

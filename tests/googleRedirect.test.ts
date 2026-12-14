import { beforeEach, describe, expect, it, vi } from "vitest";

/** A tiny browser: an address, history.replaceState, localStorage and location.assign. */
function fakeBrowser(hash = "") {
  const mem = new Map<string, string>();
  const loc = { origin: "https://example.test", pathname: "/settings/", search: "", hash, assign: vi.fn() };
  const win = {
    location: loc,
    history: { state: null, replaceState: vi.fn((_s: unknown, _t: string, url: string) => ((loc.hash = ""), url)) },
  };
  vi.stubGlobal("window", win);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
    removeItem: (k: string) => void mem.delete(k),
  });
  return { win, mem };
}

const DRIVE = "https://www.googleapis.com/auth/drive.appdata";

describe("Google sign-in by redirect", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllGlobals();
  });

  it("leaves for Google's page with a state, then takes the token back and clears the address", async () => {
    const { win, mem } = fakeBrowser();
    const g = await import("@/lib/sync/google");
    void g.getToken(true);
    const url = new URL(win.location.assign.mock.calls[0]![0] as string);
    expect(url.origin + url.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url.searchParams.get("response_type")).toBe("token");
    expect(url.searchParams.get("redirect_uri")).toBe("https://example.test/settings/");
    expect(url.searchParams.get("prompt")).toBe("select_account");
    const state = url.searchParams.get("state")!;
    expect(state).toMatch(/^[0-9a-f]{32}$/);

    win.location.hash = `#access_token=abc&expires_in=3599&state=${state}&scope=email%20${encodeURIComponent(DRIVE)}`;
    expect(g.takeRedirectResult()).toBe("ok");
    expect(win.history.replaceState).toHaveBeenCalled();
    expect(win.location.hash).toBe("");
    expect(await g.getToken(false)).toBe("abc");
    // The token outlives a reload (a new page, same storage).
    vi.resetModules();
    const again = await import("@/lib/sync/google");
    expect(await again.getToken(false)).toBe("abc");
    expect(mem.has("pl-google-oauth-state")).toBe(false);
  });

  it("refuses an answer whose state it didn't send", async () => {
    const { win } = fakeBrowser("#access_token=evil&state=nope");
    const g = await import("@/lib/sync/google");
    expect(g.takeRedirectResult()).toBe("state-mismatch");
    expect(win.location.hash).toBe("");
    await expect(g.getToken(false)).rejects.toThrow(g.NEEDS_INTERACTION);
  });

  it("asks for the consent screen next time when the Drive box was left unticked", async () => {
    const { win } = fakeBrowser();
    const g = await import("@/lib/sync/google");
    void g.getToken(true);
    const state = new URL(win.location.assign.mock.calls[0]![0] as string).searchParams.get("state");
    win.location.hash = `#access_token=abc&state=${state}&scope=email`;
    expect(g.takeRedirectResult()).toBe(g.DRIVE_SCOPE_MISSING);
    void g.getToken(true, "kai@example.test");
    const next = new URL(win.location.assign.mock.calls[1]![0] as string);
    expect(next.searchParams.get("prompt")).toBe("consent");
    expect(next.searchParams.get("login_hint")).toBe("kai@example.test");
  });

  it("does nothing on an ordinary visit", async () => {
    fakeBrowser("#top");
    const g = await import("@/lib/sync/google");
    expect(g.takeRedirectResult()).toBeNull();
  });
});

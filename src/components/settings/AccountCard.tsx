"use client";

import { useState } from "react";
import { Cloud, CloudOff, LoaderCircle, RefreshCw } from "lucide-react";
import { fmt, useI18n } from "@/i18n";
import { Card } from "@/components/ui";
import { DRIVE_SCOPE_MISSING, syncAvailable } from "@/lib/sync/google";
import { signIn, signOut, syncNow, useSync } from "@/lib/sync/sync";

const TEXT = {
  "zh-Hant": {
    title: "帳號與同步",
    pitch: "用 Google 帳號登入，手機、平板、電腦的學習進度都會一樣。",
    where: "資料只存在你自己 Google 雲端硬碟裡的「應用程式專用」空間，其他人和其他 App 都看不到；這個網站沒有自己的伺服器。",
    signIn: "使用 Google 帳號登入",
    signedIn: "已登入",
    syncing: "同步中…",
    synced: "上次同步：{time}",
    never: "還沒同步過",
    now: "立即同步",
    out: "登出",
    outConfirm: "登出後，這台裝置上的資料會保留，但不再和其他裝置同步。要登出嗎？",
    again: "Google 需要你再確認一次帳號，按「立即同步」即可。",
    failed: "同步沒有成功（{e}）。資料仍安全地留在這台裝置上，稍後會再試。",
    notSet: "Google 登入尚未啟用：網站還沒設定 Google 用戶端 ID。",
    noDrive: "Google 沒有給這個網站雲端硬碟的權限，所以無法同步。按「立即同步」，在 Google 的畫面上勾選跟「Google 雲端硬碟」有關的那一項（查看、建立及刪除它自己的設定資料），再按繼續。",
    driveOff: "這個網站的 Google Cloud 專案還沒啟用 Google Drive API（剛啟用的話要等幾分鐘才生效）。資料仍安全地留在這台裝置上。",
    cancelled: "在 Google 的畫面上取消了登入。想同步時，再按一次登入就好。",
    stale: "這次登入沒有完成（可能隔太久或開在別的分頁）。請再按一次登入。",
  },
  en: {
    title: "Account and sync",
    pitch: "Sign in with Google and your progress is the same on your phone, tablet and computer.",
    where: "Your data is kept only in the app-only space of your own Google Drive, which other people and apps can't see. This site has no server of its own.",
    signIn: "Sign in with Google",
    signedIn: "Signed in",
    syncing: "Syncing…",
    synced: "Last synced: {time}",
    never: "Not synced yet",
    now: "Sync now",
    out: "Sign out",
    outConfirm: "After signing out, the data on this device stays, but it no longer syncs with your other devices. Sign out?",
    again: "Google needs you to confirm your account again: tap Sync now.",
    failed: "Sync didn't work ({e}). Your data is safe on this device; it will try again later.",
    notSet: "Google sign-in isn't switched on yet: the site has no Google client ID set.",
    noDrive: "Google didn't give this site access to your Drive, so it can't sync. Tap Sync now and, on Google's screen, tick the Google Drive box (“see, create and delete its own configuration data”), then continue.",
    driveOff: "The Google Drive API isn't switched on for this site's Google Cloud project yet (once switched on, it can take a few minutes). Your data is safe on this device.",
    cancelled: "Sign-in was cancelled on Google's page. Tap sign in again whenever you want to sync.",
    stale: "That sign-in didn't finish (it may have taken too long or opened in another tab). Please sign in again.",
  },
} as const;

/** The Google "G", drawn as Google's sign-in guidelines ask. */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="size-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

export function AccountCard() {
  const { locale } = useI18n();
  const T = TEXT[locale === "en" ? "en" : "zh-Hant"];
  const s = useSync();
  const [busy, setBusy] = useState(false);
  const time = s.lastAt ? new Date(s.lastAt).toLocaleString(locale === "en" ? "en-GB" : "zh-TW", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

  // What went wrong, in words the learner can act on.
  const problem = (e = "") =>
    e === DRIVE_SCOPE_MISSING ? T.noDrive : /SERVICE_DISABLED|accessNotConfigured/i.test(e) ? T.driveOff : e === "access_denied" ? T.cancelled : e === "state-mismatch" ? T.stale : fmt(T.failed, { e });

  const run = async (f: () => Promise<void>) => {
    setBusy(true);
    try {
      await f();
    } catch {
      // the state shows what went wrong
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card aria-labelledby="account">
      <h2 id="account" className="mb-1 flex items-center gap-2 text-lg font-semibold">
        <Cloud className="size-5 text-[var(--gold)]" aria-hidden />
        {T.title}
      </h2>
      {!syncAvailable() ? (
        <p className="text-sm text-muted">{T.notSet}</p>
      ) : !s.account ? (
        <>
          <p className="text-sm text-text/85">{T.pitch}</p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void run(signIn)}
            className="mt-4 inline-flex h-11 items-center gap-3 rounded-full border border-[#dadce0] bg-white px-5 text-sm font-medium text-[#1f1f1f] shadow-sm transition-[transform,box-shadow] duration-100 hover:shadow active:scale-[0.98] disabled:opacity-60"
          >
            {busy ? <LoaderCircle className="size-5 animate-spin text-[#1f1f1f]" aria-hidden /> : <GoogleG />}
            {T.signIn}
          </button>
          {s.phase === "error" && <p className="mt-2 text-sm text-[var(--error)]">{problem(s.error)}</p>}
          <p className="mt-3 text-xs text-muted">{T.where}</p>
        </>
      ) : (
        <>
          <div className="mt-2 flex items-center gap-3">
            {s.account.picture ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.account.picture} alt="" referrerPolicy="no-referrer" className="size-11 rounded-full border border-white/15" />
            ) : (
              <span className="flex size-11 items-center justify-center rounded-full bg-[var(--gold)]/20 font-semibold text-[var(--gold)]">{s.account.name.slice(0, 1)}</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{s.account.name}</p>
              <p className="truncate text-sm text-muted">{s.account.email}</p>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm" role="status">
            {s.phase === "syncing" ? (
              <>
                <LoaderCircle className="size-4 animate-spin text-[var(--primary)]" aria-hidden /> {T.syncing}
              </>
            ) : s.phase === "error" || s.phase === "needs-sign-in" ? (
              <>
                <CloudOff className="size-4 text-[var(--warning)]" aria-hidden />
                <span className="text-[var(--warning)]">{s.phase === "needs-sign-in" ? T.again : problem(s.error)}</span>
              </>
            ) : (
              <span className="text-muted">{time ? fmt(T.synced, { time }) : T.never}</span>
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={busy || s.phase === "syncing"} onClick={() => void run(() => syncNow(true))} className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--primary)]/15 px-4 text-sm font-medium text-[var(--primary)] hover:bg-[var(--primary)]/25 disabled:opacity-60">
              <RefreshCw className={`size-4 ${s.phase === "syncing" ? "animate-spin motion-reduce:animate-none" : ""}`} aria-hidden />
              {T.now}
            </button>
            <button type="button" onClick={() => window.confirm(T.outConfirm) && void signOut()} className="inline-flex h-10 items-center rounded-full px-4 text-sm text-muted hover:bg-white/5 hover:text-text">
              {T.out}
            </button>
          </div>
          <p className="mt-3 text-xs text-muted">{T.where}</p>
        </>
      )}
    </Card>
  );
}

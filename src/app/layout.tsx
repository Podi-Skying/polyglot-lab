import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/components/layout/AppProvider";
import { AppShell } from "@/components/layout/AppShell";
import { BASE_PATH } from "@/lib/basePath";

export const metadata: Metadata = {
  title: "Polyglot Lab",
  description: "免費、本機優先的個人多語言學習平台 · Learn More. Speak Naturally. Think Globally.",
  manifest: `${BASE_PATH}/manifest.json`,
  icons: { icon: `${BASE_PATH}/icon.svg`, apple: `${BASE_PATH}/icon.svg` },
  appleWebApp: { capable: true, title: "Polyglot Lab", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0F172A" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // Browser extensions (e.g. writing assistants) add attributes to <html>/<body>
    // before React loads; ignore those attribute differences during hydration.
    <html lang="zh-Hant" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}

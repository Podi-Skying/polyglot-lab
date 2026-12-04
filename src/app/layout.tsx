import type { Metadata, Viewport } from "next";
import { Cinzel, Noto_Serif_TC } from "next/font/google";
import "./globals.css";
import { AppProvider } from "@/components/layout/AppProvider";
import { AppShell } from "@/components/layout/AppShell";
import { preload } from "react-dom";
import { BASE_PATH } from "@/lib/basePath";

// Display faces for headings, from the design board: a carved Latin capital and a Chinese serif.
const cinzel = Cinzel({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-cinzel", display: "swap" });
const serifTC = Noto_Serif_TC({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-serif-tc", display: "swap", preload: false });

export const metadata: Metadata = {
  title: "Polyglot Lab",
  description: "免費、本機優先的個人多語言學習平台 · Learn More. Speak Naturally. Think Globally.",
  manifest: `${BASE_PATH}/manifest.json`,
  icons: { icon: `${BASE_PATH}/icon-192.png`, apple: `${BASE_PATH}/apple-icon.png` },
  appleWebApp: { capable: true, title: "Polyglot Lab", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0E1522",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // Every page sits on a world backdrop (English or Japanese, chosen after hydration): both are small, so fetch
  // them with the HTML. The cave painting is preloaded only by the game pages that show it.
  preload(`${BASE_PATH}/art/world-en.webp`, { as: "image" });
  preload(`${BASE_PATH}/art/world-ja.webp`, { as: "image" });
  return (
    // Browser extensions (e.g. writing assistants) add attributes to <html>/<body>
    // before React loads; ignore those attribute differences during hydration.
    <html lang="zh-Hant" className={`${cinzel.variable} ${serifTC.variable}`} suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}

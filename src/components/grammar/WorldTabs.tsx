"use client";

/**
 * The language gates used to sit at the top of each world map. They now live in the sidebar (and the
 * phone's top bar) as the portal switch (AppShell), so every page follows one chosen language and the
 * world maps don't repeat it. Kept as an empty component so the pages that mount it need no change.
 */
export function WorldTabs(props: { current: "en" | "ja" }) {
  void props;
  return null;
}

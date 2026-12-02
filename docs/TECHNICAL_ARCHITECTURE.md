# Technical Architecture

- **Next.js 15 (App Router) + TypeScript**, built as a fully static export (`output: "export"`). No server, no API routes, no accounts.
- **Tailwind CSS 4**; design tokens from PRD §8.1 in `src/app/globals.css`, with a dark palette via `prefers-color-scheme`.
- **Dexie 4 / IndexedDB** for all data; `dexie-react-hooks` `useLiveQuery` keeps every view in sync with the database, so no separate state library is needed yet.
- **Zod** validates imported backups.
- **Lucide** icons. Charts are plain CSS/SVG for now (Recharts can come with richer analytics).
- **i18n**: interface strings in `src/i18n/` (`zh-Hant`, `en`), kept separate from learning content (`src/data/`).
- **PWA**: `public/manifest.json` makes the app installable; a service worker for offline use is planned for Milestone 6.

## Layout

```
src/
  app/            routes: / (today), /languages, /stats, /settings
  components/     layout, dashboard, languages, progress, ui
  data/seed/      default profiles, method weights, language presets
  hooks/          useToday (rolls over at midnight)
  i18n/           interface dictionaries
  lib/
    db/           Dexie schema + all write actions
    scheduling/   allocation, daily plan, priority rebalancing (pure, unit-tested)
    analytics/    weekly stats, streak (pure, unit-tested)
    storage/      export / restore / erase
    validation/   backup schema
  types/          data model
tests/            Vitest unit tests
```

## Deploying for free

`npm run build` writes a static site to `out/`. On Cloudflare Pages: build command `npm run build`, output directory `out`.

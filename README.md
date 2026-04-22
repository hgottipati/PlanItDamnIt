# PlanItDamnIt

A planning app for people who love the getting-there as much as the getting-there.

- React 19 · Vite · Tailwind v4 · Framer Motion
- Supabase (auth + Postgres + RLS)
- TanStack Query with IndexedDB persistence
- PWA-first, Capacitor-ready for iOS

## Working on this project

- **What shipped recently:** see `[CHANGELOG.md](./CHANGELOG.md)`.
- **What's next / backlog:** see `[ROADMAP.md](./ROADMAP.md)`.
- **Running as an iPhone app:** see `[SETUP_IOS.md](./SETUP_IOS.md)`.
- **How the maps work (Mapbox):** see `[MAPBOX_STYLE.md](./MAPBOX_STYLE.md)`.
- **How to pick up a feature:** grab an item from `ROADMAP.md` → **Now**,
build it, add a one-line entry under `[Unreleased]` in `CHANGELOG.md` when
merged.

## Dev

```bash
npm install
npm run dev            # http://localhost:5173
npm run dev -- --host  # expose on LAN (for iPhone Safari testing)
npm run build          # type-check + prod bundle
npm run deploy         # Cloudflare Pages
```

## iOS (native)

```bash
npm run ios            # build web + sync to iOS + open Xcode
npm run cap:sync       # build web + sync to iOS (no Xcode open)
npm run ios:livereload # dev with hot reload on a plugged-in iPhone
```

First-time setup (Xcode, signing, etc.): see `[SETUP_IOS.md](./SETUP_IOS.md)`.

## Supabase migrations

Files under `supabase/migrations/*.sql` need to be applied **in order** via
the Supabase SQL editor. Numbering is monotonic; duplicate numbers have been
consolidated into the highest-numbered file for that feature area.
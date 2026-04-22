# Changelog

All notable changes to PlanItDamnIt live here. Newest on top.

Format loosely follows [Keep a Changelog](https://keepachangelog.com/). Dates are
the day the change landed on `main`. Pre-release history below was reconstructed
from memory and may be approximate in its dating.

Tags used in entries:
- **Added** — a new feature
- **Changed** — a change to existing behavior
- **Fixed** — a bug fix
- **Infra** — tooling, deploy, build
- **Data** — DB migrations or seed data

---

## [Unreleased]

### Changed
- **Map tab is now full-bleed.** The map layer is `fixed inset-0` and
  extends edge-to-edge, under the notch at the top and under the bottom
  nav bar. No more visible "box" around the map — same native feel as
  Google Maps, Apple Maps, and Airbnb.
- **Bottom nav now floats as glass over the map.** The nav's existing
  `backdrop-blur-2xl` + `bg-white/95` naturally reads as a translucent
  floating bar against the map — we just stopped reserving a rectangle
  below it for the old contained layout.
- **Mapbox wordmark + attribution pushed above the nav bar** via scoped
  CSS in `src/styles/index.css`. Required by Mapbox TOS to stay visible;
  now sits in the "just above the nav" safe zone where users naturally
  look for chrome, not in dead space.
- **Bottom sheet floats above the nav** instead of inside a shorter map
  container. It now has an iOS-style grabber handle, a bigger shadow,
  and proper safe-area math so its content always clears both the notch
  and the nav.
- **Floating controls use proper safe-area insets.** "My Location" (top
  left) and Legend (top right) now anchor to `env(safe-area-inset-top)`
  so they sit below the notch on iPhone instead of risking overlap.
- **Removed the `+/-` zoom control.** Mobile users pinch; the control was
  eating a corner and looked like desktop chrome.

### Changed
- **Map tab switched from Mapbox Standard to `mapbox/streets-v12`.** Standard
  is a heavy 3D vector style that, at low zoom, force-switched the projection
  to a globe regardless of our settings — producing the "purple triangle" and
  "square cuts" artefacts on iPhone. Streets-v12 has ~half the layers, no 3D,
  no auto-globe, and renders noticeably faster on first paint. The passport
  globe on Memory Gallery still uses Standard because that's where the 3D
  earth is the point.
- **Globe toggle removed from the Map tab.** It always required Standard to
  look good, which is the style we just stepped away from for perf reasons.
  Memory Gallery's dedicated passport globe is where the cinematic earth
  lives now.
- **`renderWorldCopies: false` reverted on the Map tab.** Disabling it
  exposed Mapbox's sky background as the infamous purple "cut" whenever the
  view extended past a single earth copy. The perf win wasn't worth the
  broken-map perception.
- **Nav-item prefetch for Map & Memories.** `onPointerDown` on the Map and
  Memories nav links kicks off the lazy Mapbox chunk import before the tap
  releases. 100–300 ms of head-start turns the first tap from "wait for
  1.8 MB" into "chunk is already in-flight by the time we navigate".

### Fixed
- Map tab no longer shows diagonal "purple triangle" render artefacts at low
  zoom on iPhone (caused by Standard style auto-switching to globe).
- Map tab no longer shows large blocks of empty purple background when tiles
  are mid-load (caused by `renderWorldCopies: false`).

## [Earlier unreleased]

### Changed
- **Map performance pass.** `mapbox-gl` is now loaded lazily via `React.lazy`,
  dropping the main bundle from **~2.9 MB to ~1.0 MB** (gzip: ~300 kB).
  Mapbox itself only streams in when the user navigates to `/map` or the
  Memories globe — so Home, Trips, Ideas, and Login feel dramatically
  snappier, closer to the pre-Mapbox Leaflet era.
- **3D buildings off by default on the Map tab.** Kept on for the Memory
  Gallery globe (where the cinematic value justifies the cost). Map tab now
  also runs with `renderWorldCopies: false` and `fadeDuration: 0` for a
  faster, less ghosty pan/zoom feel.
- **Smarter initial camera on the Map tab.** Instead of dropping new users
  onto a view of the whole earth, we now:
  1. Use a cached "my location" from a previous explicit tap, if any.
  2. Else use the browser's IANA timezone to pick a sensible regional view
     (e.g. `America/Los_Angeles` → US West, `Europe/London` → UK).
  3. Fall back to a world view only for unknown timezones.
  Zero permission prompts.

### Added
- **"My location" button on the Map tab.** A small locate pin next to the
  globe/flat toggle. On tap, requests geolocation, flies the camera to your
  position at city zoom, drops a pulsing blue "you are here" dot, and
  caches the position so your next visit lands here instantly — without
  prompting again.
- **`src/lib/timezoneRegion.ts`** — curated lookup from IANA timezones to
  approximate regional camera positions, with IANA-prefix fallbacks.

### Infra
- Routes `/map` and `/memories` moved behind `React.lazy` Suspense
  boundaries in `src/app/App.tsx`. Loading fallbacks are quiet placeholders
  scoped to those screens only.

### Added
- **Mapbox GL replaces Leaflet as the map engine.** `react-map-gl` v8 +
  `mapbox-gl` v3 throughout. All markers, legend, filters, and the
  bottom-sheet detail panel are preserved; the migration is behaviour-
  compatible and visually an upgrade (vector tiles, crisp at any zoom,
  pretty out of the box).
- **Globe projection on the Map tab.** A new toggle (top-left) swaps
  between the 3D globe and flat mercator. Globe is the default because —
  it's the star of the show. Subtle atmosphere/fog turned on so the
  earth reads as a planet, not a sphere.
- **Marker clustering via `supercluster`.** Markers no longer collide when
  you zoom out. Cluster badges show the grouped count, tap to zoom in.
- **Memory Gallery passport globe.** New "Globe" view mode on the Memories
  screen with a full-bleed rotating 3D earth, a country-level heatmap
  driven by trip `country_code`s (hosted `mapbox.country-boundaries-v1`
  tileset), photo markers for each trip, and a "Play tour" button that
  flies the camera between trips in chronological order. The stat in
  the header now also counts distinct countries visited.
- **Central map-style module.** `src/lib/mapStyle.ts` owns the token,
  style URL, Standard-style runtime config (light preset, label density,
  3D buildings), and brand marker colours. Swapping to a custom Mapbox
  Studio style in the future is a one-line change.
- **MAPBOX_STYLE.md.** Living doc covering current setup, how to tune
  the runtime config, and the workflow for building a fully custom
  Studio style when we're ready.
- **Mapbox tile caching.** Workbox runtime caching for `api.mapbox.com`
  + `events.mapbox.com` so tiles warm into the PWA cache on first load
  and the second visit is instant. PWA precache limit raised to 5 MiB
  to fit the Mapbox GL bundle.

### Data
- **`010_trip_country_code.sql`** adds an ISO-3166-1 alpha-2
  `country_code` column + partial index to the `trips` table. Nullable;
  existing trips stay `null` until a user next edits them or a backfill
  run (see roadmap) reverse-geocodes them.

### Fixed
- **iOS: keyboard no longer covers form inputs.** `capacitor.config.ts`
  switched `Keyboard.resize` from `native` → `body`, eliminating the
  ~0.5s WebView resize animation that left inputs parked under the
  keyboard. `nativePlatform.ts` additionally scrolls the focused
  `input`/`textarea`/`contenteditable` into the center of the viewport on
  `keyboardDidShow`, so even inputs deep in a scrolling dialog are
  comfortable to type into. Affects Add Idea, Add Trip, Login.
- **iOS: `+` FAB no longer hides behind the bottom nav.** The floating
  "plan a new trip" button on the Home dashboard used a hard-coded
  `bottom: 96px` — on phones with a home indicator, the nav is ~114px
  tall and was clipping the FAB. Now uses
  `calc(5rem + env(safe-area-inset-bottom) + 1rem)` so it always sits a
  comfortable ~16px above the nav on every device.
- **iOS: Map page no longer covers the bottom nav.** `MapPage.tsx`
  height changed from `calc(100svh - 80px)` to
  `calc(100svh - 5rem - env(safe-area-inset-bottom))`, subtracting the
  real nav-plus-safe-area height. Leaflet tiles now stop cleanly at the
  top of the tab bar.
- **iOS: nav/surface "shake" reduced.** Root `overscroll-behavior-y: none`
  and `-webkit-text-size-adjust: 100%` now apply in the Capacitor WebView
  (previously only under `display-mode: standalone`, which WKWebView
  doesn't reliably advertise). Chrome (nav bar, cards, buttons) is
  non-selectable; typography and form fields keep native text selection.

### Added
- **Capacitor 8 + iOS platform.** Real native app wrapper. `ios/` folder is
  now part of the repo. Five plugins wired: `@capacitor/haptics`,
  `@capacitor/status-bar`, `@capacitor/splash-screen`, `@capacitor/app`,
  `@capacitor/keyboard`. Capacitor 8 uses Swift Package Manager, so no
  CocoaPods dependency — just Xcode is needed on the Mac.
  New dev scripts: `npm run ios` (build + sync + open Xcode),
  `npm run cap:sync`, `npm run ios:livereload`.
  Setup instructions in `SETUP_IOS.md`.
- **Native haptics.** `src/lib/haptics.ts` now prefers `@capacitor/haptics`
  when running natively (real Taptic Engine on iPhone), gracefully falls back
  to `navigator.vibrate` on the web. Every Discover swipe produces a real
  haptic on the iPhone with zero call-site changes.
- **Native platform bootstrap.** `src/lib/nativePlatform.ts` configures the
  status bar, hides the splash screen after mount, and auto-unregisters the
  PWA service worker inside the native WebView so bundled `dist/` can never
  be stale-locked by a lingering SW cache.
- **PlanIt / DamnIt — swipe-to-save trip discovery (Phase 1).**
  Tinder-style deck at `/ideas/discover`, reachable via the Discover button on
  the Dream List. Optional preference tuning (vibes, length, budget, season)
  stored per-user in `profiles.discovery_prefs` JSONB. Right-swipe creates a
  wishlist idea tagged with `source = 'discover'`; left-swipe is remembered
  silently. One-level Undo, deterministic ranking with soft filter fallback,
  40-destination curated seed pool, web-vibration haptics (Capacitor-ready
  shim at `src/lib/haptics.ts`).
  Schema lives in `supabase/migrations/009_discover.sql` — **must be applied
  manually** for the feature to work in production.
- Tracking docs: `CHANGELOG.md`, `ROADMAP.md`.

---

## 2026-04-19 — Trip status + discovery prep

### Fixed
- **Past-trip showed as "Starts today" on the home page.**
  Created `src/lib/tripStatus.ts#deriveTripStatus`, a single source of truth
  that computes status from `start_date` / `end_date` in the user's local
  timezone. Applied across `HomeDashboard` (hero pick, countdown copy,
  upcoming/recent filters, status pills), `TripDetailPage` hero,
  `MemoryGallery` filter, `TripsListPage` grouping, and `MapPage` marker
  colors + detail panel.
- Heroic off-by-one: "Starts today" now only appears when the trip actually
  starts today (`d === 0`), never for past-dated trips (`d <= 0` was the bug).

---

## 2026-04 — Profile + import polish

### Added
- **Profile page** at `/me`, new bottom-nav entry ("Me" tab) with a User
  avatar icon. Centralizes: avatar/name/email, Import trips, placeholders
  for Export / Notifications / Appearance / Sharing & privacy, Send feedback,
  app version, Sign out.
- **Sign-out now clears persisted TanStack-Query cache** for privacy on
  shared devices (see `AuthProvider`).

### Changed
- Removed the inline sign-out button on the home dashboard in favor of the
  avatar → Profile flow.

### Fixed
- **Imported past trips were tagged "upcoming".** Three layered bugs fixed:
  1. iCal all-day `DTEND` is exclusive — now subtracts one day via
     `ymdAddDays(end, -1)` so the stored `end_date` matches reality.
  2. Status derivation used UTC `today` (`toISOString().slice(0,10)`) —
     now uses `ymdFromDateLocal(new Date())`.
  3. Added `in-progress` as a valid import status, so trips you're currently
     on don't get mislabeled as "upcoming".

---

## 2026-04 — Trip import from TripIt, Google Calendar, Apple Calendar

### Added
- `src/app/components/ImportTripsDialog.tsx` — robust ICS parser that
  understands folded lines, escape sequences, all-day vs timed events, and
  various `CATEGORIES` / summary heuristics to classify each segment as
  flight, lodging, transport, or generic activity.
- Segment clustering groups contiguous events into a single trip and infers
  title + primary location. Itinerary is rebuilt per-day in local time.
- Import preview with editable status pills (upcoming / in-progress / completed).

---

## 2026-04 — Shareable trip links

### Added
- **"Anyone with the link can view" toggle** on the trip detail share sheet.
- `/share/:id` public read-only page (`ShareTripPage`) — viewable while
  logged out, while logged in as someone else, or while logged in as the owner.
- `is_public` column on `trips` + RLS policies allowing anonymous reads of
  public trips (see `supabase/migrations/008_trip_sharing.sql`).
- `usePublicTrip(id)` hook that doesn't gate on auth.

### Fixed
- **Logged-in users couldn't view shared trips** because `useTrip` filtered by
  `user_id`. The dedicated `/share/:id` route now uses `usePublicTrip` so any
  visitor with the link can view; authenticated primary views still filter by
  `user_id` so your own trip lists don't show the world's public trips.

---

## 2026-04 — Email auth + iPhone foundation

### Added
- **Email + password sign-up and sign-in** (Supabase, no third-party providers).
  `AuthProvider.signUp` + `AuthCallback` page at `/auth/callback` to handle
  email-confirmation redirects.
- **PWA scaffolding**: `vite-plugin-pwa` + Workbox service worker, web
  manifest, Apple-specific viewport/meta tags, generated icons under
  `public/icons/` via `@vite-pwa/assets-generator`.
- **Safe-area handling**: `safe-top` / `safe-bottom` CSS utilities, main
  layout padded for the home indicator, all sticky headers updated.
- **TanStack Query persistence** to IndexedDB (`idb-keyval`) so the app hydrates
  instantly offline. Cleared on sign-out.

### Infra
- Cloudflare Pages deploy config (`public/_redirects`, `npm run deploy`).
- `functions/api/ai.js` Cloudflare Pages Function for AI-assisted trip detail
  parsing.

### Fixed
- Workbox service-worker build race: pinned `workbox.mode = 'development'`
  in `vite.config.ts` to avoid Terser's "Unexpected early exit" error.

---

## 2026-03 and earlier — Core app

The baseline app before the iPhone push:

- React 19 + Vite + Tailwind v4 + shadcn-style UI + Framer Motion
- Supabase (auth + DB) with migrations 001–007
- Trips, trip detail with itinerary + sections (lodging, food, packing, etc.)
- Tasks + planning board + all-tasks view
- Ideas / Dream List
- Memory Gallery for completed trips
- Map page with Leaflet, trip + idea markers
- AI-assisted trip detail parsing (`functions/api/ai.js`)

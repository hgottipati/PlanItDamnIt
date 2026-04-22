# Roadmap

Working backlog for PlanItDamnIt. Not a contract — a thinking surface.
Move items freely, prune ruthlessly, ship early.

## How to use this file

- **Now** — actively being built this week. Keep this list to ≤ 3 items.
- **Next** — committed for the next iteration, but not yet in flight.
- **Later** — on deck, not yet sequenced.
- **Maybe** — interesting, unclear if / when / whether we want it.
- **Shipped** — done, moved to `CHANGELOG.md`.

When you pick something up: move it to **Now**, then once merged move it out
of this file and write a one-line entry in `CHANGELOG.md` under `Unreleased`.

---

## Now

*(nothing in flight)*

## Next

### Finish iOS setup (human in the loop)

Capacitor + plugins + iOS scaffolding is **shipped** (see changelog).
Remaining one-time human steps — tracked here so they don't get forgotten:

1. Install Xcode from the App Store.
2. `sudo xcode-select -s /Applications/Xcode.app/Contents/Developer`.
3. `npm run ios` — Xcode opens with the project.
4. Sign in with an Apple ID (Xcode → Settings → Accounts) and pick a team on
   the project's Signing & Capabilities tab.
5. First run on a simulator → first run on a real iPhone.

Full walkthrough in `SETUP_IOS.md`. **Exit criteria:** Discover deck runs on
a real iPhone and produces a Taptic haptic on every swipe.

### TestFlight beta

Prereq: Apple Developer account ($99/yr), plus the iOS setup above.
Steps outlined in `SETUP_IOS.md`. **Exit criteria:** three non-me testers
have the app on their phones via a TestFlight link.

### Apply migration `009_discover.sql` to production Supabase

**Why:** Discover feature is merged but the destination pool is empty until
the migration runs. Five-minute paste into the SQL editor.
**Exit criteria:** `select count(*) from destination_cards;` returns 40 on prod.

### Apply migration `010_trip_country_code.sql` to production Supabase

**Why:** The Memory Gallery passport globe heatmap reads `trips.country_code`.
Column is nullable so nothing breaks pre-migration, but no countries will
tint until the migration runs.
**Exit criteria:** `select column_name from information_schema.columns where table_name = 'trips' and column_name = 'country_code';` returns one row on prod.

### Globe: reverse-geocode existing trips to backfill `country_code`

**Why:** The `country_code` column starts null for every pre-migration trip.
Until it's populated, the passport globe shows markers and auto-tour but
no heatmap tinting.
**Two-step plan:**
1. **On save (cheap).** When a trip's location/lat-lng changes in
   `TripFormDialog` + `ImportTripsDialog`, hit Mapbox's `/geocoding/v5`
   reverse endpoint with `types=country`, save the returned
   `short_code` into `country_code`. Already-geocoded trips are a no-op.
2. **One-shot backfill (optional).** A small node script that iterates
   rows where `country_code is null and latitude is not null`, batched
   at 5 rps to stay within free-tier limits.
**Exit criteria:** the Memory Gallery globe tints at least every
destination country for the demo user.

### ~~Dynamic-import MapPage + MemoryGlobeView~~ ✅ shipped

Main bundle is now ~1.04 MB (300 kB gz), mapbox-gl lives in its own 1.77 MB
chunk loaded only on map routes. Done.

### Custom Mapbox Studio style for PlanItDamnIt

**Why:** single highest-leverage thing we can do to make the app feel
designed, and the single most impressive thing to show a Mapbox
recruiter. See `MAPBOX_STYLE.md` for the full workflow.
**Exit criteria:** `BRAND_STYLE_URL` in `src/lib/mapStyle.ts` points at
`mapbox://styles/hgottipati/<our-style>` and both the Map tab and
passport globe pick it up automatically.

### Mapbox-powered address search on AddIdea/AddTrip

**Why:** we currently hit Nominatim for geocoding. Mapbox Geocoding v6 is
significantly better: category search ("coffee near me"), proximity
biasing to user location, autocomplete. Same free tier covers it.
**Plan:** swap the fetch URL + response shape in our existing geocoding
hook. No UI changes.
**Exit criteria:** typing "bend" into a trip's location field surfaces
Bend, OR in the first result.

### "More like this" after a planit

**Why:** the moment a user right-swipes is the highest-signal moment we'll
ever have about what they want. We should use it.
**Design sketch:** when `useRecordVerdict` resolves with `planit`, insert an
extra "more like this" card into the deck that shares ≥ 2 vibes with the
just-liked card and hasn't been seen yet. Cap at one boost per swipe to keep
the deck feeling curated, not algorithmic.

### iOS polish: second-pass nits from on-device testing

Small but visible quality items surfaced by hands-on iPhone testing on
2026-04-21. None block shipping; all worth picking up before TestFlight:

- **Left-edge back swipe on detail screens.** React Router runs client-side,
  so `allowsBackForwardNavigationGestures` on WKWebView doesn't help. Likely
  fix: a thin Framer Motion `<motion.div>` drag handler wrapping
  `TripDetailPage` that navigates back on a > 40% horizontal swipe.
- **Rubber-banding on main scroll.** Content is wrapped in containers with
  their own overflow rules, killing root bounce. Audit page-level layouts
  and let `<main>`/`<html>` own the scroll where practical.
- **External links: Maps + Wiki on Idea cards.** Maps already opens in the
  user's default browser (system handling — Chrome if set). Confirm Wiki /
  Wikipedia links actually render on the Idea card today; we currently only
  surface `mapsUrl` in the map bottom sheet. Consider a "Learn more" row on
  Idea cards that opens any user-provided URL via `window.open(url, '_system')`
  for an explicit Safari/Chrome hand-off.

### Curate real destination imagery

**Why:** current seed uses generic Unsplash hot-links. Some may drift or 404
over time, and none are captioned/attributed.
**Plan:** one pass through `destination_cards`, swap any weak photo for a
stable CDN URL. Consider whether to self-host the 40 heroes in Supabase
Storage so we control quality + availability.

## Later

### AI-assisted trip detail generation

Already have `functions/api/ai.js`. Expose as "Generate itinerary" inside
`TripDetailPage` that fills `details` JSONB with weather, packing list,
budget estimate, nearby attractions for the saved location + dates.

### Trip countdown push notifications

Native only (requires Capacitor). "7 days until Patagonia" at T-7, T-1, day-of.
Needs user opt-in from the Profile → Notifications row (currently "coming soon").

### Collaborative planning

Invite another user to edit a trip. Schema needs a `trip_members` table and
RLS that allows `auth.uid() in (select user_id from trip_members where trip_id = trips.id)`.
Bigger project — UX for invites, conflict-free edits on tasks + itinerary,
who-packed-what.

### Discover: Phase 2 preference loop

- Show a "why you're seeing this" hint on each card (e.g. "matches your
Adventure + Nature vibes").
- Learn-from-swipes: after 10 swipes, nudge prefs if a vibe dominates (e.g.
user keeps planit-ing beach cards while their pref is Adventure → offer to
add Beach).
- Opt-in AI-generated cards beyond the seed pool (Claude or GPT produces a
destination card matching the user's prefs, with a generated pitch).

### Export my data

Currently a disabled row on `ProfilePage`. Spec: a single `zip` containing
`trips.json`, `tasks.json`, `ideas.json`, and any uploaded images. Cloudflare
Function + signed Supabase reads should make this cheap.

### Offline-first trip details

Workbox currently caches the app shell but not per-trip data. Add a custom
runtime cache for `GET /rest/v1/trips?id=…` so a saved trip opens offline
(useful on a plane).

### Trip templates

"Save this trip as a template" on a completed trip → one-tap create a new
trip prefilled with the same itinerary structure, empty dates. Covers the
"I go hiking in Moab every May" workflow.

### Tasks polish

- Recurring tasks (pack toothbrush every trip)
- Drag-to-reorder within a category
- Per-day assignment on the itinerary

### Map polish

- Clustering when zoomed out
- Filter by year/status chips at the top
- Heat map of visited countries (Memory Gallery tie-in)

### Sharing polish

- Revoke a share link (currently binary public/private; rotating would be
safer — regenerate `share_slug` column instead of always using `id`)
- Short-URL: `planit.me/abc123` instead of `/share/<uuid>`
- OpenGraph preview cards when pasted in iMessage/Slack

### Appearance settings

Dark mode. `ProfilePage` → Appearance row is already a placeholder.

## Maybe

### Deep integrations

- Google Flights / Hipmunk / Kayak search deep-links from a trip
- Airbnb / Booking.com search deep-links from a trip
- Uber / Lyft "to the airport" deep-link when a flight is in the itinerary

### Monetization (eventually)

- Free: current feature set, generous limits
- Pro ($3/mo?): AI itinerary generation, push reminders, unlimited shares,
export, collaborative trips
- Decide only after ≥ 1,000 real users — not before

### Social

- Follow another user, see their public trips / dream lists
- Comment on a shared trip
- Reaction emojis on itinerary activities

These are explicitly behind a "should we even do this?" gate. Travel apps
that bolt on social tend to become neither good travel tools nor good social
networks. Keep the core experience single-player-with-optional-sharing
unless/until we see demand.

### Wearable companion

Apple Watch complication showing days-until-next-trip. Cute but very long tail.

---

## Out of scope (explicit "no")

Writing these down so we stop considering them:

- **Hotel booking / flight booking.** We are a planning app, not an OTA.
- **Ad-supported free tier.** Kills the vibe.
- **Android day-one.** Capacitor makes it one-command later; focus iPhone first.
- **Generic trip advice chatbot.** If AI is useful it should be embedded in
concrete actions ("fill this section"), not a free-form chat surface.
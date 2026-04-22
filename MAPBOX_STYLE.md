# Mapbox style guide

This document is the single place to look when someone asks *"how does this
app decide what the map looks like?"* and *"how do I change it?"*. It also
covers the workflow for building a fully custom Mapbox Studio style when we
outgrow the Standard-with-config approach.

---

## The short answer

- **Token**: `VITE_MAPBOX_TOKEN` (a `pk.*` public token, URL-restricted in the
  Mapbox dashboard).
- **Style URL** is defined in [`src/lib/mapStyle.ts`](./src/lib/mapStyle.ts)
  as `BRAND_STYLE_URL`. Currently `mapbox://styles/mapbox/standard`.
- **Runtime tuning** (dusk light preset, label density, 3D buildings) lives
  in the same file as `MAP_TAB_CONFIG` / `GLOBE_VIEW_CONFIG` — these are
  Mapbox Standard config properties we apply in `onLoad` / `onStyleData`
  via `map.setConfigProperty('basemap', key, value)`.
- **Heatmap colour ramp** (Memory Gallery globe) is `HEATMAP_RAMP` in
  [`src/app/screens/MemoryGlobeView.tsx`](./src/app/screens/MemoryGlobeView.tsx).

To change a light preset, label density, or 3D buildings for every map in
the app, edit `MAP_TAB_CONFIG` or `GLOBE_VIEW_CONFIG`. Done.

---

## Why Mapbox Standard + runtime config, not a custom Studio style (yet)

Mapbox Standard (2024) is genuinely good:

- Vector tiles, WebGL-rendered, crisp at any zoom.
- 3D terrain + 3D buildings built in.
- Four light presets (`dawn`, `day`, `dusk`, `night`) switchable at runtime.
- Toggles for label categories (`showPointOfInterestLabels`,
  `showRoadLabels`, `showTransitLabels`, `showPlaceLabels`).

Building a custom style in Mapbox Studio is a real afternoon's work. Rolling
with Standard + config means we get 80% of "branded map" feel for 5% of the
effort, and we can ship the app first.

**When to graduate to a custom Studio style** (see next section):

- We want a specific color for water, roads, or parks that doesn't ship in
  Standard presets.
- We want custom iconography (e.g. our own tree/mountain symbols instead of
  Mapbox's generic POI icons).
- We hit a hard limitation (e.g. want a hand-drawn typographic treatment on
  country labels).

---

## Graduating to a custom Mapbox Studio style

The *"I want a beautiful, hand-tuned map that screams PlanItDamnIt"* path.
**This is the single most impressive thing you can show a Mapbox recruiter.**

### 1. Create a new style in Studio

- Go to [studio.mapbox.com](https://studio.mapbox.com) → **New style**.
- Pick **Mapbox Standard** as the base (don't start from scratch — Standard
  is a full rewrite of their classic styles and is where the company is
  investing).
- **Name it** `PlanItDamnIt — Dusk` (or whatever brand moment you're going
  for).

### 2. Theme it

Reach for the brand palette (see `src/styles/theme.css`):

| Role          | Hex        | Where it shows up on a map |
| ------------- | ---------- | -------------------------- |
| Forest        | `#2F8F6E`  | Parks, protected areas, forest fills |
| Warm-off-white| `#FFF9F0`  | Land base, minor road fills |
| Sky           | `#5BA8D9`  | Water bodies |
| Campfire      | `#D94F32`  | Major road casings (sparingly!) |
| Sunset        | `#E76F51`  | Highway accents |
| Amber         | `#F4A261`  | Secondary roads |
| Dusk          | `#8B7AB8`  | Admin boundaries |

Tips from experience:

- **Start with water.** If the water is ugly, the whole map is ugly.
- **Kill POI clutter.** Our maps compete with *our own markers*; we don't
  need Mapbox's pizza icons.
- **Typography.** Pick one sans-serif for labels matching our UI. Our UI
  font is Inter-ish; Mapbox ships Roboto and DIN by default — fine.
- **Two presets**: one `day` variant and one `dusk` variant, so we can keep
  the same light-preset toggle we have today.

### 3. Publish + wire it up

- In Studio, **Publish** your style.
- Copy the style URL — it'll look like `mapbox://styles/hgottipati/clxxxyyy`.
- Edit `src/lib/mapStyle.ts`:

  ```ts
  export const BRAND_STYLE_URL = 'mapbox://styles/hgottipati/clxxxyyy';
  ```

- If your custom style inherits from Standard (it will if you started from
  Standard in Studio), the existing `MAP_TAB_CONFIG` and `GLOBE_VIEW_CONFIG`
  runtime config still work — no other code changes needed. If you built
  something non-Standard, `applyStandardConfig()` silently no-ops (by
  design) and you remove the config calls.

### 4. Performance

- Vector tiles are heavier on first paint than our old raster Leaflet setup.
  Workbox is configured to aggressively cache `api.mapbox.com` (see
  `vite.config.ts` runtime caching block), so the second visit is cheap.
- The `mapbox-gl` library itself is ~2.3 MB (gzipped ~700 KB). We should
  dynamically `import()` the map screens when we next touch the bundle;
  tracked in the roadmap.

---

## Folders & files you might touch

| File | Purpose |
|------|---------|
| `src/lib/mapStyle.ts` | Token, style URLs, Standard config, marker colors, `applyStandardConfig`. |
| `src/app/screens/MapPage.tsx` | Main `/map` tab. Globe projection toggle, supercluster clustering, HTML markers, legend, bottom sheet. |
| `src/app/screens/MemoryGlobeView.tsx` | Passport globe. Country heatmap via `mapbox.country-boundaries-v1`, auto-tour, pinned trip markers. |
| `supabase/migrations/010_trip_country_code.sql` | Adds `country_code` to `trips` so the heatmap can tint countries. |
| `vite.config.ts` | Workbox runtime caching for Mapbox tiles + raised PWA precache limit. |
| `MAPBOX_STYLE.md` | You are here. |

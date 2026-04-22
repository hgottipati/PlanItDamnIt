// Central source of truth for how our Mapbox maps look.
//
// WHY THIS FILE EXISTS
// --------------------
// Mapbox rendering comes from two layers:
//   1. The **style** itself — a URL like `mapbox://styles/<owner>/<id>`.
//      Today we use the 2024 Mapbox Standard style, which is vector, 3D-capable,
//      and already reasonably pretty out of the box.
//   2. **Style config** — runtime properties exposed by Standard (and by any
//      custom style that inherits from Standard). We set things like the light
//      preset and label density here so the map feels on-brand without ever
//      opening Mapbox Studio.
//
// When we eventually design a bespoke style in Mapbox Studio and publish it,
// the migration is literally one line: swap `BRAND_STYLE_URL` to the new
// `mapbox://styles/<owner>/<id>` URL. Every consumer of this module picks it
// up automatically. See `MAPBOX_STYLE.md` for the Studio workflow.

// ── Access token ────────────────────────────────────────────────────────────
// pk.* tokens are meant for client-side use. We URL-restrict this token on the
// Mapbox dashboard so stolen copies from the bundle can't be abused from
// third-party origins.
const RAW_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined;

if (!RAW_TOKEN) {
  // Fail loudly in dev; in prod this would only hit if someone forgot to set
  // the env var in Cloudflare Pages. The UI catches it downstream with a
  // friendly empty state rather than a blank screen.
  console.warn(
    '[mapStyle] VITE_MAPBOX_TOKEN is not set. Mapbox maps will fail to load. ' +
      'Add it to .env (dev) and to Cloudflare Pages → Settings → Environment variables (prod).',
  );
}

export const MAPBOX_TOKEN: string = RAW_TOKEN ?? '';

// ── Style URLs ───────────────────────────────────────────────────────────────
// Two different base styles, each chosen for the job it has to do:
//
// - `BRAND_STYLE_URL` drives the **Map tab** (and any other "where is my stuff"
//   view). We use `streets-v12`, a classic vector style, deliberately:
//     • it's a fraction of the size of `mapbox/standard` (~half the layers,
//       no 3D terrain, no atmosphere) → much faster first paint on mobile.
//     • it doesn't auto-switch projections. `mapbox/standard` forces a globe
//       at low zoom regardless of the `projection` prop, which on phones
//       reads as "wait why is there a purple triangle on my map".
//     • it looks like a map people expect when they tap a map button.
//   When we eventually publish a custom Mapbox Studio style tuned to our
//   brand, change this one line. See MAPBOX_STYLE.md for the workflow.
//
// - `GLOBE_STYLE_URL` drives the **Memory Gallery passport globe**. That's
//   a standalone cinematic experience — 3D earth, atmosphere, day/night —
//   so the heavyweight `mapbox/standard` earns its keep there. Same style
//   + full Standard config gives us the "oh wow" moment we want on that
//   screen, without penalising the everyday Map tab.
export const BRAND_STYLE_URL = 'mapbox://styles/mapbox/streets-v12';
export const GLOBE_STYLE_URL = 'mapbox://styles/mapbox/standard';

// Helper so callers can skip the expensive `applyStandardConfig` calls when
// they're on a non-Standard style (streets-v12 doesn't expose basemap config
// scopes and will throw silently — harmless but wasteful).
export function isStandardStyle(styleUrl: string): boolean {
  return styleUrl.includes('/standard');
}

// ── Style configuration (Standard only) ─────────────────────────────────────
// These are applied at runtime via `map.setConfigProperty('basemap', key, value)`
// after the style loads. They only have any effect on the Mapbox Standard
// style family — a future custom style inheriting from Standard picks these up
// automatically; a non-Standard style just ignores them.

export type LightPreset = 'dawn' | 'day' | 'dusk' | 'night';

export interface StandardConfig {
  lightPreset: LightPreset;
  showPointOfInterestLabels: boolean;
  showTransitLabels: boolean;
  showPlaceLabels: boolean;
  showRoadLabels: boolean;
  show3dObjects: boolean;
}

// Our default on the Map tab: warm, quiet, fast. `dusk` gives a warm
// golden-hour cast that pairs with our warm-off-white (#FFF9F0) UI. POI and
// transit labels off so the map doesn't compete with our custom markers.
// `show3dObjects: false` is a deliberate performance call — 3D buildings
// look cool but cost real GPU at every zoom, and the Map tab needs to feel
// closer to Leaflet-instant. Globe view turns them back on for cinematics.
export const MAP_TAB_CONFIG: StandardConfig = {
  lightPreset: 'dusk',
  showPointOfInterestLabels: false,
  showTransitLabels: false,
  showPlaceLabels: true,
  showRoadLabels: false,
  show3dObjects: false,
};

// Globe view is meant to feel like a quiet planet — labels dialed way down so
// country boundaries and our trip pins do the storytelling.
export const GLOBE_VIEW_CONFIG: StandardConfig = {
  lightPreset: 'day',
  showPointOfInterestLabels: false,
  showTransitLabels: false,
  showPlaceLabels: false,
  showRoadLabels: false,
  show3dObjects: false,
};

// ── Marker accent colors ─────────────────────────────────────────────────────
// Single source of truth. The old MapPage defined these inline; centralising
// them means Memory Gallery, Map, and future map-aware screens can stay
// visually consistent.
export const UPCOMING_COLOR = '#5BA8D9';
export const PLANNED_COLOR = '#F4A261';
export const COMPLETED_COLOR = '#7BC9B3';
export const WISHLIST_COLOR = '#A78BFA';

export const TRIP_MARKER_COLOR: Record<string, string> = {
  upcoming: UPCOMING_COLOR,
  'in-progress': PLANNED_COLOR,
  completed: COMPLETED_COLOR,
};

export const IDEA_MARKER_COLOR: Record<string, string> = {
  wishlist: WISHLIST_COLOR,
  planned: '#F59E0B',
  visited: '#34D399',
};

// ── Helpers ──────────────────────────────────────────────────────────────────
// Imperatively apply a StandardConfig to a mapbox-gl `Map` instance. Safe to
// call any time after the style has loaded.
export function applyStandardConfig(
  map: { setConfigProperty: (scope: string, key: string, value: unknown) => void },
  cfg: StandardConfig,
): void {
  try {
    map.setConfigProperty('basemap', 'lightPreset', cfg.lightPreset);
    map.setConfigProperty('basemap', 'showPointOfInterestLabels', cfg.showPointOfInterestLabels);
    map.setConfigProperty('basemap', 'showTransitLabels', cfg.showTransitLabels);
    map.setConfigProperty('basemap', 'showPlaceLabels', cfg.showPlaceLabels);
    map.setConfigProperty('basemap', 'showRoadLabels', cfg.showRoadLabels);
    map.setConfigProperty('basemap', 'show3dObjects', cfg.show3dObjects);
  } catch {
    // Non-Standard style — ignore silently. Custom styles that don't inherit
    // from Standard simply don't expose these config scopes.
  }
}

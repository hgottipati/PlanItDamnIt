// Approximate "where in the world is this device?" derived from the browser's
// IANA timezone. Used as a fast, zero-permission fallback for the initial
// camera position on the Map tab — so a user who hasn't added trips yet sees
// their own region instead of a blank view of the whole earth.
//
// WHY THIS AND NOT GEOLOCATION
// ----------------------------
// navigator.geolocation requires an explicit permission prompt. Firing that
// prompt on first Map-tab visit is exactly the kind of experience that gets
// an app mocked on Twitter. Timezone is free, instant, and has no privacy
// surface — the browser already exposes it to every script.
//
// Geolocation is still available via the dedicated "my location" button,
// which is the right place to ask for the permission: when the user has
// actively asked to see their location.
//
// TABLE CURATION
// --------------
// We don't need to enumerate every zone — just the ones that cover the bulk
// of where our users are likely to live. For anything we don't recognise we
// fall back to a regional default based on the zone's IANA prefix
// (America/, Europe/, Asia/, Africa/, Australia/, Pacific/, Atlantic/).

export interface RegionalCamera {
  longitude: number;
  latitude: number;
  // Approximate country-to-state level — far enough out that the user can
  // see "oh yes, that's where I am" but not so zoomed in that a single
  // country fills the screen.
  zoom: number;
  label: string;
}

// Curated list — one entry per zone where we want more accuracy than the
// regional fallback provides. Longitudes are rough; the exact pixel doesn't
// matter as long as the user's country is visible.
const TIMEZONE_CAMERA: Record<string, RegionalCamera> = {
  // Americas
  'America/Los_Angeles': { longitude: -119, latitude: 37, zoom: 4.2, label: 'US West' },
  'America/Vancouver':   { longitude: -123, latitude: 49, zoom: 4.2, label: 'Pacific NW' },
  'America/Denver':      { longitude: -106, latitude: 39, zoom: 4.2, label: 'US Mountain' },
  'America/Chicago':     { longitude: -90,  latitude: 40, zoom: 4.0, label: 'US Central' },
  'America/New_York':    { longitude: -75,  latitude: 40, zoom: 4.5, label: 'US East' },
  'America/Toronto':     { longitude: -79,  latitude: 44, zoom: 4.3, label: 'Ontario' },
  'America/Mexico_City': { longitude: -99,  latitude: 22, zoom: 4.2, label: 'Mexico' },
  'America/Sao_Paulo':   { longitude: -50,  latitude: -15, zoom: 3.5, label: 'Brazil' },
  'America/Argentina/Buenos_Aires': { longitude: -63, latitude: -35, zoom: 3.6, label: 'Argentina' },

  // Europe
  'Europe/London':    { longitude: -2,  latitude: 54,  zoom: 4.8, label: 'UK & Ireland' },
  'Europe/Dublin':    { longitude: -8,  latitude: 53,  zoom: 5.2, label: 'Ireland' },
  'Europe/Paris':     { longitude: 4,   latitude: 47,  zoom: 4.8, label: 'France' },
  'Europe/Berlin':    { longitude: 10,  latitude: 51,  zoom: 4.8, label: 'Germany' },
  'Europe/Amsterdam': { longitude: 5,   latitude: 52,  zoom: 5.0, label: 'Benelux' },
  'Europe/Rome':      { longitude: 12,  latitude: 42,  zoom: 4.8, label: 'Italy' },
  'Europe/Madrid':    { longitude: -4,  latitude: 40,  zoom: 4.8, label: 'Spain' },
  'Europe/Stockholm': { longitude: 17,  latitude: 60,  zoom: 4.2, label: 'Nordics' },
  'Europe/Warsaw':    { longitude: 19,  latitude: 52,  zoom: 4.5, label: 'Poland' },
  'Europe/Moscow':    { longitude: 40,  latitude: 57,  zoom: 3.4, label: 'Russia' },
  'Europe/Istanbul':  { longitude: 35,  latitude: 39,  zoom: 4.6, label: 'Türkiye' },

  // Asia
  'Asia/Tokyo':        { longitude: 138, latitude: 37,  zoom: 4.6, label: 'Japan' },
  'Asia/Seoul':        { longitude: 128, latitude: 36,  zoom: 5.2, label: 'Korea' },
  'Asia/Shanghai':     { longitude: 108, latitude: 33,  zoom: 3.6, label: 'China' },
  'Asia/Hong_Kong':    { longitude: 114, latitude: 22,  zoom: 6.5, label: 'Hong Kong' },
  'Asia/Singapore':    { longitude: 104, latitude: 1.3, zoom: 6.0, label: 'Singapore' },
  'Asia/Bangkok':      { longitude: 101, latitude: 14,  zoom: 4.8, label: 'Thailand' },
  'Asia/Kolkata':      { longitude: 80,  latitude: 22,  zoom: 3.8, label: 'India' },
  'Asia/Calcutta':     { longitude: 80,  latitude: 22,  zoom: 3.8, label: 'India' },
  'Asia/Dubai':        { longitude: 53,  latitude: 24,  zoom: 4.6, label: 'Gulf' },
  'Asia/Jerusalem':    { longitude: 35,  latitude: 31,  zoom: 6.0, label: 'Israel' },

  // Oceania / Pacific
  'Australia/Sydney':    { longitude: 135, latitude: -28, zoom: 3.4, label: 'Australia East' },
  'Australia/Melbourne': { longitude: 142, latitude: -32, zoom: 3.8, label: 'Australia SE' },
  'Australia/Perth':     { longitude: 116, latitude: -27, zoom: 3.8, label: 'Western AU' },
  'Pacific/Auckland':    { longitude: 174, latitude: -41, zoom: 4.4, label: 'New Zealand' },
  'Pacific/Honolulu':    { longitude: -157, latitude: 20, zoom: 5.0, label: 'Hawaii' },

  // Africa
  'Africa/Johannesburg': { longitude: 25, latitude: -27, zoom: 3.6, label: 'South Africa' },
  'Africa/Lagos':        { longitude: 8,  latitude: 10,  zoom: 4.0, label: 'West Africa' },
  'Africa/Cairo':        { longitude: 30, latitude: 26,  zoom: 4.4, label: 'Egypt' },
  'Africa/Nairobi':      { longitude: 37, latitude: -1,  zoom: 4.4, label: 'East Africa' },
};

// Rough regional fallbacks keyed on IANA prefix. Only used when the specific
// zone isn't in the table above. These are intentionally zoomed out a notch
// since we don't know exactly where in the region the user is.
const REGIONAL_FALLBACK: Record<string, RegionalCamera> = {
  America:  { longitude: -95, latitude: 40,  zoom: 2.8, label: 'Americas' },
  Europe:   { longitude: 14,  latitude: 50,  zoom: 3.8, label: 'Europe' },
  Asia:     { longitude: 95,  latitude: 30,  zoom: 2.6, label: 'Asia' },
  Africa:   { longitude: 20,  latitude: 3,   zoom: 2.6, label: 'Africa' },
  Australia:{ longitude: 135, latitude: -28, zoom: 3.0, label: 'Australia' },
  Pacific:  { longitude: 170, latitude: -10, zoom: 2.6, label: 'Pacific' },
  Atlantic: { longitude: -25, latitude: 20,  zoom: 2.6, label: 'Atlantic' },
  Indian:   { longitude: 75,  latitude: -10, zoom: 2.6, label: 'Indian Ocean' },
  Antarctica:{ longitude: 0,  latitude: -85, zoom: 2.0, label: 'Antarctica' },
};

// World view — the final fallback when even the timezone is unrecognisable
// (e.g. 'UTC', 'Etc/GMT'). Same bounds as the pre-geolocation default.
export const WORLD_CAMERA: RegionalCamera = {
  longitude: -30,
  latitude: 30,
  zoom: 1.8,
  label: 'Worldwide',
};

export function getRegionalCameraFromBrowser(): RegionalCamera {
  if (typeof Intl === 'undefined') return WORLD_CAMERA;
  let zone: string;
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    return WORLD_CAMERA;
  }
  if (!zone) return WORLD_CAMERA;

  const exact = TIMEZONE_CAMERA[zone];
  if (exact) return exact;

  // Fall back by prefix. `zone` is always "Region/City" for real IANA ids.
  const prefix = zone.split('/')[0];
  const regional = REGIONAL_FALLBACK[prefix];
  if (regional) return regional;

  return WORLD_CAMERA;
}

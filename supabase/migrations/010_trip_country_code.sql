-- ============================================================================
-- 010_trip_country_code.sql — two-letter ISO country code on trips
-- ----------------------------------------------------------------------------
-- Parallels the `country_code` column already on `ideas`. We need it on
-- `trips` so the Memory Gallery globe can render a country-level heatmap
-- of places the user has visited.
--
-- Column is nullable. Backfill strategy:
--   • New trips populate it from location/lat-lng via reverse geocoding
--     (Mapbox Geocoding API) at save-time.
--   • Old trips stay null until the user next edits them, OR a one-shot
--     background backfill runs (see ROADMAP.md → "Globe: reverse-geocode
--     existing trips").
--
-- Why two-letter: Mapbox's hosted `mapbox.country-boundaries-v1` tileset
-- exposes ISO 3166-1 alpha-2 via the `iso_3166_1` property, so our join
-- key matches without any translation layer.
-- ============================================================================

alter table trips
  add column if not exists country_code text;

comment on column trips.country_code is
  'ISO 3166-1 alpha-2 country code, e.g. ''US'', ''FR''. Used by the Memory Gallery globe heatmap and by the Map tab for country-level filtering.';

-- Partial index so filtering by country (future) stays cheap without
-- bloating the index for the common "all trips" case.
create index if not exists trips_country_code_idx
  on trips (country_code)
  where country_code is not null;

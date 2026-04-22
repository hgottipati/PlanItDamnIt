// Passport globe — the "look at where I've been" view for Memory Gallery.
//
// WHAT IT DOES
// ------------
// 1. Full-bleed 3D globe (Mapbox `projection: globe`).
// 2. Every visited country is tinted using the hosted Mapbox Boundaries
//    tileset (`mapbox.country-boundaries-v1`). The tint ramps up with the
//    number of trips you've completed in that country — a true choropleth.
// 3. Every completed trip gets a small photo marker at its lat/lng.
// 4. A "Play" button launches an auto-tour that flies the camera between
//    trips in chronological order, pausing at each for ~4 seconds.
//
// DESIGN NOTES
// ------------
// - We feed the country→count map into the layer via a `match` expression
//   built at render time. With <100 visited countries this is fast and
//   avoids the cross-source feature-state setup. If the numbers ever
//   explode, migrate to `promoteId` + feature-state.
// - The photo markers reuse the circle-with-pointer look from MapPage so
//   the whole app feels visually coherent.
// - We deliberately *don't* render ideas here — this screen is past-tense
//   by design. Ideas belong on the Map tab.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import MapGL, {
  Marker,
  Source,
  Layer,
  type MapRef,
  type FillLayerSpecification,
} from 'react-map-gl/mapbox';
import type { ExpressionSpecification } from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion } from 'motion/react';
import { Pause, Play, Rewind } from 'lucide-react';
import {
  MAPBOX_TOKEN,
  GLOBE_STYLE_URL,
  GLOBE_VIEW_CONFIG,
  applyStandardConfig,
} from '@/lib/mapStyle';
import type { Trip } from '@/types/database';

// Brand-aligned heatmap ramp. Warm greens → amber → campfire red. Matches the
// app's "forest → sunset" palette. Five tiers feels right for personal data
// sets (nobody is going to rack up 100+ trips to one country).
const HEATMAP_RAMP = ['#C7EBDA', '#7BC9B3', '#2F8F6E', '#F4A261', '#D94F32'];

function rampColor(count: number): string {
  if (count <= 0) return 'rgba(0,0,0,0)';
  const idx = Math.min(count - 1, HEATMAP_RAMP.length - 1);
  return HEATMAP_RAMP[idx];
}

interface MemoryGlobeViewProps {
  trips: Trip[];           // assumed to be pre-filtered to completed trips
  onSelectTrip: (t: Trip) => void;
}

export function MemoryGlobeView({ trips, onSelectTrip }: MemoryGlobeViewProps) {
  const mapRef = useRef<MapRef | null>(null);

  // ── Build the country → visit-count dictionary ──────────────────────────
  // `country_code` lives on the Trip row (2-letter ISO). Trips without one
  // contribute to markers but not to the heatmap. Null-safe throughout.
  const countryCounts = useMemo<Record<string, number>>(() => {
    const out: Record<string, number> = {};
    for (const t of trips) {
      if (!t.country_code) continue;
      const cc = t.country_code.toUpperCase();
      out[cc] = (out[cc] ?? 0) + 1;
    }
    return out;
  }, [trips]);

  const visitedCountries = Object.keys(countryCounts);

  // ── Mapbox fill-color expression ─────────────────────────────────────────
  // `match` on the `iso_3166_1` property. Fallback is transparent so the
  // globe only tints where we have data.
  const fillColorExpr = useMemo<ExpressionSpecification>(() => {
    if (visitedCountries.length === 0) {
      return 'rgba(0,0,0,0)' as unknown as ExpressionSpecification;
    }
    const stops: (string | number)[] = [];
    for (const cc of visitedCountries) {
      stops.push(cc, rampColor(countryCounts[cc]));
    }
    // ['match', ['get', 'iso_3166_1'], 'US', '#…', 'FR', '#…', …, default]
    return [
      'match',
      ['get', 'iso_3166_1'],
      ...stops,
      'rgba(0,0,0,0)',
    ] as unknown as ExpressionSpecification;
  }, [countryCounts, visitedCountries]);

  const countryFillLayer: Omit<FillLayerSpecification, 'source'> = {
    id: 'visited-countries-fill',
    type: 'fill',
    'source-layer': 'country_boundaries',
    paint: {
      'fill-color': fillColorExpr,
      'fill-opacity': 0.55,
    },
  };

  const countryOutlineLayer: Omit<FillLayerSpecification, 'source'> = {
    id: 'visited-countries-outline',
    type: 'fill',
    'source-layer': 'country_boundaries',
    paint: {
      // A subtle second pass for a glow. Cheap, no second source needed.
      'fill-color': fillColorExpr,
      'fill-opacity': 0.12,
    },
    // Only draw where we actually tinted.
    filter: ['in', ['get', 'iso_3166_1'], ['literal', visitedCountries]],
  };

  // ── Trips with coords, sorted chronologically for the tour ──────────────
  const tourTrips = useMemo(
    () =>
      trips
        .filter((t) => t.latitude != null && t.longitude != null)
        .sort((a, b) => {
          const da = a.start_date ?? '';
          const db = b.start_date ?? '';
          return da.localeCompare(db);
        }),
    [trips],
  );

  // ── Auto-tour state machine ─────────────────────────────────────────────
  const [playing, setPlaying] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const tourTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flyToTrip = useCallback((t: Trip) => {
    const map = mapRef.current?.getMap();
    if (!map || t.latitude == null || t.longitude == null) return;
    map.flyTo({
      center: [t.longitude, t.latitude],
      zoom: 4.4,
      speed: 0.6,      // lower = smoother / more "cinematic"
      curve: 1.2,
      essential: true,
    });
  }, []);

  // Advance the tour on a timer. Effect cleans up on pause / unmount so
  // stale timers can never fire after the component's gone.
  useEffect(() => {
    if (!playing || tourTrips.length === 0) return;
    const t = tourTrips[tourIndex % tourTrips.length];
    flyToTrip(t);
    tourTimerRef.current = setTimeout(() => {
      setTourIndex((i) => (i + 1) % tourTrips.length);
    }, 4000); // 4s per stop — 2s for the flyTo, 2s to read the label
    return () => {
      if (tourTimerRef.current) clearTimeout(tourTimerRef.current);
    };
  }, [playing, tourIndex, tourTrips, flyToTrip]);

  const resetTour = () => {
    setPlaying(false);
    setTourIndex(0);
    const map = mapRef.current?.getMap();
    if (!map) return;
    map.flyTo({ center: [10, 30], zoom: 1.6, speed: 0.8, curve: 1.4 });
  };

  // ── Empty state ─────────────────────────────────────────────────────────
  if (!MAPBOX_TOKEN) {
    return (
      <div className="flex items-center justify-center py-20 text-center">
        <div className="max-w-sm space-y-2">
          <div className="text-5xl">🌍</div>
          <p className="text-muted-foreground text-sm">
            Set <code className="px-1 rounded bg-muted">VITE_MAPBOX_TOKEN</code> to
            see your passport globe.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-3xl shadow-lg" style={{ height: 'min(70vh, 640px)' }}>
      <MapGL
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        mapStyle={GLOBE_STYLE_URL}
        projection={{ name: 'globe' }}
        reuseMaps
        attributionControl={false}
        initialViewState={{ longitude: 10, latitude: 30, zoom: 1.6 }}
        onLoad={() => {
          const map = mapRef.current?.getMap();
          if (!map) return;
          applyStandardConfig(map, GLOBE_VIEW_CONFIG);
          // A subtle atmospheric glow — makes the globe feel like a planet,
          // not a flat sphere. The default fog looks great on dawn/day light.
          try {
            map.setFog({
              range: [0.8, 8],
              'horizon-blend': 0.15,
              'space-color': 'rgb(11,11,25)',
              'star-intensity': 0.15,
            });
          } catch {
            // Older mapbox-gl — ignore.
          }
        }}
        onStyleData={() => {
          const map = mapRef.current?.getMap();
          if (!map) return;
          applyStandardConfig(map, GLOBE_VIEW_CONFIG);
        }}
      >
        <Source
          id="countries"
          type="vector"
          url="mapbox://mapbox.country-boundaries-v1"
        >
          {/* Order matters: outline glow underneath, solid fill on top. */}
          <Layer {...countryOutlineLayer} source="countries" />
          <Layer {...countryFillLayer} source="countries" />
        </Source>

        {tourTrips.map((t) => (
          <Marker
            key={t.id}
            longitude={t.longitude!}
            latitude={t.latitude!}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onSelectTrip(t);
            }}
          >
            <GlobeTripMarker trip={t} />
          </Marker>
        ))}
      </MapGL>

      {/* ── Tour controls ── */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-white/95 backdrop-blur-md rounded-full shadow-lg px-2 py-1.5">
        <button
          type="button"
          onClick={resetTour}
          className="p-2 rounded-full hover:bg-black/[0.04] transition-colors"
          aria-label="Restart tour"
        >
          <Rewind className="w-4 h-4 text-muted-foreground" strokeWidth={2.5} />
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          disabled={tourTrips.length === 0}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-br from-primary to-accent text-white text-sm font-semibold disabled:opacity-40"
          aria-label={playing ? 'Pause tour' : 'Play tour'}
        >
          {playing ? (
            <>
              <Pause className="w-4 h-4" /> Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4" /> Play tour
            </>
          )}
        </button>
        {tourTrips.length > 0 && (
          <span className="text-[11px] tabular-nums text-muted-foreground px-2">
            {((tourIndex % tourTrips.length) + 1)} / {tourTrips.length}
          </span>
        )}
      </div>

      {/* ── Heatmap legend (top-right) ── */}
      <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md rounded-2xl shadow-md px-3 py-2 text-[11px]">
        <p className="font-bold tracking-widest text-muted-foreground uppercase mb-1">
          Visits
        </p>
        <div className="flex items-center gap-1">
          {HEATMAP_RAMP.map((c, i) => (
            <div
              key={c}
              className="flex flex-col items-center gap-0.5"
              aria-label={`${i + 1} visit${i === 0 ? '' : 's'}`}
            >
              <div className="w-5 h-3 rounded-sm" style={{ background: c }} />
              <span className="tabular-nums">{i === HEATMAP_RAMP.length - 1 ? `${i + 1}+` : i + 1}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Smaller than the MapPage marker — on a zoomed-out globe the full 50px
// marker crowds everything. 36px circles read nicely at world scale.
function GlobeTripMarker({ trip }: { trip: Trip }) {
  return (
    <div className="relative flex flex-col items-center cursor-pointer select-none">
      <div
        className="w-9 h-9 rounded-full bg-white overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.3)]"
        style={{ border: `2.5px solid #2F8F6E` }}
      >
        {trip.image_url ? (
          <img
            src={trip.image_url}
            alt={trip.title}
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-base">🏔️</div>
        )}
      </div>
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '4px solid transparent',
          borderRight: '4px solid transparent',
          borderTop: '6px solid #2F8F6E',
          marginTop: -1,
        }}
      />
    </div>
  );
}

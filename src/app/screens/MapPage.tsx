import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import MapGL, { Marker, AttributionControl, type MapRef } from 'react-map-gl/mapbox';
import mapboxgl, { type LngLatBoundsLike } from 'mapbox-gl';
import Supercluster, { type PointFeature, type ClusterFeature } from 'supercluster';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Users, X, ArrowRight, ChevronDown, Locate } from 'lucide-react';
import { useTrips } from '@/hooks/useTrips';
import { useIdeas } from '@/hooks/useIdeas';
import { deriveTripStatus } from '@/lib/tripStatus';
import {
  MAPBOX_TOKEN,
  BRAND_STYLE_URL,
  MAP_TAB_CONFIG,
  applyStandardConfig,
  isStandardStyle,
  UPCOMING_COLOR,
  PLANNED_COLOR,
  COMPLETED_COLOR,
  TRIP_MARKER_COLOR,
  IDEA_MARKER_COLOR,
} from '@/lib/mapStyle';
import { getRegionalCameraFromBrowser } from '@/lib/timezoneRegion';
import { haptic } from '@/lib/haptics';
import type { Trip, Idea } from '@/types/database';

// Cached user location from a previous geolocation grant. We keep this in
// localStorage so repeat visits land the camera on the user's rough area
// instantly, without firing a permission prompt. We only write here after
// an explicit "my location" tap — never on silent lookups.
const LAST_LOCATION_KEY = 'pdi:last-user-location';
interface CachedLocation {
  longitude: number;
  latitude: number;
  timestamp: number; // epoch ms; we expire after 30 days
}
function readCachedLocation(): CachedLocation | null {
  try {
    const raw = localStorage.getItem(LAST_LOCATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedLocation;
    if (Date.now() - parsed.timestamp > 30 * 24 * 60 * 60 * 1000) return null;
    if (typeof parsed.longitude !== 'number' || typeof parsed.latitude !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}
function writeCachedLocation(longitude: number, latitude: number) {
  try {
    localStorage.setItem(
      LAST_LOCATION_KEY,
      JSON.stringify({ longitude, latitude, timestamp: Date.now() }),
    );
  } catch { /* localStorage may be disabled; silent fail is fine */ }
}

// ── Filter state ─────────────────────────────────────────────────────────────
interface FilterState {
  upcoming: boolean;
  inProgress: boolean;
  completed: boolean;
  wishlist: boolean;
}

const DEFAULT_FILTERS: FilterState = {
  upcoming: true,
  inProgress: true,
  completed: true,
  wishlist: false,
};

// Projection decision: the Map tab is always flat mercator. Rationale:
//   • On mobile, "where is my stuff" reads faster on a plane than a sphere.
//   • A globe adds atmosphere/fog rendering and forces the Mapbox Standard
//     style, which was the cause of the purple-triangle render artefacts.
//   • We still have a cinematic 3D globe in Memory Gallery (passport view)
//     for users who want that experience — it lives on its own screen where
//     the heavy style isn't fighting day-to-day navigation.
// If we ever miss the toggle, the previous implementation is in git history.

// ── Selected item union (for bottom sheet) ───────────────────────────────────
type SelectedItem =
  | { kind: 'trip'; data: Trip }
  | { kind: 'idea'; data: Idea };

// ── Supercluster point properties ────────────────────────────────────────────
// Each marker lands in supercluster as a GeoJSON point. We carry just enough
// identity on `properties` to re-associate back to the source Trip/Idea when
// rendering. Doing it this way (vs. threading the whole Trip through) keeps
// the supercluster index lean and serialisable.
interface MarkerProps {
  kind: 'trip' | 'idea';
  id: string;
}

type PointProps = MarkerProps;

// The narrow shape of the world-viewport we care about for clustering.
interface ViewportForClustering {
  bounds: [number, number, number, number]; // [west, south, east, north]
  zoom: number;
}

// ── Main component ──────────────────────────────────────────────────────────
export function MapPage() {
  const { data: trips = [], isLoading: tripsLoading } = useTrips();
  const { data: ideas = [], isLoading: ideasLoading } = useIdeas();
  const navigate = useNavigate();

  const mapRef = useRef<MapRef | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selected, setSelected] = useState<SelectedItem | null>(null);
  const [legendOpen, setLegendOpen] = useState(true);
  const [locating, setLocating] = useState(false);
  const [userLocation, setUserLocation] = useState<{ longitude: number; latitude: number } | null>(
    () => {
      const cached = readCachedLocation();
      return cached ? { longitude: cached.longitude, latitude: cached.latitude } : null;
    },
  );

  // Starting camera. We compute it once on mount, in priority order:
  //   1) a cached user location from a previous explicit "my location" tap
  //   2) a regional guess from the browser's IANA timezone
  //   3) the world (never reached because timezone always returns something)
  // This replaces the previous "whole world" default, which mobile users
  // correctly read as "you don't know where I am".
  //
  // When the user has visible trips, `fitAll` (below) overrides this on load
  // — but the initial view is what shows before tiles and coords arrive, so
  // it still needs to be a reasonable neighbourhood.
  const initialCamera = useMemo(() => {
    const cached = readCachedLocation();
    if (cached) {
      return { longitude: cached.longitude, latitude: cached.latitude, zoom: 5 };
    }
    const region = getRegionalCameraFromBrowser();
    return { longitude: region.longitude, latitude: region.latitude, zoom: region.zoom };
  }, []);

  // Re-trigger cluster re-computation on every camera move. We store the
  // viewport in state (instead of reading from the map imperatively) so the
  // memo below invalidates cleanly. Kept to one render per idle event.
  const [viewport, setViewport] = useState<ViewportForClustering | null>(null);

  const isLoading = tripsLoading || ideasLoading;

  // ── Filter → visible set ────────────────────────────────────────────────
  // Trips: keep only those with real coords and whose derived status matches
  // a currently-checked filter. Derived status is computed from dates in
  // local time so DB drift can't ghost a completed trip as "upcoming".
  const visibleTrips = useMemo(
    () =>
      trips.filter((t) => {
        if (t.latitude == null || t.longitude == null) return false;
        const s = deriveTripStatus(t);
        if (s === 'upcoming') return filters.upcoming;
        if (s === 'in-progress') return filters.inProgress;
        if (s === 'completed') return filters.completed;
        return true;
      }),
    [trips, filters.upcoming, filters.inProgress, filters.completed],
  );

  const visibleIdeas = useMemo(
    () => ideas.filter((i) => i.latitude != null && i.longitude != null && filters.wishlist),
    [ideas, filters.wishlist],
  );

  // Trips/ideas indexed by id for O(1) lookup inside the cluster renderer.
  const tripById = useMemo(
    () => new Map(visibleTrips.map((t) => [t.id, t])),
    [visibleTrips],
  );
  const ideaById = useMemo(
    () => new Map(visibleIdeas.map((i) => [i.id, i])),
    [visibleIdeas],
  );

  // ── Supercluster index ──────────────────────────────────────────────────
  // Rebuilds whenever the visible set changes. Radius/maxZoom picked to feel
  // good on phone-sized viewports: clusters dissolve around city-zoom levels.
  const supercluster = useMemo(() => {
    const points: PointFeature<PointProps>[] = [
      ...visibleTrips.map<PointFeature<PointProps>>((t) => ({
        type: 'Feature',
        properties: { kind: 'trip', id: t.id },
        geometry: { type: 'Point', coordinates: [t.longitude!, t.latitude!] },
      })),
      ...visibleIdeas.map<PointFeature<PointProps>>((i) => ({
        type: 'Feature',
        properties: { kind: 'idea', id: i.id },
        geometry: { type: 'Point', coordinates: [i.longitude!, i.latitude!] },
      })),
    ];
    const sc = new Supercluster<PointProps>({
      radius: 60, // px
      maxZoom: 14,
      minPoints: 2,
    });
    sc.load(points);
    return sc;
  }, [visibleTrips, visibleIdeas]);

  // ── Cluster output at the current viewport ──────────────────────────────
  const clusters = useMemo(() => {
    if (!viewport) return [];
    return supercluster.getClusters(viewport.bounds, Math.floor(viewport.zoom));
  }, [supercluster, viewport]);

  // ── Fit bounds to all visible points once on load ───────────────────────
  // Deliberately cheap: recomputed only when the visible set changes. On globe
  // projection we clamp minZoom so fitBounds never zooms so far out that the
  // earth becomes a dot.
  const fitAll = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const coords: [number, number][] = [
      ...visibleTrips.map<[number, number]>((t) => [t.longitude!, t.latitude!]),
      ...visibleIdeas.map<[number, number]>((i) => [i.longitude!, i.latitude!]),
    ];
    if (coords.length === 0) {
      // Nothing to fit to. Keep the user on their current regional view
      // rather than yanking the camera out to the world — feels like the map
      // "forgot" where we were. initialCamera is already set appropriately.
      return;
    }
    if (coords.length === 1) {
      map.easeTo({ center: coords[0], zoom: 7, duration: 800 });
      return;
    }
    const b = new mapboxgl.LngLatBounds(coords[0], coords[0]);
    coords.forEach((c) => b.extend(c));
    map.fitBounds(b as unknown as LngLatBoundsLike, {
      padding: { top: 80, bottom: 260, left: 40, right: 40 },
      maxZoom: 10,
      duration: 900,
    });
  }, [visibleTrips, visibleIdeas]);

  // ── "My location" button ────────────────────────────────────────────────
  // Deferred-permission strategy: we don't prompt on first load, only when
  // the user explicitly asks. On success we fly to the position and cache
  // it so their next visit lands here without a prompt.
  const handleLocateMe = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      return;
    }
    setLocating(true);
    haptic('tap');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { longitude, latitude } = pos.coords;
        setUserLocation({ longitude, latitude });
        writeCachedLocation(longitude, latitude);
        map.flyTo({
          center: [longitude, latitude],
          zoom: 10,
          speed: 1.6,
          essential: true,
        });
        setLocating(false);
        haptic('success');
      },
      () => {
        // Permission denied / timeout / position unavailable. Silent is fine
        // — the user hit a button and the camera didn't move; that's its own
        // signal. We could surface a toast later if it becomes confusing.
        setLocating(false);
      },
      {
        enableHighAccuracy: false, // faster + less battery; city-level is enough
        timeout: 8000,
        maximumAge: 5 * 60 * 1000, // accept a 5-minute-old fix
      },
    );
  }, []);

  // Fit whenever the visible set changes *after* first load. On first load
  // we wait for onLoad to fire (below) so the map has real dimensions.
  useEffect(() => {
    if (!mapRef.current) return;
    fitAll();
  }, [fitAll]);

  // ── Camera events → viewport state ──────────────────────────────────────
  // `onMoveEnd` fires once at the end of every interaction. We pull the bounds
  // + zoom off the map instance rather than trusting the event, because during
  // flyTo animations the event's viewState can be intermediate.
  const handleMoveEnd = useCallback(() => {
    const map = mapRef.current?.getMap();
    if (!map) return;
    const b = map.getBounds();
    if (!b) return;
    setViewport({
      bounds: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
      zoom: map.getZoom(),
    });
  }, []);

  // ── Cluster click → zoom in to its expansion zoom ───────────────────────
  const handleClusterClick = useCallback(
    (clusterId: number, lng: number, lat: number) => {
      const map = mapRef.current?.getMap();
      if (!map) return;
      const expansion = Math.min(
        supercluster.getClusterExpansionZoom(clusterId),
        16,
      );
      map.flyTo({
        center: [lng, lat],
        zoom: expansion,
        speed: 1.4,
        essential: true,
      });
    },
    [supercluster],
  );

  // ── Missing-token empty state ────────────────────────────────────────────
  if (!MAPBOX_TOKEN) {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8] p-8"
        style={{
          paddingBottom: 'calc(5rem + env(safe-area-inset-bottom) + 2rem)',
          paddingTop: 'calc(env(safe-area-inset-top) + 2rem)',
        }}
      >
        <div className="max-w-sm text-center space-y-3">
          <div className="text-5xl">🗺️</div>
          <h2 className="text-lg font-bold">Map needs a Mapbox token</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Add <code className="px-1 rounded bg-muted">VITE_MAPBOX_TOKEN</code>{' '}
            to your <code className="px-1 rounded bg-muted">.env</code> (locally)
            and to Cloudflare Pages env variables (prod). Free tier is fine for
            personal use.
          </p>
        </div>
      </div>
    );
  }

  // Full-bleed layout: the map is the background layer of the entire viewport.
  // The app's bottom nav (z-50 in AppLayout) sits on top as a floating blurred
  // glass bar — same visual language as Apple Maps / Google Maps / Airbnb.
  // Everything else on this screen (floating controls, bottom sheet) is
  // positioned relative to the viewport with its own safe-area padding so it
  // never sits under the notch or the nav bar.
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#EAF4FB] map-full-bleed">
      <MapGL
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        mapStyle={BRAND_STYLE_URL}
        initialViewState={initialCamera}
        projection={{ name: 'mercator' }}
        reuseMaps
        attributionControl={false}
        // Skip cross-fading tiles as they load. Old tiles vanish the moment
        // new ones arrive, which removes the ghosty "two maps at once"
        // feeling users read as jank on pan/zoom. We intentionally keep
        // `renderWorldCopies: true` (default) — turning it off exposed
        // Mapbox's sky background as purple "cuts" whenever the visible
        // area extended past one earth copy, which looked broken.
        fadeDuration={0}
        onLoad={() => {
          const map = mapRef.current?.getMap();
          if (!map) return;
          // Only Standard-family styles respond to basemap config. Our default
          // streets-v12 ignores these, so skip the no-op call entirely.
          if (isStandardStyle(BRAND_STYLE_URL)) {
            applyStandardConfig(map, MAP_TAB_CONFIG);
          }
          handleMoveEnd();
          fitAll();
        }}
        onMoveEnd={handleMoveEnd}
        onStyleData={() => {
          const map = mapRef.current?.getMap();
          if (!map) return;
          if (isStandardStyle(BRAND_STYLE_URL)) {
            applyStandardConfig(map, MAP_TAB_CONFIG);
          }
        }}
      >
        {/* Compact attribution in the corner so we stay Mapbox-TOS compliant */}
        {/* without a big ribbon. The wordmark logo is added automatically by */}
        {/* mapbox-gl and cannot be removed — we push it (and this) above the */}
        {/* nav bar via CSS in src/styles/index.css.                          */}
        <AttributionControl compact position="bottom-left" />

        {/* Pulsing dot at the user's last known location. Rendered only when */}
        {/* we have a cached or fresh fix — never implies a silent lookup.   */}
        {userLocation && (
          <Marker
            longitude={userLocation.longitude}
            latitude={userLocation.latitude}
            anchor="center"
          >
            <UserLocationDot />
          </Marker>
        )}

        {/* Markers — clusters first so individual points sit on top of their */}
        {/* cluster badges during animation. */}
        {clusters.map((f) => {
          const [lng, lat] = f.geometry.coordinates;
          const clusterProps = f.properties as Partial<ClusterFeature<PointProps>['properties']>;
          const isCluster = clusterProps.cluster === true;
          if (isCluster) {
            const count = clusterProps.point_count ?? 0;
            const clusterId = clusterProps.cluster_id as number;
            return (
              <Marker
                key={`cluster-${clusterId}`}
                longitude={lng}
                latitude={lat}
                anchor="center"
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  handleClusterClick(clusterId, lng, lat);
                }}
              >
                <ClusterBadge count={count} />
              </Marker>
            );
          }
          const props = f.properties as PointProps;
          if (props.kind === 'trip') {
            const trip = tripById.get(props.id);
            if (!trip) return null;
            return (
              <Marker
                key={`trip-${trip.id}`}
                longitude={lng}
                latitude={lat}
                anchor="bottom"
                onClick={(e) => {
                  e.originalEvent.stopPropagation();
                  setSelected({ kind: 'trip', data: trip });
                }}
              >
                <TripMarker trip={trip} />
              </Marker>
            );
          }
          const idea = ideaById.get(props.id);
          if (!idea) return null;
          return (
            <Marker
              key={`idea-${idea.id}`}
              longitude={lng}
              latitude={lat}
              anchor="bottom"
              onClick={(e) => {
                e.originalEvent.stopPropagation();
                setSelected({ kind: 'idea', data: idea });
              }}
            >
              <IdeaMarker idea={idea} />
            </Marker>
          );
        })}
      </MapGL>

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8] z-[5] pointer-events-none">
          <div className="text-center">
            <div className="text-5xl mb-4 animate-pulse">🗺️</div>
            <p className="text-muted-foreground">Loading your map...</p>
          </div>
        </div>
      )}

      {/* ── Floating top-left: locate-me ──                                  */}
      {/* Anchored below the notch via safe-area insets. Classic iOS glass     */}
      {/* pill — same visual language as the Legend on the opposite side.     */}
      <div
        className="absolute left-4 z-10"
        style={{ top: 'calc(env(safe-area-inset-top) + 1rem)' }}
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={handleLocateMe}
          disabled={locating}
          aria-label="Center on my location"
          className="flex items-center gap-2 bg-white/90 backdrop-blur-xl rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.12)] px-3.5 py-2 text-sm font-semibold disabled:opacity-60 border border-white/60"
        >
          <Locate
            className={`w-4 h-4 transition-all ${
              locating ? 'text-[#5BA8D9] animate-pulse' : 'text-foreground'
            }`}
            strokeWidth={2.5}
          />
          <span>{locating ? 'Locating…' : 'My Location'}</span>
        </motion.button>
      </div>

      {/* ── Legend (top-right) ── */}
      <Legend
        filters={filters}
        setFilters={setFilters}
        open={legendOpen}
        setOpen={setLegendOpen}
      />

      {/* ── Bottom sheet ──                                                 */}
      {/* Floats ABOVE the nav bar (nav is z-50; sheet at z-[60]). A tiny   */}
      {/* gap between sheet and nav keeps both as distinct floating layers  */}
      {/* — same pattern as Airbnb's listing card + tab bar combo.          */}
      <AnimatePresence>
        {selected && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.28 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="fixed inset-0 z-[55] bg-black pointer-events-auto"
            />
            <motion.div
              initial={{ y: '120%' }}
              animate={{ y: 0 }}
              exit={{ y: '120%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="fixed left-0 right-0 z-[60] bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.18)] overflow-hidden"
              style={{
                bottom: 'calc(5rem + env(safe-area-inset-bottom))',
                maxHeight: 'calc(100svh - 5rem - env(safe-area-inset-bottom) - env(safe-area-inset-top) - 2rem)',
              }}
            >
              {/* iOS-style grabber handle for the sheet. Visual affordance  */}
              {/* that this thing is dismissible by dragging/tapping away.   */}
              <div className="flex justify-center pt-2 pb-1">
                <div className="w-10 h-1 rounded-full bg-black/20" />
              </div>
              {selected.kind === 'trip' ? (
                <TripPanel
                  trip={selected.data}
                  onClose={() => setSelected(null)}
                  onNavigate={() => navigate(`/trips/${selected.data.id}`)}
                />
              ) : (
                <IdeaPanel
                  idea={selected.data}
                  onClose={() => setSelected(null)}
                  onNavigate={() => navigate('/ideas')}
                />
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── HTML markers ─────────────────────────────────────────────────────────────
// We keep the photo-in-circle look from the Leaflet version by rendering
// actual React nodes as markers. Mapbox GL positions the DOM for us; we just
// style it. This preserves brand identity that would be lost if we switched
// to symbol layers with pre-registered images.

function TripMarker({ trip }: { trip: Trip }) {
  const color = TRIP_MARKER_COLOR[deriveTripStatus(trip)] ?? UPCOMING_COLOR;
  return (
    <div className="relative flex flex-col items-center cursor-pointer select-none">
      <div
        className="w-[50px] h-[50px] rounded-full bg-white overflow-hidden shadow-[0_4px_14px_rgba(0,0,0,0.22)]"
        style={{ border: `3px solid ${color}` }}
      >
        {trip.image_url ? (
          <img
            src={trip.image_url}
            alt={trip.title}
            className="w-full h-full object-cover"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xl">🏔️</div>
        )}
      </div>
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '6px solid transparent',
          borderRight: '6px solid transparent',
          borderTop: `8px solid ${color}`,
          marginTop: -1,
        }}
      />
    </div>
  );
}

function IdeaMarker({ idea }: { idea: Idea }) {
  const color = IDEA_MARKER_COLOR[idea.status] ?? '#A78BFA';
  const flag = idea.country_code ? toFlag(idea.country_code) : '⭐';
  return (
    <div className="relative flex flex-col items-center cursor-pointer select-none">
      <div className="relative">
        <div
          className="w-[42px] h-[42px] rounded-full bg-white overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18)]"
          style={{ border: `2.5px dashed ${color}` }}
        >
          {idea.image_url ? (
            <img
              src={idea.image_url}
              alt={idea.title}
              className="w-full h-full object-cover"
              draggable={false}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-lg">
              {flag}
            </div>
          )}
        </div>
        <div
          className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center text-[7px] leading-none"
          style={{ background: color, border: '2px solid white' }}
        >
          ⭐
        </div>
      </div>
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: `7px solid ${color}`,
          marginTop: -1,
        }}
      />
    </div>
  );
}

// Classic "you are here" blue dot with a subtle pulse ring — the look every
// maps app has conditioned users to recognise. Position is driven by the
// Marker wrapper, so this just renders the aesthetic.
function UserLocationDot() {
  return (
    <div className="relative w-5 h-5 select-none" aria-hidden>
      <motion.div
        className="absolute inset-0 rounded-full bg-[#5BA8D9]"
        initial={{ scale: 1, opacity: 0.55 }}
        animate={{ scale: 2.4, opacity: 0 }}
        transition={{ duration: 1.8, ease: 'easeOut', repeat: Infinity }}
      />
      <div
        className="absolute inset-0 rounded-full bg-[#5BA8D9]"
        style={{ boxShadow: '0 0 0 3px rgba(255,255,255,0.9), 0 2px 6px rgba(91,168,217,0.55)' }}
      />
    </div>
  );
}

function ClusterBadge({ count }: { count: number }) {
  // Size tiers — subtle but readable at a glance. The badge colour always
  // skews toward the "upcoming" blue because that's the most common trip
  // state we cluster over; we could ramp colour by dominant kind later.
  const size = count < 5 ? 40 : count < 20 ? 48 : 56;
  return (
    <div
      className="rounded-full flex items-center justify-center text-white font-bold cursor-pointer select-none"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 30%, ${UPCOMING_COLOR}, #3F82B8)`,
        boxShadow: '0 4px 16px rgba(63,130,184,0.45)',
        fontSize: count < 10 ? 15 : count < 100 ? 14 : 12,
      }}
    >
      {count}
    </div>
  );
}

// ── Legend ──────────────────────────────────────────────────────────────────
function Legend({
  filters,
  setFilters,
  open,
  setOpen,
}: {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  open: boolean;
  setOpen: (o: boolean | ((p: boolean) => boolean)) => void;
}) {
  const items: {
    key: keyof FilterState;
    label: string;
    color: string;
    dashed: boolean;
    group: 'Trips' | 'Ideas';
  }[] = [
    { key: 'upcoming', label: 'Upcoming', color: UPCOMING_COLOR, dashed: false, group: 'Trips' },
    { key: 'inProgress', label: 'In Progress', color: PLANNED_COLOR, dashed: false, group: 'Trips' },
    { key: 'completed', label: 'Completed', color: COMPLETED_COLOR, dashed: false, group: 'Trips' },
    { key: 'wishlist', label: 'Dream List', color: IDEA_MARKER_COLOR.wishlist, dashed: true, group: 'Ideas' },
  ];

  const activeCount = useMemo(
    () => Object.values(filters).filter(Boolean).length,
    [filters],
  );

  return (
    <div
      className="absolute right-4 z-10"
      style={{ top: 'calc(env(safe-area-inset-top) + 1rem)' }}
    >
      <motion.div
        layout
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ layout: { duration: 0.25, ease: 'easeOut' } }}
        className="bg-white/90 backdrop-blur-xl rounded-2xl shadow-[0_4px_16px_rgba(0,0,0,0.12)] overflow-hidden border border-white/60"
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Collapse legend' : 'Expand legend'}
          className="w-full flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold hover:bg-black/[0.03] transition-colors"
        >
          <span className="text-base leading-none">🧭</span>
          <span className="flex-1 text-left tracking-wide">Legend</span>
          {!open && (
            <span className="text-[10px] font-bold tabular-nums text-muted-foreground bg-muted/60 rounded-full px-2 py-0.5">
              {activeCount}
            </span>
          )}
          <motion.span
            animate={{ rotate: open ? 0 : -90 }}
            transition={{ duration: 0.2 }}
            className="text-muted-foreground"
          >
            <ChevronDown className="w-4 h-4" strokeWidth={2.5} />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="legend-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="overflow-hidden"
            >
              <div className="px-3.5 pb-3 pt-0.5 flex flex-col gap-1 min-w-[170px]">
                {(['Trips', 'Ideas'] as const).map((group) => (
                  <div key={group}>
                    <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1.5 mt-1">
                      {group === 'Ideas' ? '⭐ ' : '📍 '}
                      {group}
                    </p>
                    {items
                      .filter((f) => f.group === group)
                      .map(({ key, label, color, dashed }) => (
                        <button
                          key={key}
                          onClick={() => setFilters((f) => ({ ...f, [key]: !f[key] }))}
                          className="w-full flex items-center gap-2.5 py-1.5 text-sm font-medium transition-opacity hover:opacity-80"
                          style={{ opacity: filters[key] ? 1 : 0.38 }}
                        >
                          <div
                            className="w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 transition-all"
                            style={
                              filters[key]
                                ? { background: color, border: `2px solid ${color}` }
                                : { background: 'white', border: '2px solid #e2e8f0' }
                            }
                          >
                            {filters[key] && (
                              <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                                <path
                                  d="M2 6l3 3 5-5"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            )}
                          </div>
                          <span>{label}</span>
                          <div
                            className="w-3 h-3 rounded-full ml-auto flex-shrink-0"
                            style={{
                              border: `2px ${dashed ? 'dashed' : 'solid'} ${color}`,
                              background: 'white',
                            }}
                          />
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

// ── Bottom-sheet panels ──────────────────────────────────────────────────────
// Intentionally identical to the Leaflet version's panels — the migration
// should be invisible to users beyond "map looks better".

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'No dates set';
  const fmt = (d: string) =>
    new Date(d + 'T00:00:00').toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  return end ? `${fmt(start)} – ${fmt(end)}` : fmt(start);
}

function toFlag(code: string | null): string {
  if (!code || code.length !== 2) return '🌍';
  return code
    .toUpperCase()
    .split('')
    .map((c) => String.fromCodePoint(0x1f1e0 - 65 + c.charCodeAt(0)))
    .join('');
}

function TripPanel({
  trip,
  onClose,
  onNavigate,
}: {
  trip: Trip;
  onClose: () => void;
  onNavigate: () => void;
}) {
  return (
    <>
      <div className="relative h-48">
        {trip.image_url ? (
          <img src={trip.image_url} alt={trip.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center text-6xl">
            🏔️
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="absolute top-4 left-4">
          {(() => {
            const derived = deriveTripStatus(trip);
            return (
              <span
                className="px-2.5 py-1 rounded-full text-white text-xs font-bold"
                style={{ background: TRIP_MARKER_COLOR[derived] }}
              >
                {derived.charAt(0).toUpperCase() + derived.slice(1).replace('-', ' ')}
              </span>
            );
          })()}
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h2 className="text-xl font-bold text-white drop-shadow">{trip.title}</h2>
        </div>
      </div>
      <div className="p-4 space-y-2.5">
        {trip.location && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
            <span>{trip.location}</span>
          </div>
        )}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4 text-primary flex-shrink-0" />
          <span>{formatDateRange(trip.start_date, trip.end_date)}</span>
        </div>
        {trip.people.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="w-4 h-4 text-primary flex-shrink-0" />
            <span>{trip.people.join(', ')}</span>
          </div>
        )}
        <button
          onClick={onNavigate}
          className="w-full mt-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold shadow-md"
        >
          Open Trip Details <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}

function IdeaPanel({
  idea,
  onClose,
  onNavigate,
}: {
  idea: Idea;
  onClose: () => void;
  onNavigate: () => void;
}) {
  const mapsUrl =
    idea.latitude && idea.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${idea.latitude},${idea.longitude}`
      : idea.location
      ? `https://maps.google.com/?q=${encodeURIComponent(idea.location)}`
      : null;

  return (
    <>
      <div className="relative h-44">
        {idea.image_url ? (
          <img src={idea.image_url} alt={idea.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-violet-100 to-amber-100 flex items-center justify-center text-6xl">
            {toFlag(idea.country_code)}
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="absolute top-4 left-4 flex gap-2">
          <span
            className="px-2.5 py-1 rounded-full text-white text-xs font-bold"
            style={{ background: IDEA_MARKER_COLOR[idea.status] }}
          >
            ⭐ {idea.status.charAt(0).toUpperCase() + idea.status.slice(1)}
          </span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-4">
          <h2 className="text-xl font-bold text-white drop-shadow">{idea.title}</h2>
        </div>
      </div>
      <div className="p-4 space-y-2.5">
        {idea.location && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin
              className="w-4 h-4 flex-shrink-0"
              style={{ color: IDEA_MARKER_COLOR[idea.status] }}
            />
            <span>{idea.location}</span>
            {idea.country_code && <span className="ml-auto">{toFlag(idea.country_code)}</span>}
          </div>
        )}
        {idea.description && (
          <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
            {idea.description}
          </p>
        )}
        <div className="flex gap-2">
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl border border-border text-sm font-semibold hover:bg-muted/30"
            >
              <MapPin className="w-4 h-4" /> Directions
            </a>
          )}
          <button
            onClick={onNavigate}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-white font-semibold"
            style={{
              background: `linear-gradient(135deg, ${IDEA_MARKER_COLOR.wishlist}, ${IDEA_MARKER_COLOR.planned})`,
            }}
          >
            View Ideas <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );
}

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Calendar, MapPin, Search, Upload } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { TripFormDialog } from '../components/TripFormDialog';
import { ImportTripsDialog } from '../components/ImportTripsDialog';
import { useTrips } from '@/hooks/useTrips';
import { deriveTripStatus } from '@/lib/tripStatus';
import type { Trip } from '@/types/database';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'No date set';
  const s = new Date(start + 'T00:00:00');
  const startStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (!end) return startStr;
  const e = new Date(end + 'T00:00:00');
  const endStr = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startStr} – ${endStr}`;
}

const STATUS_FILTERS = ['All', 'Upcoming', 'In Progress', 'Completed'] as const;
type Filter = typeof STATUS_FILTERS[number];

function statusMatch(tripStatus: string, filter: Filter): boolean {
  if (filter === 'All') return true;
  if (filter === 'Upcoming') return tripStatus === 'upcoming';
  if (filter === 'In Progress') return tripStatus === 'in-progress';
  if (filter === 'Completed') return tripStatus === 'completed';
  return true;
}

// ── Year grouping helpers ─────────────────────────────────────────────────────
// Special sentinel keys so "Upcoming" pins to the top and "Undated" sinks to the bottom.
const KEY_UPCOMING = 'upcoming' as const;
const KEY_UNDATED = 'undated' as const;
type GroupKey = typeof KEY_UPCOMING | typeof KEY_UNDATED | number;

interface TripGroup {
  key: GroupKey;
  label: string;
  eyebrow: string;
  emoji: string;
  trips: Trip[];
}

function tripAnchorDate(t: Trip): Date | null {
  // Prefer end_date for past-trip bucketing so a Dec 29 → Jan 3 trip lands in
  // the year it "ended"; fall back to start_date; else null (undated).
  const s = t.end_date ?? t.start_date;
  return s ? new Date(s + 'T00:00:00') : null;
}

function tripSortTs(t: Trip): number {
  const d = tripAnchorDate(t);
  return d ? d.getTime() : 0;
}

function groupTripsByYear(trips: Trip[]): TripGroup[] {
  const currentYear = new Date().getFullYear();
  const upcoming: Trip[] = [];
  const undated: Trip[] = [];
  const byYear = new Map<number, Trip[]>();

  for (const t of trips) {
    const anchor = tripAnchorDate(t);
    if (!anchor) {
      undated.push(t);
      continue;
    }
    // Derived status is the source of truth — relying on the DB column caused
    // old imports (with stale `status='upcoming'`) to sit in the wrong bucket.
    const derived = deriveTripStatus(t);
    if (derived === 'upcoming' || derived === 'in-progress') {
      upcoming.push(t);
    } else {
      const year = anchor.getFullYear();
      const list = byYear.get(year) ?? [];
      list.push(t);
      byYear.set(year, list);
    }
  }

  // Upcoming: soonest first (next trip on top).
  upcoming.sort((a, b) => tripSortTs(a) - tripSortTs(b));
  // Past years: most recent trip within each year first.
  for (const list of byYear.values()) list.sort((a, b) => tripSortTs(b) - tripSortTs(a));

  const groups: TripGroup[] = [];
  if (upcoming.length) {
    groups.push({
      key: KEY_UPCOMING,
      label: 'Upcoming',
      eyebrow: 'On the horizon',
      emoji: '🧭',
      trips: upcoming,
    });
  }
  const years = [...byYear.keys()].sort((a, b) => b - a);
  for (const y of years) {
    groups.push({
      key: y,
      label: String(y),
      eyebrow: y === currentYear ? 'This year' : 'Memories',
      emoji: '🏕️',
      trips: byYear.get(y)!,
    });
  }
  if (undated.length) {
    groups.push({
      key: KEY_UNDATED,
      label: 'No dates set',
      eyebrow: 'Tap to add a date',
      emoji: '📌',
      trips: undated,
    });
  }
  return groups;
}

function countNights(t: Trip): number {
  if (!t.start_date || !t.end_date) return 0;
  const s = new Date(t.start_date + 'T00:00:00').getTime();
  const e = new Date(t.end_date + 'T00:00:00').getTime();
  return Math.max(0, Math.round((e - s) / 86_400_000));
}

function groupStats(g: TripGroup): string {
  const n = g.trips.length;
  const nights = g.trips.reduce((acc, t) => acc + countNights(t), 0);
  const tripWord = `${n} trip${n === 1 ? '' : 's'}`;
  if (nights <= 0) return tripWord;
  return `${tripWord} · ${nights} night${nights === 1 ? '' : 's'}`;
}

export function TripsListPage() {
  const { data: trips, isLoading } = useTrips();
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [filter, setFilter] = useState<Filter>('All');
  const [search, setSearch] = useState('');

  const groups = useMemo(() => {
    const filtered = (trips ?? []).filter(t => {
      const matchesFilter = statusMatch(t.status, filter);
      const q = search.trim().toLowerCase();
      const matchesSearch = !q || t.title.toLowerCase().includes(q) || (t.location ?? '').toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
    return groupTripsByYear(filtered);
  }, [trips, filter, search]);

  const totalVisible = groups.reduce((acc, g) => acc + g.trips.length, 0);

  return (
    <div className="min-h-screen">
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-border/50 safe-top"
      >
        <div className="max-w-7xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-extrabold flex items-center gap-2">
              <span className="text-2xl">🧭</span> Your Trips
            </h1>
            <div className="flex items-center gap-2">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={() => setShowImport(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-border bg-white hover:border-primary/40 text-sm font-semibold transition-all"
                title="Import from Tripit or email"
              >
                <Upload className="w-4 h-4" /> Import
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }}
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-br from-[#D94F32] to-[#F4A261] text-white text-sm font-bold campfire-glow hover:brightness-105 transition-all"
              >
                <Plus className="w-4 h-4" strokeWidth={2.8} /> New Trip
              </motion.button>
            </div>
          </div>
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#D88138]" />
            <input
              type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search trips..."
              className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white/90 border border-[#F4A261]/30 focus:outline-none focus:ring-2 focus:ring-[#F4A261]/30 focus:border-[#F4A261]/50 transition-all"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {STATUS_FILTERS.map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
                  filter === f ? 'bg-gradient-to-br from-[#2F8F6E] to-[#7BC9B3] text-white shadow-sm' : 'bg-white/70 hover:bg-white ring-1 ring-border'
                }`}
              >{f}</button>
            ))}
          </div>
        </div>
      </motion.header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1,2,3].map(i => (
              <div key={i} className="bg-white rounded-3xl overflow-hidden sticker animate-pulse">
                <div className="h-48 bg-muted" />
                <div className="p-5 space-y-3">
                  <div className="h-5 bg-muted rounded-lg w-3/4" />
                  <div className="h-4 bg-muted rounded-lg w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : totalVisible === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            className="relative bg-gradient-to-br from-white via-[#FFF9F0] to-[#FDEDD7] rounded-3xl p-12 text-center sticker overflow-hidden"
          >
            <div className="absolute -top-8 -right-8 text-[9rem] opacity-[0.07] select-none pointer-events-none">🏕️</div>
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-2xl font-extrabold mb-2">No trips yet</h3>
            <p className="text-muted-foreground mb-6">Start planning your next adventure!</p>
            <button onClick={() => setShowForm(true)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-br from-[#D94F32] to-[#F4A261] text-white font-bold campfire-glow hover:brightness-105 transition-all"
            >
              <Plus className="w-5 h-5" strokeWidth={2.8} /> Create Your First Trip
            </button>
          </motion.div>
        ) : (
          <div className="space-y-10">
            {groups.map((group, gi) => (
              <motion.section
                key={group.key}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: gi * 0.04 }}
              >
                <div className="sticky top-[170px] z-10 flex items-baseline justify-between gap-3 mb-5 pb-2 border-b border-[#F4A261]/25 backdrop-blur-sm bg-background/40">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="text-2xl leading-none">{group.emoji}</span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#D88138]">{group.eyebrow}</p>
                      <h2 className="text-2xl font-extrabold tracking-tight truncate">{group.label}</h2>
                    </div>
                  </div>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-muted-foreground">
                    {groupStats(group)}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {group.trips.map((trip, i) => (
                    <Link key={trip.id} to={`/trips/${trip.id}`}>
                      <motion.div
                        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.04 + i * 0.04 }}
                        whileHover={{ y: -6 }}
                        className="bg-white rounded-3xl overflow-hidden sticker hover:sticker-lg transition-all cursor-pointer group ring-1 ring-black/[0.04]"
                      >
                        <div className="relative h-48 overflow-hidden">
                          <ImageWithFallback
                            src={trip.image_url || ''}
                            alt={trip.title}
                            fallbackEmoji="🏕️"
                            fallbackLabel={trip.location || 'Adventure'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1A2E2A]/70 via-[#1A2E2A]/10 to-transparent" />
                          {(() => {
                            const derived = deriveTripStatus(trip);
                            return (
                              <span
                                className={`absolute top-4 right-4 px-3 py-1.5 rounded-full text-xs font-bold ring-1 ${
                                  derived === 'upcoming'
                                    ? 'bg-[#E3F2FB] text-[#2B6B99] ring-[#5BA8D9]/30'
                                    : derived === 'in-progress'
                                      ? 'bg-[#FDEDD7] text-[#A84F10] ring-[#F4A261]/40'
                                      : 'bg-[#DDF3E8] text-[#1F6B53] ring-[#2F8F6E]/30'
                                }`}
                              >
                                {derived === 'in-progress' ? '🔥 In Progress' : derived === 'completed' ? '🏕️ Completed' : '🧭 Upcoming'}
                              </span>
                            );
                          })()}
                          <div className="absolute bottom-4 left-4 right-4">
                            <h3 className="text-lg font-extrabold text-white drop-shadow-md leading-tight">{trip.title}</h3>
                          </div>
                        </div>
                        <div className="p-5 space-y-2">
                          <div className="flex items-center gap-2 text-sm">
                            <div className="w-7 h-7 rounded-lg bg-[#5BA8D9]/12 flex items-center justify-center">
                              <Calendar className="w-3.5 h-3.5 text-[#3F82B8]" strokeWidth={2.5} />
                            </div>
                            <span className="font-semibold text-foreground">{formatDateRange(trip.start_date, trip.end_date)}</span>
                          </div>
                          {trip.location && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <MapPin className="w-3.5 h-3.5 text-[#D88138]" strokeWidth={2.5} />
                              <span className="truncate">{trip.location}</span>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    </Link>
                  ))}
                </div>
              </motion.section>
            ))}
          </div>
        )}
      </div>

      <TripFormDialog open={showForm} onClose={() => setShowForm(false)} />
      <ImportTripsDialog open={showImport} onClose={() => setShowImport(false)} />
    </div>
  );
}

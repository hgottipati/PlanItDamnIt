import { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { Search, Plus, Circle, ChevronRight, Calendar, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { TripFormDialog } from '../components/TripFormDialog';
import { useTrips } from '@/hooks/useTrips';
import { useAllUpcomingTasks } from '@/hooks/useTasks';
import { useAuth } from '@/lib/AuthProvider';
import { deriveTripStatus } from '@/lib/tripStatus';
import type { Trip } from '@/types/database';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'No date set';
  const s = new Date(start + 'T00:00:00');
  const startStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (!end) return startStr;
  const e = new Date(end + 'T00:00:00');
  const endStr = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startStr}-${endStr}`;
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysUntil(ymd: string | null): number | null {
  if (!ymd) return null;
  const start = new Date(ymd + 'T00:00:00');
  const today = startOfToday();
  return Math.round((start.getTime() - today.getTime()) / 86400000);
}

/** Pick the most relevant trip for the hero: in-progress first, then soonest upcoming. */
function pickHeroTrip(trips: Trip[]): Trip | null {
  // Use derived (date-based) status so stale DB rows don't resurrect past trips.
  const withDerived = trips.map(t => ({ t, d: deriveTripStatus(t) }));
  const inProgress = withDerived.find(({ d }) => d === 'in-progress');
  if (inProgress) return inProgress.t;
  const upcoming = withDerived
    .filter(({ d, t }) => d === 'upcoming' && t.start_date)
    .sort((a, b) => (a.t.start_date ?? '').localeCompare(b.t.start_date ?? ''));
  return upcoming[0]?.t ?? null;
}

function heroCountdownCopy(trip: Trip, derived: ReturnType<typeof deriveTripStatus>): { eyebrow: string; headline: string } {
  if (derived === 'in-progress') {
    return { eyebrow: 'Happening now', headline: 'You\'re on the trail' };
  }
  if (derived === 'completed') {
    return { eyebrow: 'Last trip', headline: 'Revisit the memories' };
  }
  const d = daysUntil(trip.start_date);
  if (d == null) return { eyebrow: 'Up next', headline: 'Set the dates to start the countdown' };
  // Only `d === 0` is actually "today"; `d < 0` means the data drifted (stale
  // DB row, etc.) and we should not claim the trip starts now.
  if (d === 0) return { eyebrow: 'Starts today', headline: 'Pack the bags — you\'re off' };
  if (d === 1) return { eyebrow: 'Up next', headline: 'Tomorrow\'s the day' };
  if (d <= 7) return { eyebrow: 'Up next', headline: `${d} days to go` };
  if (d <= 30) return { eyebrow: 'Coming up', headline: `${d} days out` };
  return { eyebrow: 'On the horizon', headline: `${d} days to go` };
}

const STATUS_PILL: Record<string, { label: string; emoji: string; className: string }> = {
  upcoming:     { label: 'Upcoming',    emoji: '🧭', className: 'bg-[#E3F2FB] text-[#2B6B99] ring-1 ring-[#5BA8D9]/30' },
  'in-progress':{ label: 'In Progress', emoji: '🔥', className: 'bg-[#FDEDD7] text-[#A84F10] ring-1 ring-[#F4A261]/40' },
  completed:    { label: 'Completed',   emoji: '🏕️', className: 'bg-[#DDF3E8] text-[#1F6B53] ring-1 ring-[#2F8F6E]/30' },
};

function StatusPill({ status }: { status: string }) {
  const s = STATUS_PILL[status] ?? STATUS_PILL.upcoming;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${s.className}`}>
      <span className="text-sm leading-none">{s.emoji}</span>
      {s.label}
    </span>
  );
}

export function HomeDashboard() {
  const { profile, user } = useAuth();
  const { data: trips, isLoading: tripsLoading } = useTrips();
  const { data: upcomingTasks } = useAllUpcomingTasks();
  const [searchQuery, setSearchQuery] = useState('');
  const [showTripForm, setShowTripForm] = useState(false);

  const displayName = profile?.display_name || user?.user_metadata?.full_name || null;
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;
  const headerTitle = displayName ? `${displayName}'s Travels` : 'My Travels';

  const filteredTrips = trips?.filter(trip => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return trip.title.toLowerCase().includes(q) || trip.location?.toLowerCase().includes(q);
  }) ?? [];

  const upcomingTrips = filteredTrips.filter(t => deriveTripStatus(t) !== 'completed');
  const recentMemories = filteredTrips.filter(t => deriveTripStatus(t) === 'completed').slice(0, 5);

  // Hero uses the unfiltered list so searching doesn't pull the rug on context.
  const heroTrip = useMemo(() => pickHeroTrip(trips ?? []), [trips]);

  return (
    <div className="min-h-screen">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-border/50 safe-top"
      >
        <div className="max-w-7xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, -6, 6, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="text-3xl drop-shadow-sm"
              >
                🌲
              </motion.div>
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] uppercase">
                  <span className="gradient-text">PlanItDamnIt</span>
                </p>
                <h1 className="text-2xl font-bold tracking-tight leading-tight">{headerTitle}</h1>
              </div>
            </div>
            <Link
              to="/me"
              aria-label="Profile & settings"
              className="rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4A261]/50"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName ?? 'Your profile'}
                  className="w-11 h-11 rounded-full shadow-sm object-cover hover:ring-2 hover:ring-[#F4A261]/40 transition-all"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center text-white shadow-sm font-bold hover:ring-2 hover:ring-[#F4A261]/40 transition-all">
                  {displayName ? displayName.charAt(0).toUpperCase() : '?'}
                </div>
              )}
            </Link>
          </div>

          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#D88138]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trips, places, notes…"
              className="w-full pl-14 pr-6 py-3.5 rounded-2xl bg-white/90 border border-[#F4A261]/30 focus:outline-none focus:ring-2 focus:ring-[#F4A261]/30 focus:border-[#F4A261]/50 transition-all placeholder:text-muted-foreground/60"
            />
          </div>
        </div>
      </motion.header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Hero: next-up trip (or CTA if none). Replaces the old quick-actions grid —
            modern dashboards (Airbnb Trips, Hopper) lead with a single, information-rich card. */}
        {!tripsLoading && heroTrip && (
          <NextUpHero trip={heroTrip} />
        )}
        {!tripsLoading && !heroTrip && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => setShowTripForm(true)}
            className="group relative w-full mb-10 overflow-hidden rounded-3xl p-8 text-left bg-gradient-to-br from-[#FFF3E0] via-[#FFF9F0] to-[#E8F4EC] ring-1 ring-[#F4A261]/25 sticker hover:sticker-lg transition-all"
          >
            <div className="absolute -bottom-10 -right-6 text-[11rem] opacity-[0.08] select-none pointer-events-none">🏕️</div>
            <div className="relative flex items-center gap-5">
              <motion.div
                animate={{ rotate: [0, -4, 4, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="text-5xl drop-shadow-sm"
              >
                🧭
              </motion.div>
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-[#D88138] mb-1">Let's plan something</p>
                <h2 className="text-2xl font-extrabold leading-tight mb-1">Where to next?</h2>
                <p className="text-sm text-muted-foreground">Start a trip and we'll handle the countdown, map, and tasks.</p>
              </div>
              <span className="shrink-0 inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D94F32] to-[#F4A261] text-white campfire-glow group-hover:brightness-105 transition-all">
                <Plus className="w-5 h-5" strokeWidth={2.8} />
              </span>
            </div>
          </motion.button>
        )}

        {/* Upcoming Plans */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="text-2xl font-extrabold flex items-center gap-2">
              <span className="text-2xl">🧭</span>
              Upcoming Plans
            </h2>
            <Link
              to="/trips"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold text-[#1F6B53] hover:bg-[#2F8F6E]/10 transition-colors"
            >
              See all
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.5} />
            </Link>
          </div>

          {tripsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[1, 2, 3].map(i => (
                <div key={i} className="bg-white rounded-3xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.08)] animate-pulse">
                  <div className="h-52 bg-muted"></div>
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-muted rounded-lg w-3/4"></div>
                    <div className="h-4 bg-muted rounded-lg w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : upcomingTrips.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="relative bg-gradient-to-br from-white via-[#FFF9F0] to-[#FDEDD7] rounded-3xl p-12 sticker text-center overflow-hidden"
            >
              <div className="absolute -top-8 -right-8 text-[9rem] opacity-[0.07] select-none pointer-events-none">🏕️</div>
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className="text-6xl mb-4"
              >
                🗺️
              </motion.div>
              <h3 className="text-2xl font-extrabold mb-2">No trips yet</h3>
              <p className="text-muted-foreground mb-6">Where's the next adventure taking you?</p>
              <button
                onClick={() => setShowTripForm(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-br from-[#D94F32] to-[#F4A261] text-white font-bold campfire-glow hover:brightness-105 transition-all"
              >
                <Plus className="w-5 h-5" strokeWidth={2.8} />
                Plan your first trip
              </button>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {upcomingTrips.map((trip, index) => (
                <Link key={trip.id} to={`/trips/${trip.id}`}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
                    whileHover={{ y: -6, transition: { duration: 0.2 } }}
                    className="bg-white rounded-3xl overflow-hidden sticker hover:sticker-lg transition-all cursor-pointer group ring-1 ring-black/[0.04]"
                  >
                    <div className="relative h-52 overflow-hidden">
                      <ImageWithFallback
                        src={trip.image_url || ''}
                        alt={trip.title}
                        fallbackEmoji="🗺️"
                        fallbackLabel="Add a cover photo"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A2E2A]/70 via-[#1A2E2A]/10 to-transparent"></div>
                      <div className="absolute top-4 right-4">
                        <StatusPill status={deriveTripStatus(trip)} />
                      </div>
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
                          <span className="text-base">📍</span>
                          <span className="truncate">{trip.location}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </Link>
              ))}
            </div>
          )}
        </motion.section>

        {/* Upcoming Tasks */}
        {upcomingTasks && upcomingTasks.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mb-12"
          >
            <div className="flex items-baseline gap-3 mb-6">
              <h2 className="text-2xl font-extrabold flex items-center gap-2">
                <span className="text-2xl">✅</span>
                Upcoming Tasks
              </h2>
            </div>
            <div className="bg-white rounded-3xl p-1.5 sticker ring-1 ring-black/[0.04]">
              <div className="divide-y divide-[#F4A261]/15">
                {upcomingTasks.map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 + index * 0.05 }}
                    className="flex items-center gap-3 p-4 hover:bg-[#FDEDD7]/30 transition-colors cursor-pointer group first:rounded-t-3xl last:rounded-b-3xl"
                  >
                    <div className="flex items-center justify-center w-9 h-9 flex-shrink-0 rounded-xl bg-[#F4A261]/10">
                      <Circle className="w-4.5 h-4.5 text-[#D88138]" strokeWidth={2.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-foreground font-semibold">{task.title}</p>
                      {task.trips && (
                        <p className="text-xs text-muted-foreground mt-0.5">🧭 {task.trips.title}</p>
                      )}
                    </div>
                    {task.due_date && (
                      <span className="text-xs font-bold tabular-nums px-2.5 py-1 rounded-full bg-[#F4A261]/15 text-[#A84F10]">
                        {new Date(task.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.section>
        )}

        {/* Completed Trips */}
        {recentMemories.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="text-2xl font-extrabold flex items-center gap-2">
                <span className="text-2xl">🏕️</span>
                Past Adventures
              </h2>
            </div>
            <div className="flex gap-5 overflow-x-auto pb-4 -mx-6 px-6 scrollbar-hide">
              {recentMemories.map((trip, index) => (
                <Link key={trip.id} to={`/trips/${trip.id}`}>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: 0.3 + index * 0.06 }}
                    whileHover={{ y: -4 }}
                    className="flex-shrink-0 w-56 cursor-pointer group"
                  >
                    <div className="relative rounded-3xl overflow-hidden mb-3 sticker group-hover:sticker-lg transition-shadow ring-1 ring-black/[0.04]">
                      <ImageWithFallback
                        src={trip.image_url || ''}
                        alt={trip.title}
                        fallbackEmoji="🏕️"
                        fallbackLabel={trip.location || 'Adventure'}
                        className="w-56 h-56 object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1A2E2A]/60 via-transparent to-transparent"></div>
                      <div className="absolute top-3 left-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-sm text-[10px] font-black uppercase tracking-wider text-[#1F6B53]">
                          🏕️ Memory
                        </span>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3">
                        <p className="text-white font-bold text-sm drop-shadow-lg truncate">{trip.location || trip.title}</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-foreground group-hover:text-[#E76F51] transition-colors">{trip.title}</p>
                  </motion.div>
                </Link>
              ))}
            </div>
          </motion.section>
        )}
      </div>

      {/* Floating "+" — primary action, anchored above the bottom nav. */}
      <motion.button
        initial={{ opacity: 0, scale: 0.6, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 400, damping: 22, delay: 0.2 }}
        whileHover={{ scale: 1.06, y: -2 }}
        whileTap={{ scale: 0.94 }}
        onClick={() => setShowTripForm(true)}
        aria-label="Plan a new trip"
        // Nav bar is 5rem tall + the device's safe-area-inset-bottom
        // (iPhone home indicator ≈ 34pt). The old hard-coded 96px clipped
        // the FAB on any device with a home indicator; this keeps the
        // button floating a comfortable 1rem above the nav on every phone.
        className="fixed right-5 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-[#D94F32] to-[#F4A261] text-white campfire-glow flex items-center justify-center"
        style={{ bottom: 'calc(5rem + env(safe-area-inset-bottom) + 1rem)' }}
      >
        <Plus className="w-6 h-6" strokeWidth={2.8} />
      </motion.button>

      <TripFormDialog open={showTripForm} onClose={() => setShowTripForm(false)} />
    </div>
  );
}

// ── Hero: "Next up" trip ────────────────────────────────────────────────────
// A single cinematic card that replaces the old 4-up quick-actions grid.
// Based on Airbnb Trips / Hopper dashboard patterns: one emotional anchor with
// a live countdown, the trip image as backdrop, and a direct-open CTA.
function NextUpHero({ trip }: { trip: Trip }) {
  const derived = deriveTripStatus(trip);
  const { eyebrow, headline } = heroCountdownCopy(trip, derived);
  const daysLabel = (() => {
    if (derived === 'in-progress') return 'Now';
    if (derived === 'completed') return 'Done';
    const d = daysUntil(trip.start_date);
    if (d == null) return '—';
    if (d === 0) return 'Today';
    return `${d}`;
  })();
  const daysUnit = (() => {
    if (derived === 'in-progress' || derived === 'completed') return null;
    if (daysLabel === 'Today' || daysLabel === '—') return null;
    return Number(daysLabel) === 1 ? 'day' : 'days';
  })();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="mb-10"
    >
      <Link to={`/trips/${trip.id}`} className="block group">
        <div className="relative overflow-hidden rounded-[28px] sticker-lg ring-1 ring-black/[0.05] h-[240px] sm:h-[280px]">
          <ImageWithFallback
            src={trip.image_url || ''}
            alt={trip.title}
            fallbackEmoji="🏕️"
            fallbackLabel={trip.location || 'Adventure'}
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700"
          />
          {/* Warm sunset overlay — outdoorsy, not corporate. */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A2E2A]/85 via-[#1A2E2A]/30 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#D94F32]/15 via-transparent to-[#5BA8D9]/15" />

          {/* Eyebrow + big countdown (top-left stack) */}
          <div className="absolute top-5 left-5 right-5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-black uppercase tracking-[0.2em] text-[#A84F10]">
                <span>🔥</span>
                {eyebrow}
              </p>
            </div>
            {daysUnit ? (
              <div className="shrink-0 text-right text-white">
                <div className="text-4xl sm:text-5xl font-black leading-none tabular-nums drop-shadow-md">{daysLabel}</div>
                <div className="text-[11px] font-bold uppercase tracking-widest opacity-90 mt-0.5">{daysUnit}</div>
              </div>
            ) : (
              <div className="shrink-0 text-right">
                <div className="text-2xl sm:text-3xl font-black leading-none text-white drop-shadow-md">{daysLabel}</div>
              </div>
            )}
          </div>

          {/* Trip title + meta + CTA (bottom stack) */}
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight drop-shadow-md mb-1.5 line-clamp-2">
              {trip.title}
            </h2>
            <p className="text-base font-semibold leading-tight mb-1 drop-shadow-sm">{headline}</p>
            <div className="flex items-center justify-between gap-3 mt-3">
              <div className="flex items-center gap-3 text-sm font-medium text-white/90 min-w-0">
                {trip.location && (
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <span className="text-base">📍</span>
                    <span className="truncate">{trip.location}</span>
                  </span>
                )}
                {trip.start_date && (
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <Calendar className="w-3.5 h-3.5" strokeWidth={2.5} />
                    {formatDateRange(trip.start_date, trip.end_date)}
                  </span>
                )}
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-[#1A2E2A] text-xs font-extrabold group-hover:bg-[#F4A261] group-hover:text-white transition-colors">
                Open
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.8} />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

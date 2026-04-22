import { useState } from 'react';
import { motion } from 'motion/react';
import { Search, Plus, Calendar, CheckCircle2, Clock, Circle, ChevronRight, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { TripFormDialog } from '../components/TripFormDialog';
import { useTrips } from '@/hooks/useTrips';
import { useAllUpcomingTasks } from '@/hooks/useTasks';
import { useAuth } from '@/lib/AuthProvider';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'No date set';
  const s = new Date(start + 'T00:00:00');
  const startStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (!end) return startStr;
  const e = new Date(end + 'T00:00:00');
  const endStr = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startStr}-${endStr}`;
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'upcoming': return 'Upcoming';
    case 'in-progress': return 'In Progress';
    case 'completed': return 'Completed';
    default: return status;
  }
}

export function HomeDashboard() {
  const { profile, user, signOut } = useAuth();
  const { data: trips, isLoading: tripsLoading } = useTrips();
  const { data: upcomingTasks } = useAllUpcomingTasks();
  const [searchQuery, setSearchQuery] = useState('');
  const [showTripForm, setShowTripForm] = useState(false);

  const displayName = profile?.display_name || user?.user_metadata?.full_name || 'Traveler';
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;

  const filteredTrips = trips?.filter(trip => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return trip.title.toLowerCase().includes(q) || trip.location?.toLowerCase().includes(q);
  }) ?? [];

  const upcomingTrips = filteredTrips.filter(t => t.status !== 'completed');
  const recentMemories = filteredTrips.filter(t => t.status === 'completed').slice(0, 5);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/50"
      >
        <div className="max-w-7xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="text-3xl">🌲</div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{displayName}'s Travels</h1>
                <p className="text-xs text-muted-foreground">Adventure awaits</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={signOut}
                className="p-2.5 rounded-full hover:bg-muted transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4 text-muted-foreground" />
              </button>
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-11 h-11 rounded-full shadow-sm object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center text-white shadow-sm font-bold">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search trips, places, notes…"
              className="w-full pl-14 pr-6 py-3.5 rounded-2xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all placeholder:text-muted-foreground/60"
            />
          </div>
        </div>
      </motion.header>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Upcoming Plans */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-12"
        >
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="text-2xl font-bold">Upcoming Plans</h2>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowTripForm(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-br from-primary to-accent text-white text-sm font-semibold shadow-sm hover:shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              Add Trip
            </motion.button>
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
              className="bg-white rounded-3xl p-12 shadow-[0_1px_3px_rgba(0,0,0,0.08)] text-center"
            >
              <div className="text-5xl mb-4">🗺️</div>
              <h3 className="text-xl font-bold mb-2">No trips yet</h3>
              <p className="text-muted-foreground mb-6">Start planning your next adventure!</p>
              <button
                onClick={() => setShowTripForm(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold shadow-md hover:shadow-lg transition-all"
              >
                <Plus className="w-5 h-5" />
                Create Your First Trip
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
                    className="bg-white rounded-3xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.12)] transition-all cursor-pointer group"
                  >
                    <div className="relative h-52 overflow-hidden">
                      <ImageWithFallback
                        src={trip.image_url || ''}
                        alt={trip.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
                      <div className="absolute top-4 right-4">
                        <span className="px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-sm text-sm font-medium shadow-sm">
                          {getStatusLabel(trip.status)}
                        </span>
                      </div>
                    </div>
                    <div className="p-5">
                      <h3 className="text-lg font-semibold mb-2">{trip.title}</h3>
                      <div className="flex items-center gap-2 text-muted-foreground text-sm">
                        <Calendar className="w-4 h-4" />
                        <span>{formatDateRange(trip.start_date, trip.end_date)}</span>
                      </div>
                      {trip.location && (
                        <p className="text-sm text-muted-foreground mt-1">{trip.location}</p>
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
              <h2 className="text-2xl font-bold">Upcoming Tasks</h2>
            </div>
            <div className="bg-white rounded-3xl p-1 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
              <div className="divide-y divide-border/50">
                {upcomingTasks.map((task, index) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 + index * 0.05 }}
                    className="flex items-center gap-4 p-4 hover:bg-muted/20 transition-colors cursor-pointer group first:rounded-t-3xl last:rounded-b-3xl"
                  >
                    <div className="flex items-center justify-center w-9 h-9 flex-shrink-0">
                      <Circle className="w-5 h-5 text-border" strokeWidth={2} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-foreground">{task.title}</p>
                      {task.trips && (
                        <p className="text-xs text-muted-foreground">{task.trips.title}</p>
                      )}
                    </div>
                    {task.due_date && (
                      <span className="text-sm text-muted-foreground font-medium tabular-nums">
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
              <h2 className="text-2xl font-bold">Past Adventures</h2>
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
                    <div className="relative rounded-3xl overflow-hidden mb-3 shadow-[0_1px_3px_rgba(0,0,0,0.08)] group-hover:shadow-[0_6px_20px_rgba(0,0,0,0.12)] transition-shadow">
                      <ImageWithFallback
                        src={trip.image_url || ''}
                        alt={trip.title}
                        className="w-56 h-56 object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      <div className="absolute bottom-3 left-3 right-3 transform translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                        <p className="text-white font-semibold text-sm drop-shadow-lg">{trip.location || trip.title}</p>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">{trip.title}</p>
                  </motion.div>
                </Link>
              ))}
            </div>
          </motion.section>
        )}
      </div>

      <TripFormDialog open={showTripForm} onClose={() => setShowTripForm(false)} />
    </div>
  );
}

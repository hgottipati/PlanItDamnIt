import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, MapPin, Users, ArrowRight, Grid3x3, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTrips } from '@/hooks/useTrips';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { deriveTripStatus } from '@/lib/tripStatus';
import type { Trip } from '@/types/database';
import { MemoryGlobeView } from './MemoryGlobeView';

// Memory Gallery has two complementary views. Grid is the default — quick,
// low-cognitive-load, great for phones. Globe is the "look at where I've
// been" cinematic mode with a country heatmap and an auto-tour.
type MemoryView = 'grid' | 'globe';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return '';
  const s = new Date(start + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (!end) return s;
  const e = new Date(end + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${s} – ${e}`;
}

function getNights(start: string | null, end: string | null): number | null {
  if (!start || !end) return null;
  return Math.round((new Date(end + 'T00:00:00').getTime() - new Date(start + 'T00:00:00').getTime()) / 86400000);
}

function MemoryModal({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const nights = getNights(trip.start_date, trip.end_date);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
      className="fixed inset-0 bg-black/90 backdrop-blur-xl z-[100] flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ type: 'spring', damping: 25 }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="aspect-video relative">
          <ImageWithFallback src={trip.image_url || ''} alt={trip.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6">
            <h3 className="text-2xl font-bold text-white drop-shadow-lg">{trip.title}</h3>
          </div>
        </div>

        <div className="p-6 space-y-3">
          {trip.location && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
              <span>{trip.location}</span>
            </div>
          )}
          {(trip.start_date || trip.end_date) && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Calendar className="w-4 h-4 text-primary flex-shrink-0" />
              <span>{formatDateRange(trip.start_date, trip.end_date)}{nights ? ` · ${nights} night${nights !== 1 ? 's' : ''}` : ''}</span>
            </div>
          )}
          {trip.people.length > 0 && (
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Users className="w-4 h-4 text-primary flex-shrink-0" />
              <div className="flex -space-x-2">
                {trip.people.slice(0, 5).map(p => (
                  <div key={p} className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-bold border-2 border-white">
                    {p.charAt(0).toUpperCase()}
                  </div>
                ))}
              </div>
              <span className="ml-1">{trip.people.join(', ')}</span>
            </div>
          )}

          <Link
            to={`/trips/${trip.id}`}
            className="flex items-center justify-center gap-2 w-full mt-2 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold shadow-md"
          >
            View Full Trip <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function MemoryGallery() {
  const { data: trips = [], isLoading } = useTrips();
  const [selected, setSelected] = useState<Trip | null>(null);
  const [view, setView] = useState<MemoryView>('grid');

  const memories = trips.filter(t => deriveTripStatus(t) === 'completed');

  // How many distinct countries we've been to — surfaced in the header
  // because it's the most fun stat in the app and we have it for free now.
  const countryCount = new Set(
    memories.map((t) => t.country_code?.toUpperCase()).filter(Boolean),
  ).size;

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      <motion.header
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/50 safe-top"
      >
        <div className="max-w-6xl mx-auto px-4 py-5">
          <div className="flex items-start gap-4">
            <div className="text-4xl">📸</div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold">Memories</h1>
              <p className="text-xs text-muted-foreground mt-0.5">
                {memories.length} adventure{memories.length !== 1 ? 's' : ''} completed
                {countryCount > 0 && ` · ${countryCount} countr${countryCount === 1 ? 'y' : 'ies'}`}
              </p>
            </div>
            {memories.length > 0 && (
              <div className="flex items-center bg-muted/60 rounded-full p-0.5 shrink-0">
                <button
                  onClick={() => setView('grid')}
                  aria-label="Grid view"
                  aria-pressed={view === 'grid'}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    view === 'grid' ? 'bg-white shadow-sm text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  <Grid3x3 className="w-3.5 h-3.5" strokeWidth={2.5} />
                  Grid
                </button>
                <button
                  onClick={() => setView('globe')}
                  aria-label="Globe view"
                  aria-pressed={view === 'globe'}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    view === 'globe' ? 'bg-white shadow-sm text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" strokeWidth={2.5} />
                  Globe
                </button>
              </div>
            )}
          </div>
        </div>
      </motion.header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="aspect-square rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : memories.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="text-6xl mb-4">📸</div>
            <h2 className="text-xl font-bold mb-2">No memories yet</h2>
            <p className="text-muted-foreground max-w-xs mb-6">
              Memories are trips you've completed. Mark a trip as "Completed" and it'll appear here.
            </p>
            <Link to="/"
              className="px-6 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold shadow-md"
            >
              View Your Trips
            </Link>
          </motion.div>
        ) : view === 'globe' ? (
          <motion.div
            key="globe"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <MemoryGlobeView trips={memories} onSelectTrip={setSelected} />
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {memories.map((trip, i) => (
              <motion.div
                key={trip.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04 }}
                whileHover={{ y: -4 }}
                onClick={() => setSelected(trip)}
                className="relative aspect-square rounded-2xl overflow-hidden cursor-pointer group shadow-sm hover:shadow-lg transition-all"
              >
                <ImageWithFallback
                  src={trip.image_url || ''}
                  alt={trip.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-3 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                  <p className="font-bold text-sm text-white drop-shadow-lg leading-tight">{trip.title}</p>
                  {trip.location && (
                    <p className="text-xs text-white/80 mt-0.5">{trip.location}</p>
                  )}
                  {trip.start_date && (
                    <p className="text-xs text-white/70 mt-0.5">
                      {new Date(trip.start_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                    </p>
                  )}
                </div>
                {/* People avatars — always visible in corner */}
                {trip.people.length > 0 && (
                  <div className="absolute top-3 right-3 flex -space-x-1.5">
                    {trip.people.slice(0, 3).map(p => (
                      <div key={p} className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-bold border border-white/60 shadow-sm">
                        {p.charAt(0).toUpperCase()}
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {selected && <MemoryModal trip={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}

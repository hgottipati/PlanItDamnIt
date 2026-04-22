import { motion } from 'motion/react';
import { ArrowLeft, Calendar, MapPin, Users, Share2, Lock, ExternalLink } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { usePublicTrip } from '@/hooks/useTrips';
import { useAuth } from '@/lib/AuthProvider';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'Dates TBD';
  const s = new Date(start + 'T00:00:00');
  const startStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (!end) return startStr;
  const e = new Date(end + 'T00:00:00');
  const endStr = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startStr} – ${endStr}`;
}

function getNights(start: string | null, end: string | null): number | null {
  if (!start || !end) return null;
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
      {children}
    </h3>
  );
}

export function ShareTripPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { data: trip, isLoading, isError } = usePublicTrip(id);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <div className="text-5xl mb-4">🌲</div>
          <p className="text-muted-foreground">Loading trip…</p>
        </motion.div>
      </div>
    );
  }

  if (isError || !trip) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <div className="w-16 h-16 rounded-2xl bg-muted/70 flex items-center justify-center mx-auto mb-5">
            <Lock className="w-7 h-7 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Trip not available</h1>
          <p className="text-muted-foreground text-sm mb-6">
            This trip is either private or no longer exists. Ask the owner to turn on sharing from the trip's share sheet.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Go home
          </Link>
        </div>
      </div>
    );
  }

  const nights = getNights(trip.start_date, trip.end_date);
  const mapsQuery = trip.location?.trim()
    || (trip.latitude && trip.longitude ? `${trip.latitude},${trip.longitude}` : null);
  const mapsUrl = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
    : null;

  const isOwner = !!user && user.id === trip.user_id;

  async function handleNativeShare() {
    try {
      await navigator.share({
        title: trip!.title,
        url: window.location.href,
      });
    } catch { /* user cancelled */ }
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Sticky header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/60 safe-top"
      >
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
            <span className="text-xl">🌲</span>
            <span className="gradient-text tracking-[0.18em] text-[11px] uppercase">PlanItDamnIt</span>
          </Link>
          <div className="flex items-center gap-2">
            {isOwner && (
              <Link
                to={`/trips/${trip.id}`}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Open in app
              </Link>
            )}
            {typeof navigator !== 'undefined' && 'share' in navigator && (
              <button
                onClick={handleNativeShare}
                className="p-2 hover:bg-muted/50 rounded-xl transition-colors text-muted-foreground hover:text-foreground"
                aria-label="Share"
              >
                <Share2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </motion.header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl overflow-hidden shadow-sm"
        >
          <div className="relative h-56 md:h-72">
            <ImageWithFallback
              src={trip.image_url || ''}
              alt={trip.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <span className="inline-block px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-xs font-bold mb-2">
                Shared trip
              </span>
              <h1 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">{trip.title}</h1>
              <div className="flex flex-wrap gap-3 mt-2 text-white/85 text-xs">
                {trip.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {trip.location}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateRange(trip.start_date, trip.end_date)}
                  {nights ? ` · ${nights} night${nights !== 1 ? 's' : ''}` : ''}
                </span>
                {trip.people.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {trip.people.join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>
          {mapsUrl && (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 py-3.5 text-sm font-semibold hover:bg-muted/30 transition-colors border-t border-border/50"
            >
              <MapPin className="w-4 h-4 text-primary" />
              Open in Maps
              <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
            </a>
          )}
        </motion.div>

        {/* Itinerary */}
        {trip.itinerary && trip.itinerary.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <SectionLabel>Itinerary</SectionLabel>
            <div className="space-y-3">
              {trip.itinerary.map((day, i) => (
                <div key={i} className="bg-white rounded-2xl p-5 shadow-sm">
                  <h4 className="font-bold text-base mb-3">{day.day}</h4>
                  {day.activities.length > 0 ? (
                    <ul className="space-y-2">
                      {day.activities.map((a, j) => (
                        <li key={j} className="flex gap-2 text-sm text-foreground/85">
                          <span className="text-muted-foreground mt-0.5">•</span>
                          <span>{a.text}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">No activities listed.</p>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Notes */}
        {(() => {
          const plainNotes = (trip.notes ?? []).filter(
            (n) => typeof n === 'string' && !n.trim().startsWith('{'),
          );
          if (!plainNotes.length) return null;
          return (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <SectionLabel>Notes</SectionLabel>
              <div className="bg-white rounded-2xl p-5 shadow-sm space-y-2">
                {plainNotes.map((n, i) => (
                  <p key={i} className="text-sm text-foreground/85 whitespace-pre-wrap">
                    {n}
                  </p>
                ))}
              </div>
            </motion.div>
          );
        })()}

        {/* Sign-in CTA — only for anonymous viewers */}
        {!user && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 rounded-2xl p-6 text-center border border-border/40"
          >
            <div className="text-3xl mb-2">🌲</div>
            <h3 className="font-bold text-lg mb-1">Plan your own adventure</h3>
            <p className="text-sm text-muted-foreground mb-4">
              PlanItDamnIt keeps your trips, tasks, ideas, and memories in one place.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-primary text-primary-foreground font-semibold text-sm"
            >
              Sign up free
            </Link>
          </motion.div>
        )}

        <p className="text-center text-xs text-muted-foreground pt-4 pb-8">
          Shared via PlanItDamnIt · Read-only view
        </p>
      </div>
    </div>
  );
}

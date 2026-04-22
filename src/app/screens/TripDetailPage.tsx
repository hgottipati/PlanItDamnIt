import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft, Share2, Calendar, Camera, Edit, Trash2,
  MapPin, Users, Droplets, Tent, Sparkles, Check,
  ExternalLink, Plus, X, CheckSquare, Star, Loader2,
  Globe, Lock
} from 'lucide-react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { TripFormDialog } from '../components/TripFormDialog';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { useTrip, useDeleteTrip, useUpdateTrip } from '@/hooks/useTrips';
import { useTasks } from '@/hooks/useTasks';
import { useCreateIdea } from '@/hooks/useIdeas';
import { useGenerateItinerary, useGenerateTripDetails } from '@/hooks/useAI';
import { ItineraryResultDialog } from '../components/AIResultDialog';
import { TripDetailSections } from '../components/TripDetailSections';
import { deriveTripStatus } from '@/lib/tripStatus';
import type { ItineraryDay } from '@/types/database';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'No date set';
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

function parseMetadata(notes: string[]): { meta: Record<string, unknown> | null; plainNotes: string[] } {
  if (!notes?.length) return { meta: null, plainNotes: [] };
  try {
    const first = notes[0];
    if (first.startsWith('{')) {
      return { meta: JSON.parse(first) as Record<string, unknown>, plainNotes: notes.slice(1) };
    }
  } catch { /* not JSON */ }
  return { meta: null, plainNotes: notes };
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
      {children}
    </h3>
  );
}

export function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: trip, isLoading } = useTrip(id);
  const { data: tasks } = useTasks(id);
  const deleteTrip = useDeleteTrip();
  const updateTrip = useUpdateTrip();
  const createIdea = useCreateIdea();
  const aiItinerary = useGenerateItinerary();
  const aiDetails = useGenerateTripDetails();
  const [aiLoadingSection, setAiLoadingSection] = useState<string | null>(null);

  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');
  const [sendingToWishlist, setSendingToWishlist] = useState(false);
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [aiGeneratedItinerary, setAiGeneratedItinerary] = useState<ItineraryDay[] | null>(null);

  // Itinerary editing state
  const [editingDayIdx, setEditingDayIdx] = useState<number | null>(null);
  const [editDayTitle, setEditDayTitle] = useState('');
  const [editActivities, setEditActivities] = useState(''); // one activity per line

  const shareUrl = trip ? `${window.location.origin}/share/${trip.id}` : '';

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopyState('copied');
      setTimeout(() => setCopyState('idle'), 2500);
    } catch {
      // clipboard API failed — the input field is still visible so user can copy manually
    }
  }

  async function togglePublic(next: boolean) {
    if (!trip) return;
    try {
      await updateTrip.mutateAsync({ id: trip.id, is_public: next });
    } catch {
      /* surfacing error through updateTrip.isError below */
    }
  }

  function startEditDay(idx: number) {
    const day = trip!.itinerary[idx];
    setEditDayTitle(day.day);
    setEditActivities(day.activities.map(a => a.text).join('\n'));
    setEditingDayIdx(idx);
  }

  async function saveEditDay() {
    if (!trip || editingDayIdx === null) return;
    const updatedItinerary: ItineraryDay[] = trip.itinerary.map((day, i) => {
      if (i !== editingDayIdx) return day;
      const activities = editActivities
        .split('\n')
        .map(t => t.trim())
        .filter(Boolean)
        .map(text => ({ text, hasPhoto: false }));
      return { day: editDayTitle, activities };
    });
    await updateTrip.mutateAsync({ id: trip.id, itinerary: updatedItinerary });
    setEditingDayIdx(null);
  }

  async function addNewDay() {
    if (!trip) return;
    const newDay: ItineraryDay = {
      day: `Day ${trip.itinerary.length + 1}`,
      activities: [{ text: 'New activity', hasPhoto: false }],
    };
    await updateTrip.mutateAsync({ id: trip.id, itinerary: [...trip.itinerary, newDay] });
  }

  async function deleteDay(idx: number) {
    if (!trip) return;
    const updated = trip.itinerary.filter((_, i) => i !== idx);
    await updateTrip.mutateAsync({ id: trip.id, itinerary: updated });
  }

  async function handleDelete() {
    await deleteTrip.mutateAsync(trip!.id);
    navigate('/');
  }

  async function updateDetails(newDetails: import('@/types/database').TripDetails) {
    if (!trip) return;
    await updateTrip.mutateAsync({ id: trip.id, details: newDetails });
  }

  async function handleAIFillSection(section: string) {
    if (!trip) return;
    setAiLoadingSection(section);
    try {
      const nights = trip.start_date && trip.end_date
        ? Math.round((new Date(trip.end_date + 'T00:00:00').getTime() - new Date(trip.start_date + 'T00:00:00').getTime()) / 86400000)
        : null;
      const generated = await aiDetails.generate({
        title: trip.title,
        location: trip.location,
        startDate: trip.start_date,
        endDate: trip.end_date,
        nights,
        people: trip.people,
      });
      if (generated && trip) {
        const existing = trip.details ?? {};
        // Merge only the requested section, keep everything else
        const merged = { ...existing };
        if (section === 'all' || !section) {
          Object.assign(merged, generated);
        } else {
          const key = section as keyof typeof generated;
          if (generated[key] !== undefined) (merged as Record<string, unknown>)[key] = generated[key];
        }
        await updateTrip.mutateAsync({ id: trip.id, details: merged });
      }
    } finally {
      setAiLoadingSection(null);
    }
  }

  async function handleGenerateItinerary() {
    if (!trip) return;
    setShowAIDialog(true);
    setAiGeneratedItinerary(null);
    const nights = trip.start_date && trip.end_date
      ? Math.round((new Date(trip.end_date + 'T00:00:00').getTime() - new Date(trip.start_date + 'T00:00:00').getTime()) / 86400000)
      : null;
    const result = await aiItinerary.generate({
      title: trip.title,
      location: trip.location,
      startDate: trip.start_date,
      endDate: trip.end_date,
      nights,
      notes: trip.notes,
    });
    setAiGeneratedItinerary(result);
  }

  async function applyGeneratedItinerary() {
    if (!trip || !aiGeneratedItinerary) return;
    await updateTrip.mutateAsync({ id: trip.id, itinerary: aiGeneratedItinerary });
    setShowAIDialog(false);
    setAiGeneratedItinerary(null);
  }

  async function sendToWishlist() {
    if (!trip) return;
    setSendingToWishlist(true);
    await createIdea.mutateAsync({
      title: trip.title,
      location: trip.location,
      image_url: trip.image_url,
      latitude: trip.latitude,
      longitude: trip.longitude,
      status: 'wishlist',
      notes: trip.notes?.[0] ?? null,
    });
    await deleteTrip.mutateAsync(trip.id);
    navigate('/ideas');
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8] flex items-center justify-center">
        <div className="text-center"><div className="text-5xl mb-4 animate-pulse">🏔️</div><p className="text-muted-foreground">Loading trip...</p></div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8] flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">🤔</div>
          <h2 className="text-2xl font-bold mb-2">Trip not found</h2>
          <Link to="/" className="inline-flex px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold mt-4">Back to Home</Link>
        </div>
      </div>
    );
  }

  const completedTasks = tasks?.filter(t => t.completed).length ?? 0;
  const totalTasks = tasks?.length ?? 0;
  const nights = getNights(trip.start_date, trip.end_date);
  const { meta, plainNotes } = parseMetadata(trip.notes ?? []);
  const activities = (meta?.activities as string[]) ?? [];
  const waterInfo = meta?.water_info as string | undefined;
  const terrain = meta?.terrain as string | undefined;
  const bestFor = (meta?.best_for as string[]) ?? [];
  const mapsQuery = trip.location?.trim()
    || (trip.latitude && trip.longitude ? `${trip.latitude},${trip.longitude}` : null);
  const mapsUrl = mapsQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`
    : null;
  const googleMapsKey = (import.meta.env.VITE_GOOGLE_MAPS_EMBED_API_KEY as string | undefined)?.trim();
  const mapEmbedUrl = mapsQuery
    ? googleMapsKey
      ? `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(googleMapsKey)}&q=${encodeURIComponent(mapsQuery)}&zoom=11`
      : `https://www.google.com/maps?q=${encodeURIComponent(mapsQuery)}&output=embed&hl=en`
    : null;

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Sticky header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/60 safe-top"
      >
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-muted/50 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-1">
            <button onClick={() => setShowEditForm(true)} className="p-2 hover:bg-muted/50 rounded-xl transition-colors text-muted-foreground hover:text-foreground" title="Edit trip details">
              <Edit className="w-4 h-4" />
            </button>
            <button onClick={() => setShowShareSheet(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-all"
            >
              <Share2 className="w-4 h-4" /><span>Share</span>
            </button>
            <button onClick={() => setShowDeleteConfirm(true)} className="p-2 hover:bg-red-50 rounded-xl transition-colors text-muted-foreground hover:text-red-500">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        <div className="lg:grid lg:grid-cols-3 lg:gap-6">

          {/* ── Main Column ── */}
          <div className="lg:col-span-2 space-y-5">

            {/* Hero */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="bg-white rounded-2xl overflow-hidden shadow-sm">
              <div className="relative h-56 md:h-72">
                <ImageWithFallback src={trip.image_url || ''} alt={trip.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <span className="inline-block px-2.5 py-1 rounded-full bg-primary text-primary-foreground text-xs font-bold mb-2">
                    {(() => {
                      const s = deriveTripStatus(trip);
                      return s.charAt(0).toUpperCase() + s.slice(1).replace('-', ' ');
                    })()}
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold text-white drop-shadow-md">{trip.title}</h1>
                  <div className="flex flex-wrap gap-3 mt-2 text-white/85 text-xs">
                    {trip.location && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{trip.location}</span>}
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
              {/* Action strip */}
              <div className="flex divide-x divide-border/50">
                <Link to={`/planning/${trip.id}`} className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold hover:bg-muted/30 transition-colors">
                  <CheckSquare className="w-4 h-4 text-primary" />
                  Tasks {totalTasks > 0 && <span className="text-muted-foreground">({completedTasks}/{totalTasks})</span>}
                </Link>
                <button
                  onClick={sendToWishlist}
                  disabled={sendingToWishlist}
                  title="Move back to Wishlist — deletes this trip"
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-muted-foreground hover:bg-amber-50 hover:text-amber-700 transition-colors disabled:opacity-50"
                >
                  <Star className="w-4 h-4" />
                  {sendingToWishlist ? 'Moving…' : 'Wishlist'}
                </button>
                <button
                  onClick={handleGenerateItinerary}
                  className="flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-semibold text-violet-600 hover:bg-violet-50 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Plan
                </button>
              </div>
            </motion.div>

            {/* Itinerary */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <div className="flex items-center justify-between mb-3">
                <SectionLabel>Itinerary</SectionLabel>
                <button onClick={addNewDay} disabled={updateTrip.isPending}
                  className="flex items-center gap-1 text-xs text-primary font-medium hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Day
                </button>
              </div>

              {trip.itinerary.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
                  <p className="text-muted-foreground text-sm mb-3">No itinerary yet.</p>
                  <button onClick={addNewDay} className="text-sm text-primary font-medium hover:underline">+ Add first day</button>
                </div>
              ) : (
                <div className="space-y-3">
                  {trip.itinerary.map((day, i) => (
                    <div key={i} className="bg-white rounded-2xl shadow-sm overflow-hidden">
                      <AnimatePresence mode="wait">
                        {editingDayIdx === i ? (
                          /* Edit mode */
                          <motion.div key="edit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-4 space-y-3">
                            <input
                              value={editDayTitle}
                              onChange={e => setEditDayTitle(e.target.value)}
                              className="w-full text-sm font-bold px-3 py-2 rounded-xl border border-primary/30 focus:outline-none focus:ring-2 focus:ring-primary/20 bg-muted/30"
                              placeholder="Day title"
                            />
                            <textarea
                              value={editActivities}
                              onChange={e => setEditActivities(e.target.value)}
                              rows={Math.max(4, editActivities.split('\n').length + 1)}
                              className="w-full text-sm px-3 py-2 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-primary/20 bg-muted/30 resize-none font-mono"
                              placeholder="One activity per line"
                            />
                            <p className="text-xs text-muted-foreground">One activity per line</p>
                            <div className="flex gap-2">
                              <button onClick={saveEditDay} disabled={updateTrip.isPending}
                                className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold"
                              >
                                {updateTrip.isPending ? 'Saving…' : 'Save'}
                              </button>
                              <button onClick={() => setEditingDayIdx(null)}
                                className="px-4 py-2.5 rounded-xl bg-muted text-sm font-semibold"
                              >Cancel</button>
                            </div>
                          </motion.div>
                        ) : (
                          /* View mode */
                          <motion.div key="view" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="flex items-center justify-between px-4 pt-4 pb-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0">
                                  <span className="text-white font-bold text-xs">{i + 1}</span>
                                </div>
                                <h4 className="font-bold text-sm">{day.day}</h4>
                              </div>
                              <div className="flex items-center gap-0.5">
                                <button onClick={() => startEditDay(i)}
                                  className="p-1.5 rounded-lg hover:bg-muted/50 text-muted-foreground hover:text-foreground transition-colors"
                                  title="Edit day"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => deleteDay(i)}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-500 transition-colors"
                                  title="Delete day"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                            <ul className="px-4 pb-4 space-y-1.5 ml-9">
                              {day.activities.map((act, j) => (
                                <li key={j} className="flex items-start gap-2.5 text-sm text-foreground/80">
                                  {act.hasPhoto
                                    ? <Camera className="w-3.5 h-3.5 text-accent flex-shrink-0 mt-0.5" />
                                    : <div className="w-1.5 h-1.5 rounded-full bg-primary/40 mt-2 flex-shrink-0" />
                                  }
                                  <span className="leading-relaxed">{act.text}</span>
                                </li>
                              ))}
                            </ul>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Activities */}
            {activities.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <SectionLabel>Activities</SectionLabel>
                <div className="bg-white rounded-2xl p-4 shadow-sm flex flex-wrap gap-2">
                  {activities.map(a => (
                    <span key={a} className="px-3 py-1.5 rounded-full bg-muted text-sm font-medium">{a}</span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Water Info */}
            {waterInfo && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.17 }}>
                <SectionLabel>Water Info</SectionLabel>
                <div className="bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3">
                  <Droplets className="w-5 h-5 text-[#5BA8D9] flex-shrink-0 mt-0.5" />
                  <p className="text-sm leading-relaxed text-foreground/75">{waterInfo}</p>
                </div>
              </motion.div>
            )}

            {/* Terrain */}
            {terrain && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.19 }}>
                <SectionLabel>Terrain & Setting</SectionLabel>
                <div className="bg-white rounded-2xl p-4 shadow-sm flex items-start gap-3">
                  <Tent className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                  <p className="text-sm leading-relaxed text-foreground/75">{terrain}</p>
                </div>
              </motion.div>
            )}

            {/* Pro Tips */}
            {plainNotes.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.21 }}>
                <SectionLabel>Pro Tips</SectionLabel>
                <div className="bg-amber-50 rounded-2xl p-4 shadow-sm border border-amber-100 space-y-2.5">
                  {plainNotes.map((note, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
                      <span className="text-amber-500 flex-shrink-0 font-bold">•</span>
                      <span className="leading-relaxed">{note}</span>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* ── Sidebar ── */}
          <div className="mt-5 lg:mt-0 space-y-5">

            {/* Map */}
            {(mapEmbedUrl || mapsUrl || trip.location) && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
                <SectionLabel>Location</SectionLabel>
                <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                  {mapEmbedUrl ? (
                    <iframe
                      src={mapEmbedUrl}
                      className="w-full"
                      style={{ height: 180, border: 0 }}
                      title="Trip location map"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-28 bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center">
                      <MapPin className="w-8 h-8 text-muted-foreground/40" />
                    </div>
                  )}
                  <div className="p-3 space-y-2">
                    {trip.location && (
                      <p className="text-sm font-medium">{trip.location}</p>
                    )}
                    {mapsUrl && (
                      <a href={mapsUrl} target="_blank" rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 w-full py-2.5 rounded-xl bg-[#4285F4] text-white text-sm font-semibold hover:bg-[#3367d6] transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Get Directions
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Best For */}
            {bestFor.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
                <SectionLabel>Best For</SectionLabel>
                <div className="bg-white rounded-2xl p-4 shadow-sm flex flex-wrap gap-2">
                  {bestFor.map(b => (
                    <span key={b} className="px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">{b}</span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Trip Stats */}
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
              <SectionLabel>Trip Summary</SectionLabel>
              <div className="bg-white rounded-2xl p-4 shadow-sm space-y-3">
                {nights && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Duration</span>
                    <span className="font-semibold">{nights} night{nights !== 1 ? 's' : ''}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Tasks</span>
                  <span className="font-semibold">{completedTasks}/{totalTasks} done</span>
                </div>
                {trip.people.length > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">People</span>
                    <div className="flex -space-x-1.5">
                      {trip.people.map(p => (
                        <div key={p} className="w-6 h-6 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-bold border border-white" title={p}>
                          {p.charAt(0).toUpperCase()}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>

          </div>

          {/* ── Detailed Trip Sections (full width below the 2/3 + 1/3 grid) ── */}
        </div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="mt-6"
        >
          {/* AI Fill All button */}
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Trip Details</h2>
            <button
              onClick={() => handleAIFillSection('all')}
              disabled={!!aiLoadingSection || aiDetails.loading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white text-sm font-semibold shadow-md hover:shadow-lg transition-all disabled:opacity-50"
            >
              {aiDetails.loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Filling…</>
                : <><Sparkles className="w-4 h-4" /> AI Fill All Details</>
              }
            </button>
          </div>

          <TripDetailSections
            details={trip.details ?? null}
            onChange={updateDetails}
            saving={updateTrip.isPending}
            onAIFillSection={handleAIFillSection}
            aiLoadingSection={aiLoadingSection}
          />
        </motion.div>

      </div>

      {/* Share sheet */}
      <AnimatePresence>
        {showShareSheet && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setShowShareSheet(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              onClick={e => e.stopPropagation()}
              className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50">
                <h2 className="text-lg font-bold">Share Trip</h2>
                <button onClick={() => setShowShareSheet(false)} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-5">
                {/* Public / Private toggle */}
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-muted/40 border border-border/40">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                    trip.is_public ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                  }`}>
                    {trip.is_public ? <Globe className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold">
                          {trip.is_public ? 'Anyone with the link can view' : 'Private trip'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {trip.is_public
                            ? 'Turn off to stop sharing immediately.'
                            : 'Turn on sharing to create a public read-only link.'}
                        </p>
                      </div>
                      {/* Switch */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={trip.is_public}
                        disabled={updateTrip.isPending}
                        onClick={() => togglePublic(!trip.is_public)}
                        className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors disabled:opacity-60 ${
                          trip.is_public ? 'bg-primary' : 'bg-muted-foreground/30'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                            trip.is_public ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Link row */}
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Share link</p>
                  <div className="flex gap-2">
                    <input
                      readOnly
                      value={shareUrl}
                      disabled={!trip.is_public}
                      className="flex-1 px-3 py-2.5 rounded-xl border border-border bg-muted/30 text-sm text-muted-foreground disabled:opacity-60"
                      onFocus={e => e.target.select()}
                    />
                    <button
                      onClick={copyLink}
                      disabled={!trip.is_public}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                        copyState === 'copied'
                          ? 'bg-green-500 text-white'
                          : 'bg-primary text-primary-foreground'
                      }`}
                    >
                      {copyState === 'copied' ? <><Check className="w-4 h-4" /> Copied!</> : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {trip.is_public
                      ? 'Opens a read-only view of this trip — no sign-in required.'
                      : 'Enable sharing above to activate the link.'}
                  </p>
                </div>

                {/* Native share — only shown if available and the trip is shareable */}
                {typeof navigator !== 'undefined' && 'share' in navigator && (
                  <button
                    disabled={!trip.is_public}
                    onClick={async () => {
                      try {
                        await navigator.share({ title: trip.title, url: shareUrl });
                      } catch { /* cancelled */ }
                    }}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-muted hover:bg-muted/70 font-semibold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Share2 className="w-4 h-4" /> Share via…
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ItineraryResultDialog
        open={showAIDialog}
        loading={aiItinerary.loading}
        error={aiItinerary.error}
        itinerary={aiGeneratedItinerary}
        hasExisting={!!(trip.itinerary && trip.itinerary.length > 0)}
        onApply={applyGeneratedItinerary}
        onRegenerate={handleGenerateItinerary}
        onClose={() => { setShowAIDialog(false); setAiGeneratedItinerary(null); }}
      />

      <TripFormDialog open={showEditForm} onClose={() => setShowEditForm(false)} trip={trip} />
      <DeleteConfirmDialog
        open={showDeleteConfirm} onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete} title="Delete Trip"
        description={`Delete "${trip.title}"? This will also delete all tasks and cannot be undone.`}
        isPending={deleteTrip.isPending}
      />
    </div>
  );
}

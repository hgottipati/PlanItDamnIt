import { useState, useEffect } from 'react';
import { X, MapPin, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useCreateTrip, useUpdateTrip } from '@/hooks/useTrips';
import type { Trip, TripInsert } from '@/types/database';
import { DateRangePicker } from './DateRangePicker';

interface TripFormDialogProps {
  open: boolean;
  onClose: () => void;
  trip?: Trip | null;
}

const TRIP_IMAGES = [
  'https://images.unsplash.com/photo-1632163358591-5ba3c9f4317d?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1631535152690-ba1a85229136?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1686485229340-9b25a8fd7344?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1639222188528-3498adec4f40?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1542684710-d9ce791b2724?w=600&h=400&fit=crop',
  'https://images.unsplash.com/photo-1500937014340-8e738b8a78cd?w=600&h=400&fit=crop',
];

async function geocode(location: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}&limit=1`,
      { headers: { 'Accept-Language': 'en' } }
    );
    const data = await res.json();
    if (data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
  } catch {
    // silent fail — coordinates are optional
  }
  return null;
}

export function TripFormDialog({ open, onClose, trip }: TripFormDialogProps) {
  const createTrip = useCreateTrip();
  const updateTrip = useUpdateTrip();
  const isEditing = !!trip;

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [people, setPeople] = useState('');
  const [status, setStatus] = useState<'upcoming' | 'in-progress' | 'completed'>('upcoming');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geocoding, setGeocoding] = useState(false);

  useEffect(() => {
    if (trip) {
      setTitle(trip.title);
      setLocation(trip.location ?? '');
      setStartDate(trip.start_date ?? '');
      setEndDate(trip.end_date ?? '');
      setImageUrl(trip.image_url ?? '');
      setPeople(trip.people?.join(', ') ?? '');
      setStatus(trip.status);
      setCoords(trip.latitude && trip.longitude ? { lat: trip.latitude, lng: trip.longitude } : null);
    } else {
      setTitle('');
      setLocation('');
      setStartDate('');
      setEndDate('');
      setImageUrl(TRIP_IMAGES[Math.floor(Math.random() * TRIP_IMAGES.length)]);
      setPeople('');
      setStatus('upcoming');
      setCoords(null);
    }
  }, [trip, open]);

  // Auto-suggest status when dates change (only for new trips)
  useEffect(() => {
    if (trip || !endDate) return; // don't override when editing or no date set
    const end = new Date(endDate + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (end < today) setStatus('completed');
    else setStatus('upcoming');
  }, [endDate, trip]);

  async function handleLocationBlur() {
    if (!location.trim() || coords) return;
    setGeocoding(true);
    const result = await geocode(location);
    setCoords(result);
    setGeocoding(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    // Geocode if we have a location but no coords yet
    let finalCoords = coords;
    if (location.trim() && !finalCoords) {
      finalCoords = await geocode(location);
    }

    const tripData: TripInsert = {
      title: title.trim(),
      location: location.trim() || null,
      start_date: startDate || null,
      end_date: endDate || null,
      image_url: imageUrl.trim() || null,
      people: people ? people.split(',').map(p => p.trim()).filter(Boolean) : [],
      status,
      latitude: finalCoords?.lat ?? null,
      longitude: finalCoords?.lng ?? null,
    };

    if (isEditing && trip) {
      await updateTrip.mutateAsync({ id: trip.id, ...tripData });
    } else {
      await createTrip.mutateAsync(tripData);
    }
    onClose();
  }

  const isPending = createTrip.isPending || updateTrip.isPending;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', damping: 25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col"
          >
            {/* Sticky header */}
            <div className="flex items-center justify-between p-6 border-b border-border/50 flex-shrink-0">
              <h2 className="text-xl font-bold">{isEditing ? 'Edit Trip' : 'New Trip'}</h2>
              <button onClick={onClose} className="w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable content — hidden scrollbar */}
            <div className="overflow-y-auto flex-1 scrollbar-hide">
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium mb-2">Trip Name *</label>
                <input
                  type="text" value={title} onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Beach Camping Weekend" required
                  className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Location</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text" value={location}
                    onChange={(e) => { setLocation(e.target.value); setCoords(null); }}
                    onBlur={handleLocationBlur}
                    placeholder="e.g., Bend, Oregon"
                    className="w-full pl-10 pr-10 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    {geocoding ? (
                      <Loader2 className="w-4 h-4 text-muted-foreground animate-spin" />
                    ) : coords ? (
                      <span title="Located on map" className="text-sm">📍</span>
                    ) : null}
                  </div>
                </div>
                {coords && (
                  <p className="text-xs text-primary mt-1 ml-1">✓ Found on map</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Dates</label>
                <DateRangePicker
                  startDate={startDate}
                  endDate={endDate}
                  onChange={(s, e) => { setStartDate(s); setEndDate(e); }}
                  placeholder="When is this trip?"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">People</label>
                <input
                  type="text" value={people} onChange={(e) => setPeople(e.target.value)}
                  placeholder="e.g., Sarah, Mike, Alex (comma separated)"
                  className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Cover Image URL</label>
                <input
                  type="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
                {imageUrl && (
                  <div className="mt-2 h-32 rounded-xl overflow-hidden">
                    <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Status</label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: 'upcoming', label: 'Upcoming', emoji: '📅', hint: 'Future trip' },
                    { value: 'in-progress', label: 'In Progress', emoji: '🚗', hint: 'Happening now' },
                    { value: 'completed', label: 'Completed', emoji: '✅', hint: 'Past trip' },
                  ] as const).map((s) => (
                    <button key={s.value} type="button" onClick={() => setStatus(s.value)}
                      className={`flex flex-col items-center gap-1 px-3 py-3 rounded-2xl text-sm font-medium transition-all border-2 ${
                        status === s.value
                          ? 'border-primary bg-primary/5 text-primary'
                          : 'border-transparent bg-muted/50 hover:bg-muted text-foreground'
                      }`}
                    >
                      <span className="text-xl">{s.emoji}</span>
                      <span className="font-semibold text-xs">{s.label}</span>
                      <span className="text-[10px] text-muted-foreground font-normal">{s.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={onClose}
                  className="flex-1 px-5 py-3.5 rounded-2xl bg-muted hover:bg-muted/70 font-semibold transition-all"
                >
                  Cancel
                </button>
                <button type="submit" disabled={isPending || !title.trim()}
                  className="flex-1 px-5 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Trip'}
                </button>
              </div>
            </form>
            </div>{/* end scrollable */}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

import { useState, useEffect } from 'react';
import { X, CalendarIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useCreateTrip, useUpdateTrip } from '@/hooks/useTrips';
import type { Trip, TripInsert } from '@/types/database';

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

  useEffect(() => {
    if (trip) {
      setTitle(trip.title);
      setLocation(trip.location ?? '');
      setStartDate(trip.start_date ?? '');
      setEndDate(trip.end_date ?? '');
      setImageUrl(trip.image_url ?? '');
      setPeople(trip.people?.join(', ') ?? '');
      setStatus(trip.status);
    } else {
      setTitle('');
      setLocation('');
      setStartDate('');
      setEndDate('');
      setImageUrl(TRIP_IMAGES[Math.floor(Math.random() * TRIP_IMAGES.length)]);
      setPeople('');
      setStatus('upcoming');
    }
  }, [trip, open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;

    const tripData: TripInsert = {
      title: title.trim(),
      location: location.trim() || null,
      start_date: startDate || null,
      end_date: endDate || null,
      image_url: imageUrl.trim() || null,
      people: people ? people.split(',').map(p => p.trim()).filter(Boolean) : [],
      status,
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
            className="relative w-full max-w-lg bg-white rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between p-6 border-b border-border/50">
              <h2 className="text-xl font-bold">{isEditing ? 'Edit Trip' : 'New Trip'}</h2>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-medium mb-2">Trip Name *</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Beach Camping Weekend"
                  required
                  className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Bend, Oregon"
                  className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Start Date</label>
                  <div className="relative">
                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">End Date</label>
                  <div className="relative">
                    <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">People</label>
                <input
                  type="text"
                  value={people}
                  onChange={(e) => setPeople(e.target.value)}
                  placeholder="e.g., Sarah, Mike, Alex (comma separated)"
                  className="w-full px-4 py-3 rounded-2xl bg-muted/50 border border-border focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Cover Image URL</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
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
                <div className="flex gap-2">
                  {(['upcoming', 'in-progress', 'completed'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                        status === s
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'bg-muted/50 hover:bg-muted'
                      }`}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1).replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-5 py-3.5 rounded-2xl bg-muted hover:bg-muted/70 font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending || !title.trim()}
                  className="flex-1 px-5 py-3.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isPending ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Trip'}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

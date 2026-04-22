import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Share2, Calendar, Camera, Edit, Trash2 } from 'lucide-react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { TripFormDialog } from '../components/TripFormDialog';
import { DeleteConfirmDialog } from '../components/DeleteConfirmDialog';
import { useTrip, useDeleteTrip } from '@/hooks/useTrips';
import { useTasks } from '@/hooks/useTasks';

function formatDateRange(start: string | null, end: string | null): string {
  if (!start) return 'No date set';
  const s = new Date(start + 'T00:00:00');
  const startStr = s.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  if (!end) return startStr;
  const e = new Date(end + 'T00:00:00');
  const endStr = e.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startStr} – ${endStr}`;
}

export function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: trip, isLoading } = useTrip(id);
  const { data: tasks } = useTasks(id);
  const deleteTrip = useDeleteTrip();

  const [showEditForm, setShowEditForm] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">
          <div className="text-5xl mb-4 animate-pulse">🏔️</div>
          <p className="text-muted-foreground">Loading trip...</p>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
        <div className="max-w-5xl mx-auto px-6 py-20 text-center">
          <div className="text-5xl mb-4">🤔</div>
          <h2 className="text-2xl font-bold mb-2">Trip not found</h2>
          <p className="text-muted-foreground mb-6">This trip may have been deleted.</p>
          <Link
            to="/"
            className="inline-flex px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-semibold"
          >
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const completedTasks = tasks?.filter(t => t.completed).length ?? 0;
  const totalTasks = tasks?.length ?? 0;

  async function handleDelete() {
    await deleteTrip.mutateAsync(trip!.id);
    navigate('/');
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-border"
      >
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="p-2 hover:bg-muted/50 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Trip Details</h1>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowEditForm(true)}
              className="p-2 hover:bg-muted/50 rounded-xl transition-colors"
              title="Edit trip"
            >
              <Edit className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="p-2 hover:bg-red-50 rounded-xl transition-colors text-muted-foreground hover:text-red-600"
              title="Delete trip"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.header>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Header Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-3xl overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.08)] mb-8"
        >
          <div className="relative h-80">
            <ImageWithFallback
              src={trip.image_url || ''}
              alt={trip.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
            <div className="absolute bottom-0 left-0 right-0 p-8">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-4 py-1.5 rounded-full bg-primary text-primary-foreground text-sm font-semibold">
                  {trip.status.charAt(0).toUpperCase() + trip.status.slice(1).replace('-', ' ')}
                </span>
              </div>
              <h2 className="text-4xl font-bold text-white mb-4 drop-shadow-lg">{trip.title}</h2>
              <div className="flex items-center gap-6 text-white/95">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  <span className="font-medium">{formatDateRange(trip.start_date, trip.end_date)}</span>
                </div>
                {trip.people.length > 0 && (
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {trip.people.slice(0, 4).map((person) => (
                        <div
                          key={person}
                          className="w-9 h-9 rounded-full bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center text-white text-sm font-bold border-2 border-white shadow-md"
                        >
                          {person.charAt(0).toUpperCase()}
                        </div>
                      ))}
                    </div>
                    <span className="font-medium">{trip.people.length} adventurer{trip.people.length !== 1 ? 's' : ''}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-6">
            <div className="grid grid-cols-2 gap-3">
              <Link
                to={`/planning/${trip.id}`}
                className="px-5 py-3.5 bg-muted hover:bg-muted/70 rounded-2xl font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] text-center"
              >
                📋 Plan ({completedTasks}/{totalTasks})
              </Link>
              <button className="flex items-center justify-center gap-2 px-5 py-3.5 bg-gradient-to-br from-primary to-accent hover:from-primary/90 hover:to-accent/90 text-white rounded-2xl font-semibold transition-all shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98]">
                <Share2 className="w-4 h-4" />
                Share
              </button>
            </div>
          </div>
        </motion.div>

        {/* Itinerary */}
        {trip.itinerary && trip.itinerary.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mb-8"
          >
            <h3 className="text-2xl font-bold mb-6">Itinerary</h3>
            <div className="space-y-4">
              {trip.itinerary.map((day, dayIndex) => (
                <motion.div
                  key={day.day}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.2 + dayIndex * 0.1 }}
                  className="bg-white rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.1)] transition-shadow"
                >
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                      <span className="text-white font-bold text-sm">{dayIndex + 1}</span>
                    </div>
                    <h4 className="text-lg font-bold">{day.day}</h4>
                  </div>
                  <div className="space-y-2.5 ml-1">
                    {day.activities.map((activity, actIndex) => (
                      <div
                        key={actIndex}
                        className="flex items-start gap-3.5 p-3 rounded-xl hover:bg-muted/30 transition-colors group cursor-pointer"
                      >
                        <div className="mt-1.5">
                          {activity.hasPhoto ? (
                            <div className="w-5 h-5 rounded-lg bg-accent/20 flex items-center justify-center">
                              <Camera className="w-3.5 h-3.5 text-accent" />
                            </div>
                          ) : (
                            <div className="w-2 h-2 rounded-full bg-primary/40 mt-1"></div>
                          )}
                        </div>
                        <p className="flex-1 text-sm leading-relaxed">{activity.text}</p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Notes */}
        {trip.notes && trip.notes.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-gradient-to-br from-[#FFF9E6] via-[#FFF3D6] to-[#FFE8C5] rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)] border border-[#FFD580]/30"
          >
            <div className="flex items-center gap-2 mb-5">
              <div className="text-2xl">💡</div>
              <h3 className="text-lg font-bold">Notes</h3>
            </div>
            <ul className="space-y-3">
              {trip.notes.map((note, index) => (
                <li key={index} className="flex items-start gap-3 p-3 rounded-xl bg-white/60 backdrop-blur-sm">
                  <span className="text-xl flex-shrink-0">•</span>
                  <span className="text-sm leading-relaxed">{note}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}

        {/* Empty state if no itinerary and no notes */}
        {(!trip.itinerary || trip.itinerary.length === 0) && (!trip.notes || trip.notes.length === 0) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-white rounded-3xl p-12 shadow-[0_1px_3px_rgba(0,0,0,0.08)] text-center"
          >
            <div className="text-5xl mb-4">📝</div>
            <h3 className="text-xl font-bold mb-2">Start planning!</h3>
            <p className="text-muted-foreground mb-6">Add tasks and itinerary to organize your trip.</p>
            <Link
              to={`/planning/${trip.id}`}
              className="inline-flex px-6 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white font-semibold shadow-md"
            >
              Open Planning Board
            </Link>
          </motion.div>
        )}
      </div>

      <TripFormDialog open={showEditForm} onClose={() => setShowEditForm(false)} trip={trip} />
      <DeleteConfirmDialog
        open={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete Trip"
        description={`Are you sure you want to delete "${trip.title}"? This will also delete all tasks associated with this trip. This action cannot be undone.`}
        isPending={deleteTrip.isPending}
      />
    </div>
  );
}

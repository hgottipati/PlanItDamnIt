import { motion } from 'motion/react';
import { CheckCircle2, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAllUpcomingTasks } from '@/hooks/useTasks';
import { useTrips } from '@/hooks/useTrips';

export function AllTasksPage() {
  const { data: upcomingTasks, isLoading } = useAllUpcomingTasks();
  const { data: trips } = useTrips();

  const tripsWithTasks = trips?.filter(t => t.status !== 'completed') ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
      <motion.header
        initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/90 border-b border-border/50 safe-top"
      >
        <div className="max-w-4xl mx-auto px-6 py-5">
          <h1 className="text-2xl font-bold">Planning</h1>
          <p className="text-sm text-muted-foreground mt-1">Your upcoming tasks across all trips</p>
        </div>
      </motion.header>

      <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Upcoming Tasks */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="text-xl font-bold mb-4">Upcoming Tasks</h2>
          {isLoading ? (
            <div className="bg-white rounded-3xl p-6 shadow-sm animate-pulse space-y-4">
              {[1,2,3].map(i => <div key={i} className="h-10 bg-muted rounded-xl" />)}
            </div>
          ) : !upcomingTasks?.length ? (
            <div className="bg-white rounded-3xl p-8 shadow-sm text-center">
              <div className="text-4xl mb-3">✅</div>
              <p className="text-muted-foreground">No pending tasks. You're all caught up!</p>
            </div>
          ) : (
            <div className="bg-white rounded-3xl shadow-sm divide-y divide-border/50">
              {upcomingTasks.map((task, i) => (
                <motion.div key={task.id}
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex items-center gap-4 p-4 first:rounded-t-3xl last:rounded-b-3xl hover:bg-muted/20 transition-colors"
                >
                  <Circle className="w-5 h-5 text-border flex-shrink-0" strokeWidth={2} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{task.title}</p>
                    {task.trips && (
                      <p className="text-xs text-muted-foreground">{task.trips.title}</p>
                    )}
                  </div>
                  {task.due_date && (
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {new Date(task.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </motion.section>

        {/* Jump to trip planning board */}
        {tripsWithTasks.length > 0 && (
          <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <h2 className="text-xl font-bold mb-4">Trip Planning Boards</h2>
            <div className="space-y-3">
              {tripsWithTasks.map((trip, i) => (
                <Link key={trip.id} to={`/planning/${trip.id}`}>
                  <motion.div
                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.1 + i * 0.05 }}
                    whileHover={{ x: 4 }}
                    className="flex items-center gap-4 bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary/15 to-accent/15 flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{trip.title}</p>
                      {trip.location && <p className="text-sm text-muted-foreground">{trip.location}</p>}
                    </div>
                    <span className="text-sm text-muted-foreground">Open →</span>
                  </motion.div>
                </Link>
              ))}
            </div>
          </motion.section>
        )}
      </div>
    </div>
  );
}

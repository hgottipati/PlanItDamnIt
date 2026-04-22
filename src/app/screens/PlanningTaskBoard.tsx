import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Plus, Sparkles } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTrip } from '@/hooks/useTrips';
import { useTasks, useUpdateTask, useDeleteTask, useCreateTask } from '@/hooks/useTasks';
import { useGenerateTasks } from '@/hooks/useAI';
import { TasksResultDialog, type AITask } from '../components/AIResultDialog';
import { TaskFormDialog } from '../components/TaskFormDialog';

function formatDate(date: string | null): string {
  if (!date) return '';
  return new Date(date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function PlanningTaskBoard() {
  const { tripId } = useParams<{ tripId: string }>();
  const navigate = useNavigate();
  const { data: trip } = useTrip(tripId);
  const { data: tasks, isLoading } = useTasks(tripId);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const createTask = useCreateTask();
  const aiTasks = useGenerateTasks();
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [aiGeneratedTasks, setAiGeneratedTasks] = useState<AITask[] | null>(null);

  async function handleGenerateTasks() {
    if (!trip || !tripId) return;
    setShowAIDialog(true);
    setAiGeneratedTasks(null);
    const result = await aiTasks.generate({
      title: trip.title,
      location: trip.location,
      startDate: trip.start_date,
      endDate: trip.end_date,
    });
    setAiGeneratedTasks(result);
  }

  async function applyAITasks(selected: AITask[]) {
    if (!tripId) return;
    for (const task of selected) {
      await createTask.mutateAsync({ trip_id: tripId, title: task.title, category: task.category });
    }
    setShowAIDialog(false);
    setAiGeneratedTasks(null);
  }

  const completedTasks = tasks?.filter(t => t.completed) ?? [];
  const incompleteTasks = tasks?.filter(t => !t.completed) ?? [];
  const totalTasks = tasks?.length ?? 0;

  function toggleTask(taskId: string, currentCompleted: boolean) {
    if (!tripId) return;
    updateTask.mutate({ id: taskId, tripId, completed: !currentCompleted });
  }

  function handleDeleteTask(taskId: string) {
    if (!tripId) return;
    deleteTask.mutate({ id: taskId, tripId });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[#F0FAF6] to-[#E8F4F8]">
      {/* Header */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 border-b border-border safe-top"
      >
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate(tripId ? `/trips/${tripId}` : '/')} className="p-2 hover:bg-muted/50 rounded-xl transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Planning</h1>
          <div className="w-9"></div>
        </div>
      </motion.header>

      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-8 bg-white rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.08)]"
        >
          <div className="flex items-start gap-4 mb-4">
            <div className="text-4xl">📋</div>
            <div className="flex-1">
              <h2 className="text-3xl font-bold mb-1">{trip?.title ?? 'Loading...'}</h2>
              <p className="text-muted-foreground">
                {completedTasks.length} of {totalTasks} tasks completed
                {trip?.start_date && ` • Target: ${formatDate(trip.start_date)}`}
              </p>
            </div>
          </div>
          {totalTasks > 0 && (
            <div className="mt-5 h-3 bg-muted rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${totalTasks > 0 ? (completedTasks.length / totalTasks) * 100 : 0}%` }}
                transition={{ duration: 0.8, delay: 0.3 }}
                className="h-full bg-gradient-to-r from-primary via-accent to-secondary rounded-full"
              ></motion.div>
            </div>
          )}
        </motion.div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-3xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.08)] animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-7 h-7 rounded-xl bg-muted"></div>
                  <div className="flex-1 h-5 bg-muted rounded-lg"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Incomplete Tasks */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mb-6"
            >
              <h3 className="text-xl font-bold mb-4">To Do</h3>
              {incompleteTasks.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 shadow-[0_1px_3px_rgba(0,0,0,0.08)] text-center">
                  <p className="text-muted-foreground">
                    {totalTasks === 0 ? 'No tasks yet. Add your first task!' : 'All done! 🎉'}
                  </p>
                </div>
              ) : (
                <div className="bg-white rounded-3xl shadow-[0_1px_3px_rgba(0,0,0,0.08)] divide-y divide-border/50">
                  {incompleteTasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.2 + index * 0.05 }}
                      className="p-5 hover:bg-muted/20 transition-colors group first:rounded-t-3xl last:rounded-b-3xl"
                    >
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => toggleTask(task.id, task.completed)}
                          className="w-7 h-7 rounded-xl border-2 border-border hover:border-primary transition-all flex-shrink-0 group-hover:scale-110 hover:bg-primary/5"
                        ></button>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{task.title}</p>
                          {task.category && (
                            <p className="text-xs text-muted-foreground">{task.category}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          {task.assigned_to && (
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary via-accent to-secondary flex items-center justify-center text-white text-xs font-bold shadow-sm">
                              {task.assigned_to.charAt(0).toUpperCase()}
                            </div>
                          )}
                          {task.due_date && (
                            <span className="text-sm text-muted-foreground font-medium tabular-nums min-w-[4rem] text-right">
                              {formatDate(task.due_date)}
                            </span>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-500 transition-all"
                            title="Delete task"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Add Task Button */}
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setShowTaskForm(true)}
              className="w-full p-5 rounded-3xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-all flex items-center justify-center gap-2 text-muted-foreground hover:text-primary group"
            >
              <div className="w-8 h-8 rounded-xl bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                <Plus className="w-5 h-5" />
              </div>
              <span className="font-semibold">Add New Task</span>
            </motion.button>

            {/* AI Generate Tasks */}
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.35 }}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={handleGenerateTasks}
              className="w-full mb-8 mt-3 p-4 rounded-3xl bg-gradient-to-br from-violet-50 to-fuchsia-50 border-2 border-violet-200 hover:border-violet-400 hover:from-violet-100 hover:to-fuchsia-100 transition-all flex items-center justify-center gap-2 text-violet-600 group"
            >
              <Sparkles className="w-5 h-5" />
              <span className="font-semibold text-sm">Generate Tasks with AI</span>
            </motion.button>

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.4 }}
              >
                <div className="flex items-center gap-2 mb-4">
                  <h3 className="text-xl font-bold text-muted-foreground">Completed</h3>
                  <div className="text-lg">✨</div>
                </div>
                <div className="bg-white/60 rounded-3xl shadow-[0_1px_3px_rgba(0,0,0,0.05)] divide-y divide-border/50">
                  {completedTasks.map((task, index) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.4 + index * 0.05 }}
                      className="p-5 hover:bg-muted/20 transition-colors group first:rounded-t-3xl last:rounded-b-3xl"
                    >
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => toggleTask(task.id, task.completed)}
                          className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform shadow-sm"
                        >
                          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium line-through text-muted-foreground truncate">{task.title}</p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          {task.assigned_to && (
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground text-xs font-bold">
                              {task.assigned_to.charAt(0).toUpperCase()}
                            </div>
                          )}
                          {task.due_date && (
                            <span className="text-sm text-muted-foreground font-medium tabular-nums min-w-[4rem] text-right">
                              {formatDate(task.due_date)}
                            </span>
                          )}
                          <button
                            onClick={() => handleDeleteTask(task.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-muted-foreground hover:text-red-500 transition-all"
                            title="Delete task"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>

      {tripId && (
        <TaskFormDialog
          open={showTaskForm}
          onClose={() => setShowTaskForm(false)}
          tripId={tripId}
        />
      )}

      <TasksResultDialog
        open={showAIDialog}
        loading={aiTasks.loading}
        error={aiTasks.error}
        tasks={aiGeneratedTasks}
        onApply={applyAITasks}
        onRegenerate={handleGenerateTasks}
        onClose={() => { setShowAIDialog(false); setAiGeneratedTasks(null); }}
      />
    </div>
  );
}

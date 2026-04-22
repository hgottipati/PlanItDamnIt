import { useState, useEffect } from 'react';
import { X, Sparkles, Check, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { ItineraryDay } from '@/types/database';

export interface AITask {
  title: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
}

// ── Spinner used while AI is generating ─────────────────────────────────────
function AISpinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <div className="relative w-14 h-14">
        <div className="absolute inset-0 rounded-full border-4 border-violet-100" />
        <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-violet-500 animate-spin" />
        <Sparkles className="absolute inset-0 m-auto w-5 h-5 text-violet-500 animate-pulse" />
      </div>
      <div className="text-center">
        <p className="font-semibold text-sm">{label}</p>
        <p className="text-xs text-muted-foreground mt-1">Powered by GPT-4o mini</p>
      </div>
    </div>
  );
}

function AIDialogShell({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-2xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AIHeader({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose: () => void }) {
  return (
    <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/50 flex-shrink-0">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
      <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

// ── Itinerary result dialog ───────────────────────────────────────────────────

interface ItineraryResultProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  itinerary: ItineraryDay[] | null;
  hasExisting: boolean;
  onApply: () => void;
  onRegenerate: () => void;
  onClose: () => void;
}

export function ItineraryResultDialog({
  open, loading, error, itinerary, hasExisting, onApply, onRegenerate, onClose,
}: ItineraryResultProps) {
  return (
    <AIDialogShell open={open} onClose={onClose}>
      <AIHeader
        title="AI Generated Itinerary"
        subtitle={!loading && itinerary ? `${itinerary.length} days · review before applying` : undefined}
        onClose={onClose}
      />

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {loading && <AISpinner label="Generating your itinerary…" />}

        {error && !loading && (
          <div className="p-6 text-center">
            <div className="text-4xl mb-3">⚠️</div>
            <p className="font-semibold text-sm text-red-600 mb-1">Generation failed</p>
            <p className="text-xs text-muted-foreground mb-4">{error}</p>
            <button onClick={onRegenerate} className="flex items-center gap-2 mx-auto px-4 py-2 rounded-xl bg-muted hover:bg-muted/70 text-sm font-medium">
              <RefreshCw className="w-3.5 h-3.5" /> Try again
            </button>
          </div>
        )}

        {itinerary && !loading && (
          <div className="p-5 space-y-4">
            {hasExisting && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                <span>⚠️</span>
                <span>This will <strong>replace</strong> your existing itinerary. Your tasks are not affected.</span>
              </div>
            )}
            {itinerary.map((day, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="bg-[#F7F8FA] rounded-2xl p-4"
              >
                <div className="flex items-center gap-2.5 mb-3">
                  <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center flex-shrink-0">
                    <span className="text-white font-bold text-xs">{i + 1}</span>
                  </div>
                  <h4 className="font-bold text-sm">{day.day}</h4>
                </div>
                <ul className="space-y-2 ml-1">
                  {day.activities.map((act, j) => (
                    <li key={j} className="flex items-start gap-2 text-xs text-foreground/75">
                      <span className="flex-shrink-0 mt-0.5">{act.hasPhoto ? '📸' : '•'}</span>
                      <span className="leading-relaxed">{act.text}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {itinerary && !loading && (
        <div className="flex gap-2 px-5 py-4 border-t border-border/50 flex-shrink-0">
          <button onClick={onRegenerate}
            className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-muted hover:bg-muted/70 text-sm font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Regenerate
          </button>
          <button onClick={onApply}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-semibold text-sm shadow-md hover:shadow-lg transition-all"
          >
            <Check className="w-4 h-4" /> Apply Itinerary
          </button>
        </div>
      )}
    </AIDialogShell>
  );
}

// ── Tasks result dialog ───────────────────────────────────────────────────────

const PRIORITY_COLORS: Record<string, string> = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-amber-100 text-amber-700',
  low: 'bg-green-100 text-green-700',
};

interface TasksResultProps {
  open: boolean;
  loading: boolean;
  error: string | null;
  tasks: AITask[] | null;
  onApply: (selected: AITask[]) => void;
  onRegenerate: () => void;
  onClose: () => void;
}

export function TasksResultDialog({
  open, loading, error, tasks, onApply, onRegenerate, onClose,
}: TasksResultProps) {
  const [selected, setSelected] = useState<Set<number>>(new Set());

  // Select all when tasks load
  useEffect(() => {
    if (tasks) setSelected(new Set(tasks.map((_, i) => i)));
  }, [tasks]);

  function toggleAll() {
    if (!tasks) return;
    setSelected(selected.size === tasks.length ? new Set() : new Set(tasks.map((_, i) => i)));
  }

  function toggle(i: number) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  }

  return (
    <AIDialogShell open={open} onClose={onClose}>
      <AIHeader
        title="AI Generated Tasks"
        subtitle={tasks && !loading ? `${selected.size} of ${tasks.length} selected` : undefined}
        onClose={onClose}
      />

      <div className="flex-1 overflow-y-auto scrollbar-hide">
        {loading && <AISpinner label="Building your task list…" />}

        {error && !loading && (
          <div className="p-6 text-center">
            <p className="text-xs text-red-600 mb-3">{error}</p>
            <button onClick={onRegenerate} className="flex items-center gap-2 mx-auto px-4 py-2 rounded-xl bg-muted text-sm font-medium">
              <RefreshCw className="w-3.5 h-3.5" /> Try again
            </button>
          </div>
        )}

        {tasks && !loading && (
          <div className="p-4 space-y-2">
            <button onClick={toggleAll} className="text-xs text-violet-600 font-medium hover:underline mb-1 block">
              {selected.size === tasks.length ? 'Deselect all' : 'Select all'}
            </button>
            {tasks.map((task, i) => (
              <button key={i} onClick={() => toggle(i)}
                className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-all border-2 ${
                  selected.has(i) ? 'border-violet-300 bg-violet-50' : 'border-transparent bg-[#F7F8FA] hover:border-violet-200'
                }`}
              >
                <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 transition-all ${
                  selected.has(i) ? 'bg-violet-500 border-violet-500' : 'border-2 border-border bg-white'
                }`}>
                  {selected.has(i) && <Check className="w-3 h-3 text-white" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{task.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">{task.category}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${PRIORITY_COLORS[task.priority] ?? 'bg-muted text-muted-foreground'}`}>
                      {task.priority}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {tasks && !loading && (
        <div className="flex gap-2 px-5 py-4 border-t border-border/50 flex-shrink-0">
          <button onClick={onRegenerate} className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-muted hover:bg-muted/70 text-sm font-medium">
            <RefreshCw className="w-3.5 h-3.5" /> Redo
          </button>
          <button
            onClick={() => onApply(tasks.filter((_, i) => selected.has(i)))}
            disabled={selected.size === 0}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 text-white font-semibold text-sm shadow-md disabled:opacity-40"
          >
            <Check className="w-4 h-4" />
            Add {selected.size} Task{selected.size !== 1 ? 's' : ''}
          </button>
        </div>
      )}
    </AIDialogShell>
  );
}

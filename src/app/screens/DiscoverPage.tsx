import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Heart, RotateCcw, Sliders, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_DISCOVERY_PREFS,
  useDiscoveryPrefs,
  useUpdateDiscoveryPrefs,
  useDiscoveryDeck,
  useDiscoveryHistory,
  useRecordVerdict,
  useUndoLastSwipe,
} from '@/hooks/useDiscovery';
import { SwipeDeck, type SwipeDeckHandle } from '../components/discover/SwipeDeck';
import { DiscoveryPreferencesDialog } from '../components/discover/DiscoveryPreferencesDialog';
import type { DestinationCard, DiscoveryPrefs, DiscoveryVerdict } from '@/types/database';
import { haptic } from '@/lib/haptics';

export function DiscoverPage() {
  const prefsQuery = useDiscoveryPrefs();
  const updatePrefs = useUpdateDiscoveryPrefs();
  const history = useDiscoveryHistory();
  const recordVerdict = useRecordVerdict();
  const undoLast = useUndoLastSwipe();

  const prefs: DiscoveryPrefs = prefsQuery.data ?? DEFAULT_DISCOVERY_PREFS;
  const deck = useDiscoveryDeck({ prefs, limit: 15 });

  const deckRef = useRef<SwipeDeckHandle | null>(null);
  const [showPrefs, setShowPrefs] = useState(false);
  const [toast, setToast] = useState<{ card: DestinationCard } | null>(null);

  // Auto-dismiss toast.
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  const handleSwipe = (card: DestinationCard, verdict: DiscoveryVerdict) => {
    recordVerdict.mutate({ card, verdict });
    if (verdict === 'planit') setToast({ card });
  };

  const handleUndo = () => {
    const last = history.data?.[0];
    if (!last) return;
    haptic('tap');
    undoLast.mutate(last);
  };

  const handleSavePrefs = async (next: DiscoveryPrefs) => {
    await updatePrefs.mutateAsync(next);
    setShowPrefs(false);
  };

  const loading = prefsQuery.isLoading || deck.isLoading || history.isLoading;
  const cards = deck.data ?? [];
  const hasCards = cards.length > 0;
  const canUndo = (history.data?.length ?? 0) > 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#F7F8FA] via-[#F7F8FA] to-[#EEF2F1]">
      {/* Header */}
      <motion.header
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="sticky top-0 z-40 backdrop-blur-xl bg-white/80 border-b border-border/50 safe-top"
      >
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            to="/ideas"
            className="w-9 h-9 rounded-full bg-muted/60 hover:bg-muted flex items-center justify-center transition-colors"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary" />
              <h1 className="text-lg font-bold leading-none">PlanIt / DamnIt</h1>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Swipe right to save to your dream list.
            </p>
          </div>
          <button
            onClick={() => setShowPrefs(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-full bg-muted/60 hover:bg-muted text-xs font-semibold transition-colors"
          >
            <Sliders className="w-3.5 h-3.5" />
            Tune
          </button>
        </div>
      </motion.header>

      {/* Deck area */}
      <div className="max-w-2xl mx-auto px-4 py-4">
        <div className="relative mx-auto aspect-[3/4.2] w-full max-w-[380px]">
          {loading ? (
            <div className="absolute inset-0 rounded-3xl bg-muted/50 animate-pulse" />
          ) : hasCards ? (
            <SwipeDeck ref={deckRef} cards={cards} onSwipe={handleSwipe} />
          ) : (
            <EmptyState onTune={() => setShowPrefs(true)} hasHistory={canUndo} />
          )}
        </div>

        {/* Action buttons */}
        {hasCards && (
          <div className="flex items-center justify-center gap-4 mt-6">
            <ActionButton
              label="Undo"
              onClick={handleUndo}
              disabled={!canUndo || undoLast.isPending}
              tone="neutral"
              size="sm"
            >
              <RotateCcw className="w-4 h-4" />
            </ActionButton>

            <ActionButton
              label="Damn it"
              onClick={() => deckRef.current?.swipe('damnit')}
              tone="danger"
              size="lg"
            >
              <X className="w-7 h-7" strokeWidth={2.5} />
            </ActionButton>

            <ActionButton
              label="Plan it"
              onClick={() => deckRef.current?.swipe('planit')}
              tone="success"
              size="lg"
            >
              <Heart className="w-6 h-6" fill="currentColor" />
            </ActionButton>

            <div className="w-10" aria-hidden /> {/* symmetry spacer */}
          </div>
        )}

        {/* Footer hint */}
        {hasCards && (
          <p className="text-center text-[11px] text-muted-foreground/80 mt-4">
            {cards.length} card{cards.length !== 1 ? 's' : ''} in this batch · drag or tap to swipe
          </p>
        )}
      </div>

      {/* Preferences dialog */}
      <DiscoveryPreferencesDialog
        open={showPrefs}
        initial={prefs}
        onClose={() => setShowPrefs(false)}
        onSave={handleSavePrefs}
        saving={updatePrefs.isPending}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', damping: 22 }}
            className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-50 bg-[#1A2E2A] text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 max-w-[90%]"
          >
            <Heart className="w-4 h-4 text-rose-300" fill="currentColor" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{toast.card.title} saved</p>
              <p className="text-[11px] text-white/70 truncate">Added to your Dream List</p>
            </div>
            <Link
              to="/ideas"
              className="text-xs font-bold text-emerald-300 hover:text-emerald-200 flex-shrink-0"
            >
              View →
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Small pieces ──────────────────────────────────────────────────────────
interface ActionButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone: 'success' | 'danger' | 'neutral';
  size: 'sm' | 'lg';
  children: React.ReactNode;
}

function ActionButton({ label, onClick, disabled, tone, size, children }: ActionButtonProps) {
  const sizeClass = size === 'lg' ? 'w-16 h-16' : 'w-10 h-10';
  const toneClass =
    tone === 'success'
      ? 'bg-white text-emerald-500 ring-2 ring-emerald-200 hover:ring-emerald-300 shadow-lg shadow-emerald-500/20'
      : tone === 'danger'
      ? 'bg-white text-rose-500 ring-2 ring-rose-200 hover:ring-rose-300 shadow-lg shadow-rose-500/20'
      : 'bg-white text-muted-foreground ring-1 ring-border hover:ring-border/80 shadow-sm';
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: disabled ? 1 : 1.05 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`${sizeClass} ${toneClass} rounded-full flex items-center justify-center transition-all disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      {children}
    </motion.button>
  );
}

function EmptyState({ onTune, hasHistory }: { onTune: () => void; hasHistory: boolean }) {
  return (
    <div className="absolute inset-0 rounded-3xl border-2 border-dashed border-border/60 flex flex-col items-center justify-center p-8 text-center bg-white/50">
      <div className="text-5xl mb-3">{hasHistory ? '🎉' : '🧭'}</div>
      <h3 className="text-lg font-bold">
        {hasHistory ? 'You\u2019ve seen everything' : 'No matches yet'}
      </h3>
      <p className="text-sm text-muted-foreground mt-2 max-w-xs">
        {hasHistory
          ? 'Nice work. New destinations land every few weeks, or tune your vibes to see things you might\u2019ve filtered out.'
          : 'Try loosening your filters — we might have something perfect hiding just outside them.'}
      </p>
      <button
        onClick={onTune}
        className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-gradient-to-br from-primary to-accent text-white text-sm font-bold shadow-md"
      >
        <Sliders className="w-4 h-4" /> Change vibes
      </button>
    </div>
  );
}

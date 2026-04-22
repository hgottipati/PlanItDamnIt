import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Check } from 'lucide-react';
import type {
  DiscoveryBudget,
  DiscoveryLength,
  DiscoveryPrefs,
  DiscoveryWhen,
} from '@/types/database';

const VIBE_OPTIONS: Array<{ id: string; label: string; emoji: string }> = [
  { id: 'adventure', label: 'Adventure', emoji: '🏔️' },
  { id: 'nature',    label: 'Nature',    emoji: '🌲' },
  { id: 'beach',     label: 'Beach',     emoji: '🏖️' },
  { id: 'city',      label: 'City',      emoji: '🏙️' },
  { id: 'food',      label: 'Food',      emoji: '🍜' },
  { id: 'cultural',  label: 'Cultural',  emoji: '🛕' },
  { id: 'road-trip', label: 'Road trip', emoji: '🚐' },
  { id: 'off-grid',  label: 'Off-grid',  emoji: '🏕️' },
];

const LENGTH_OPTIONS: Array<{ id: DiscoveryLength | 'flexible'; label: string; sub: string }> = [
  { id: 'weekend',  label: 'Weekend',  sub: '2–3 days' },
  { id: 'week',     label: '~ 1 week', sub: '5–8 days' },
  { id: 'long',     label: 'Longer',   sub: '10+ days' },
  { id: 'flexible', label: 'Flexible', sub: 'show me anything' },
];

const BUDGET_OPTIONS: Array<{ id: DiscoveryBudget | 'flexible'; label: string; sub: string }> = [
  { id: 'shoestring',  label: 'Shoestring',  sub: 'hostels, street food' },
  { id: 'comfortable', label: 'Comfortable', sub: 'mid-range, nice dinners' },
  { id: 'splurge',     label: 'Splurge',     sub: 'treat myself' },
  { id: 'flexible',    label: 'Flexible',    sub: 'depends on the trip' },
];

const WHEN_OPTIONS: Array<{ id: DiscoveryWhen; label: string; sub: string }> = [
  { id: 'next_3mo',  label: 'Next 3 months', sub: 'in-season now' },
  { id: 'this_year', label: 'This year',     sub: 'sometime in the next 12 mo' },
  { id: 'anytime',   label: 'Anytime',       sub: 'just show me dreams' },
];

interface DiscoveryPreferencesDialogProps {
  open: boolean;
  initial: DiscoveryPrefs;
  onClose: () => void;
  onSave: (prefs: DiscoveryPrefs) => void;
  /** Whether saving is in-flight (disables the confirm button). */
  saving?: boolean;
}

export function DiscoveryPreferencesDialog({
  open,
  initial,
  onClose,
  onSave,
  saving = false,
}: DiscoveryPreferencesDialogProps) {
  const [vibes, setVibes] = useState<string[]>(initial.vibes);
  const [length, setLength] = useState<DiscoveryPrefs['length']>(initial.length);
  const [budget, setBudget] = useState<DiscoveryPrefs['budget']>(initial.budget);
  const [when, setWhen] = useState<DiscoveryPrefs['when']>(initial.when);

  useEffect(() => {
    if (open) {
      setVibes(initial.vibes);
      setLength(initial.length);
      setBudget(initial.budget);
      setWhen(initial.when);
    }
  }, [open, initial]);

  const toggleVibe = (id: string) => {
    setVibes((prev) => (prev.includes(id) ? prev.filter((v) => v !== id) : [...prev, id]));
  };

  const handleSave = () => {
    onSave({ vibes, length, budget, when });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg bg-white rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-border/50 flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold">What are you in the mood for?</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tune the deck. You can change this anytime.
                </p>
              </div>
              <button
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-muted flex items-center justify-center transition-colors flex-shrink-0 ml-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1 scrollbar-hide p-5 space-y-6">
              {/* Vibes */}
              <section>
                <h3 className="text-sm font-bold mb-2">Vibes</h3>
                <p className="text-xs text-muted-foreground mb-3">Pick any that call to you. Leave empty for surprise me.</p>
                <div className="flex flex-wrap gap-2">
                  {VIBE_OPTIONS.map((v) => {
                    const active = vibes.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => toggleVibe(v.id)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          active
                            ? 'bg-gradient-to-br from-primary to-accent text-white shadow-sm'
                            : 'bg-muted/60 hover:bg-muted text-foreground'
                        }`}
                      >
                        <span>{v.emoji}</span>
                        <span>{v.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Length */}
              <RadioGroup
                title="Trip length"
                value={length}
                onChange={setLength}
                options={LENGTH_OPTIONS}
              />

              {/* Budget */}
              <RadioGroup
                title="Budget"
                value={budget}
                onChange={setBudget}
                options={BUDGET_OPTIONS}
              />

              {/* When */}
              <RadioGroup
                title="When"
                value={when}
                onChange={setWhen}
                options={WHEN_OPTIONS}
              />
            </div>

            {/* Footer */}
            <div className="flex items-center gap-3 p-4 border-t border-border/50 flex-shrink-0 bg-white/80 backdrop-blur">
              <button
                onClick={onClose}
                className="flex-1 py-3 rounded-2xl bg-muted text-sm font-semibold hover:bg-muted/80 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 flex items-center justify-center gap-1.5 py-3 rounded-2xl bg-gradient-to-br from-primary to-accent text-white text-sm font-bold shadow-md disabled:opacity-60"
              >
                <Check className="w-4 h-4" />
                {saving ? 'Saving…' : 'Start swiping'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ── Small typed radio-group helper ────────────────────────────────────────
interface RadioGroupProps<T extends string> {
  title: string;
  value: T;
  onChange: (v: T) => void;
  options: Array<{ id: T; label: string; sub: string }>;
}

function RadioGroup<T extends string>({ title, value, onChange, options }: RadioGroupProps<T>) {
  return (
    <section>
      <h3 className="text-sm font-bold mb-2">{title}</h3>
      <div className="grid grid-cols-2 gap-2">
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`text-left px-4 py-3 rounded-2xl border transition-all ${
                active
                  ? 'border-primary bg-primary/5 shadow-sm'
                  : 'border-border bg-muted/40 hover:bg-muted'
              }`}
            >
              <div className={`text-sm font-semibold ${active ? 'text-primary' : ''}`}>{opt.label}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">{opt.sub}</div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

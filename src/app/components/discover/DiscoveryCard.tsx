import { MapPin, Sparkles, Wallet, Clock } from 'lucide-react';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import type { DestinationCard } from '@/types/database';

const BUDGET_LABEL: Record<NonNullable<DestinationCard['budget']>, string> = {
  shoestring: 'Shoestring',
  comfortable: 'Comfortable',
  splurge: 'Splurge',
};

const LENGTH_LABEL: Record<NonNullable<DestinationCard['typical_length']>, string> = {
  weekend: 'Weekend',
  week: '≈ 1 week',
  long: '10+ days',
};

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthRange(months: number[]): string {
  if (!months || months.length === 0) return 'Year-round';
  if (months.length === 12) return 'Year-round';
  // Find contiguous runs (handling wrap-around).
  const sorted = [...months].sort((a, b) => a - b);
  const runs: number[][] = [];
  let current: number[] = [sorted[0]];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === sorted[i - 1] + 1) current.push(sorted[i]);
    else { runs.push(current); current = [sorted[i]]; }
  }
  runs.push(current);
  // Merge wrap-around (e.g. Dec + Jan).
  if (runs.length > 1 && runs[0][0] === 1 && runs[runs.length - 1][runs[runs.length - 1].length - 1] === 12) {
    const last = runs.pop()!;
    runs[0] = [...last, ...runs[0]];
  }
  return runs
    .map((r) => (r.length === 1 ? MONTH_ABBR[r[0] - 1] : `${MONTH_ABBR[r[0] - 1]}–${MONTH_ABBR[r[r.length - 1] - 1]}`))
    .join(' · ');
}

interface DiscoveryCardProps {
  card: DestinationCard;
  /** -1 ≤ x ≤ 1 — current drag fraction, drives label overlays. */
  swipe?: number;
}

export function DiscoveryCard({ card, swipe = 0 }: DiscoveryCardProps) {
  const planitOpacity = Math.max(0, Math.min(1, swipe * 2));
  const damnitOpacity = Math.max(0, Math.min(1, -swipe * 2));

  return (
    <div className="w-full h-full rounded-3xl overflow-hidden bg-white shadow-[0_20px_60px_-20px_rgba(26,46,42,0.45)] relative select-none">
      {/* Hero */}
      <div className="absolute inset-0">
        <ImageWithFallback
          src={card.hero_image_url}
          alt={card.title}
          fallbackEmoji="🌍"
          fallbackLabel={card.country ?? undefined}
          className="w-full h-full object-cover"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />
      </div>

      {/* Swipe overlays */}
      <div
        className="absolute top-8 left-8 rotate-[-12deg] rounded-2xl border-[3px] border-emerald-400 px-4 py-1.5 pointer-events-none"
        style={{ opacity: planitOpacity }}
      >
        <span className="text-emerald-400 font-black text-2xl tracking-widest">PLAN IT</span>
      </div>
      <div
        className="absolute top-8 right-8 rotate-[12deg] rounded-2xl border-[3px] border-rose-400 px-4 py-1.5 pointer-events-none"
        style={{ opacity: damnitOpacity }}
      >
        <span className="text-rose-400 font-black text-2xl tracking-widest">DAMN IT</span>
      </div>

      {/* Top chips */}
      <div className="absolute top-5 left-5 right-5 flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-semibold">
          <MapPin className="w-3.5 h-3.5" />
          <span>{card.country ?? card.region ?? 'On Earth'}</span>
        </div>
        {card.budget && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-semibold">
            <Wallet className="w-3.5 h-3.5" />
            <span>{BUDGET_LABEL[card.budget]}</span>
          </div>
        )}
      </div>

      {/* Bottom copy */}
      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-white/85 mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{card.subtitle ?? 'Destination'}</span>
        </div>
        <h2 className="text-[32px] leading-[1.05] font-black mb-3 drop-shadow">{card.title}</h2>
        <p className="text-[13.5px] leading-relaxed text-white/90 mb-4 line-clamp-3">{card.pitch}</p>

        {/* Vibe tags */}
        {card.vibes.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-4">
            {card.vibes.slice(0, 4).map((v) => (
              <span key={v} className="px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-semibold uppercase tracking-wider">
                {v}
              </span>
            ))}
          </div>
        )}

        {/* Bottom meta */}
        <div className="flex items-center gap-4 text-[11.5px] text-white/80">
          {card.typical_length && (
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>{LENGTH_LABEL[card.typical_length]}</span>
            </div>
          )}
          <div className="flex items-center gap-1">
            <span className="w-1 h-1 rounded-full bg-white/60" />
            <span>{formatMonthRange(card.best_months)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

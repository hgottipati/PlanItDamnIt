import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthProvider';
import type {
  DestinationCard,
  DiscoveryHistoryRow,
  DiscoveryPrefs,
  DiscoveryVerdict,
  Idea,
} from '@/types/database';

// ── Default prefs ─────────────────────────────────────────────────────────
export const DEFAULT_DISCOVERY_PREFS: DiscoveryPrefs = {
  vibes: [],
  length: 'flexible',
  budget: 'flexible',
  when: 'anytime',
};

// ── Preferences (JSONB on profiles.discovery_prefs) ───────────────────────
export function useDiscoveryPrefs() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['discovery', 'prefs', user?.id],
    queryFn: async (): Promise<DiscoveryPrefs> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('discovery_prefs')
        .eq('id', user!.id)
        .single();
      if (error) throw error;
      const raw = (data as { discovery_prefs: Partial<DiscoveryPrefs> | null } | null)?.discovery_prefs;
      return { ...DEFAULT_DISCOVERY_PREFS, ...(raw ?? {}) };
    },
    enabled: !!user,
    staleTime: 60_000,
  });
}

export function useUpdateDiscoveryPrefs() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (prefs: DiscoveryPrefs) => {
      const { error } = await supabase
        .from('profiles')
        .update({ discovery_prefs: prefs } as never)
        .eq('id', user!.id);
      if (error) throw error;
      return prefs;
    },
    onSuccess: (prefs) => {
      qc.setQueryData(['discovery', 'prefs', user?.id], prefs);
      qc.invalidateQueries({ queryKey: ['discovery', 'deck'] });
    },
  });
}

// ── History (ledger of swipes) ────────────────────────────────────────────
export function useDiscoveryHistory() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['discovery', 'history', user?.id],
    queryFn: async (): Promise<DiscoveryHistoryRow[]> => {
      const { data, error } = await supabase
        .from('discovery_history')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as DiscoveryHistoryRow[];
    },
    enabled: !!user,
  });
}

// ── Deck: ranked, prefs-filtered, unseen cards ───────────────────────────
function monthsMatchWhen(bestMonths: number[], when: DiscoveryPrefs['when']): boolean {
  if (when === 'anytime' || bestMonths.length === 0) return true;
  const now = new Date();
  const thisMonth = now.getMonth() + 1; // 1-12
  if (when === 'this_year') {
    // any best-month from now through December
    return bestMonths.some((m) => m >= thisMonth);
  }
  // next_3mo: the next three months (wrapping around year-end)
  const target = new Set<number>();
  for (let i = 0; i < 3; i++) {
    target.add(((thisMonth - 1 + i) % 12) + 1);
  }
  return bestMonths.some((m) => target.has(m));
}

function scoreCard(card: DestinationCard, prefs: DiscoveryPrefs): number {
  let score = 0;
  if (prefs.vibes.length > 0) {
    const overlap = card.vibes.filter((v) => prefs.vibes.includes(v)).length;
    score += overlap * 3;
    // Soft penalty for zero-overlap when user expressed vibes (keeps deck relevant).
    if (overlap === 0) score -= 2;
  }
  if (prefs.budget !== 'flexible' && card.budget === prefs.budget) score += 2;
  if (prefs.length !== 'flexible' && card.typical_length === prefs.length) score += 2;
  if (monthsMatchWhen(card.best_months, prefs.when)) score += 1;
  return score;
}

export interface UseDiscoveryDeckOptions {
  prefs: DiscoveryPrefs;
  limit?: number;
}

export function useDiscoveryDeck({ prefs, limit = 15 }: UseDiscoveryDeckOptions) {
  const { user } = useAuth();
  const history = useDiscoveryHistory();

  return useQuery({
    queryKey: [
      'discovery',
      'deck',
      user?.id,
      prefs,
      // Re-derive when the history set size changes. We don't key on every id
      // to avoid thrashing — we re-fetch after each swipe via explicit invalidation.
      history.data?.length ?? 0,
    ],
    queryFn: async (): Promise<DestinationCard[]> => {
      const { data, error } = await supabase
        .from('destination_cards')
        .select('*')
        .eq('active', true);
      if (error) throw error;
      const all = (data ?? []) as DestinationCard[];
      const seen = new Set((history.data ?? []).map((h) => h.card_id));

      // Hard filters on budget/length when user committed to a preference.
      const filtered = all.filter((c) => {
        if (seen.has(c.id)) return false;
        if (prefs.budget !== 'flexible' && c.budget && c.budget !== prefs.budget) {
          // Allow splurge-pref to also see 'comfortable' (cheaper trips), but
          // filter strictly in the other directions for authenticity.
          if (!(prefs.budget === 'splurge' && c.budget === 'comfortable')) return false;
        }
        if (prefs.length !== 'flexible' && c.typical_length && c.typical_length !== prefs.length) {
          return false;
        }
        if (!monthsMatchWhen(c.best_months, prefs.when)) return false;
        return true;
      });

      // If filters leave us too thin, fall back to all-unseen so we always have a deck.
      const pool = filtered.length >= 5 ? filtered : all.filter((c) => !seen.has(c.id));

      // Stable-ish ranking: score, then deterministic jitter via id hash.
      const scored = pool
        .map((c) => ({ c, s: scoreCard(c, prefs) + (hashTo01(c.id) - 0.5) * 0.8 }))
        .sort((a, b) => b.s - a.s)
        .slice(0, limit)
        .map((x) => x.c);

      return scored;
    },
    enabled: !!user && !history.isLoading,
    staleTime: 30_000,
  });
}

function hashTo01(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return ((h >>> 0) % 10_000) / 10_000;
}

// ── Record a swipe (+ create idea on PlanIt) ──────────────────────────────
export interface RecordVerdictArgs {
  card: DestinationCard;
  verdict: DiscoveryVerdict;
}

export interface RecordVerdictResult {
  card: DestinationCard;
  verdict: DiscoveryVerdict;
  idea?: Idea;
}

function cardToIdeaInsert(card: DestinationCard, userId: string) {
  // Pick a best-guess app-level category from the card's vibes.
  const v = new Set(card.vibes);
  const category =
    v.has('beach') ? 'beach' :
    v.has('adventure') ? 'adventure' :
    v.has('nature') ? 'nature' :
    v.has('city') ? 'city' :
    v.has('food') || v.has('cultural') ? 'culture' :
    'international';

  const location = [card.title, card.country].filter(Boolean).join(', ');

  return {
    user_id: userId,
    title: card.title,
    location,
    country: card.country,
    category,
    tags: card.vibes,
    image_url: card.hero_image_url,
    description: card.pitch,
    latitude: card.latitude,
    longitude: card.longitude,
    status: 'wishlist' as const,
    source: 'discover',
    source_card_id: card.id,
  };
}

export function useRecordVerdict() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ card, verdict }: RecordVerdictArgs): Promise<RecordVerdictResult> => {
      if (!user) throw new Error('Not authenticated');

      // 1. Ledger the swipe (idempotent via primary key).
      const { error: historyError } = await supabase
        .from('discovery_history')
        .upsert({ user_id: user.id, card_id: card.id, verdict } as never, {
          onConflict: 'user_id,card_id',
        });
      if (historyError) throw historyError;

      // 2. On PlanIt, create (or reuse) a wishlist idea.
      let idea: Idea | undefined;
      if (verdict === 'planit') {
        const { data: existing } = await supabase
          .from('ideas')
          .select('*')
          .eq('source_card_id', card.id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (existing) {
          idea = existing as Idea;
        } else {
          const { data, error } = await supabase
            .from('ideas')
            .insert(cardToIdeaInsert(card, user.id) as never)
            .select()
            .single();
          if (error) throw error;
          idea = data as Idea;
        }
      }

      return { card, verdict, idea };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['discovery', 'history'] });
      qc.invalidateQueries({ queryKey: ['discovery', 'deck'] });
      qc.invalidateQueries({ queryKey: ['ideas'] });
    },
  });
}

// ── One-level undo ─────────────────────────────────────────────────────────
export function useUndoLastSwipe() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (row: DiscoveryHistoryRow) => {
      if (!user) throw new Error('Not authenticated');

      // Remove the history entry…
      const { error: delHistoryError } = await supabase
        .from('discovery_history')
        .delete()
        .eq('user_id', user.id)
        .eq('card_id', row.card_id);
      if (delHistoryError) throw delHistoryError;

      // …and any idea it created (only if still untouched — don't nuke a real trip).
      if (row.verdict === 'planit') {
        await supabase
          .from('ideas')
          .delete()
          .eq('user_id', user.id)
          .eq('source_card_id', row.card_id)
          .eq('status', 'wishlist');
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['discovery', 'history'] });
      qc.invalidateQueries({ queryKey: ['discovery', 'deck'] });
      qc.invalidateQueries({ queryKey: ['ideas'] });
    },
  });
}

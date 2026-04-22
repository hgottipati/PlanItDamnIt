import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthProvider';
import type { Trip, TripInsert, TripUpdate } from '@/types/database';

export function useTrips() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['trips', user?.id],
    queryFn: async (): Promise<Trip[]> => {
      // Explicit user_id filter is important: after adding the
      // "anyone can read public trips" RLS policy, multiple SELECT policies
      // OR together — without this filter a signed-in user would see other
      // people's shared trips mixed into their own list.
      const { data, error } = await supabase
        .from('trips')
        .select('*')
        .eq('user_id', user!.id)
        .order('start_date', { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as Trip[];
    },
    enabled: !!user,
  });
}

export function useTrip(id: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['trips', id, user?.id],
    queryFn: async (): Promise<Trip> => {
      // Filter by user_id so the owner's trip-detail view never picks up a
      // public trip owned by someone else — see comment in useTrips.
      const { data, error } = await supabase
        .from('trips')
        .select('*')
        .eq('id', id!)
        .eq('user_id', user!.id)
        .single();
      if (error) throw error;
      return data as Trip;
    },
    enabled: !!user && !!id,
  });
}

/**
 * Fetches a single trip for the public share view. Works regardless of auth —
 * Supabase RLS allows the select only when `is_public = true` (or the caller
 * is the owner), so a private trip will simply return PGRST116 "not found"
 * which the share page renders as a friendly not-found state.
 */
export function usePublicTrip(id: string | undefined) {
  return useQuery({
    queryKey: ['public-trip', id],
    queryFn: async (): Promise<Trip> => {
      const { data, error } = await supabase
        .from('trips')
        .select('*')
        .eq('id', id!)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error('NOT_FOUND');
      return data as Trip;
    },
    enabled: !!id,
    retry: false,
  });
}

export function useCreateTrip() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (trip: TripInsert): Promise<Trip> => {
      const { data, error } = await supabase
        .from('trips')
        .insert({ ...trip, user_id: user!.id } as never)
        .select()
        .single();
      if (error) throw error;
      return data as Trip;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}

export function useUpdateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...updates }: TripUpdate & { id: string }): Promise<Trip> => {
      const { data, error } = await supabase
        .from('trips')
        .update(updates as never)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Trip;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.invalidateQueries({ queryKey: ['trips', data.id] });
    },
  });
}

export function useDeleteTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('trips').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });
}

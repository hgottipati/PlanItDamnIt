import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthProvider';
import type { Task, TaskInsert, TaskUpdate } from '@/types/database';

export function useTasks(tripId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tasks', tripId],
    queryFn: async (): Promise<Task[]> => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('trip_id', tripId!)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Task[];
    },
    enabled: !!user && !!tripId,
  });
}

interface TaskWithTrip extends Task {
  trips: { title: string } | null;
}

export function useAllUpcomingTasks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['tasks', 'upcoming'],
    queryFn: async (): Promise<TaskWithTrip[]> => {
      const { data, error } = await supabase
        .from('tasks')
        .select('*, trips(title)')
        .eq('completed', false)
        .order('due_date', { ascending: true, nullsFirst: false })
        .limit(10);
      if (error) throw error;
      return (data ?? []) as TaskWithTrip[];
    },
    enabled: !!user,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (task: TaskInsert): Promise<Task> => {
      const { data, error } = await supabase
        .from('tasks')
        .insert({ ...task, user_id: user!.id } as never)
        .select()
        .single();
      if (error) throw error;
      return data as Task;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', data.trip_id] });
      queryClient.invalidateQueries({ queryKey: ['tasks', 'upcoming'] });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, tripId, ...updates }: TaskUpdate & { id: string; tripId: string }): Promise<{ tripId: string }> => {
      const { error } = await supabase
        .from('tasks')
        .update(updates as never)
        .eq('id', id);
      if (error) throw error;
      return { tripId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', data.tripId] });
      queryClient.invalidateQueries({ queryKey: ['tasks', 'upcoming'] });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, tripId }: { id: string; tripId: string }) => {
      const { error } = await supabase.from('tasks').delete().eq('id', id);
      if (error) throw error;
      return { tripId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['tasks', data.tripId] });
      queryClient.invalidateQueries({ queryKey: ['tasks', 'upcoming'] });
    },
  });
}

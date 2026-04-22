import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthProvider';
import type { Idea, IdeaInsert, IdeaUpdate } from '@/types/database';

export function useIdeas() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['ideas'],
    queryFn: async (): Promise<Idea[]> => {
      const { data, error } = await supabase
        .from('ideas')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Idea[];
    },
    enabled: !!user,
  });
}

export function useCreateIdea() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (idea: IdeaInsert): Promise<Idea> => {
      const { data, error } = await supabase
        .from('ideas')
        .insert({ ...idea, user_id: user!.id } as never)
        .select()
        .single();
      if (error) throw error;
      return data as Idea;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] }),
  });
}

export function useUpdateIdea() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: IdeaUpdate & { id: string }): Promise<Idea> => {
      const { data, error } = await supabase
        .from('ideas')
        .update(updates as never)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as Idea;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] }),
  });
}

export function useDeleteIdea() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('ideas').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['ideas'] }),
  });
}

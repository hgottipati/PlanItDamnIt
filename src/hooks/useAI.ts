import { useState } from 'react';
import type { ItineraryDay } from '@/types/database';

const AI_ENDPOINT = '/api/ai';

interface AITask {
  title: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
}

interface TripContext {
  title: string;
  location: string | null;
  startDate: string | null;
  endDate: string | null;
  nights?: number | null;
  notes?: string[];
}

interface IdeaContext {
  title: string;
  location: string | null;
  description: string | null;
  tags?: string[];
}

async function callAI<T>(action: string, payload: Record<string, unknown>): Promise<T> {
  const res = await fetch(AI_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `AI request failed (${res.status})`);
  return data as T;
}

export function useGenerateItinerary() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate(trip: TripContext): Promise<ItineraryDay[] | null> {
    setLoading(true);
    setError(null);
    try {
      const { itinerary } = await callAI<{ itinerary: ItineraryDay[] }>('generate-itinerary', { trip });
      return itinerary;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate itinerary');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { generate, loading, error };
}

export function useGenerateTasks() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate(trip: TripContext): Promise<AITask[] | null> {
    setLoading(true);
    setError(null);
    try {
      const { tasks } = await callAI<{ tasks: AITask[] }>('generate-tasks', { trip });
      return tasks;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate tasks');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { generate, loading, error };
}

export function useGenerateTripDetails() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate(trip: TripContext & { people?: string[] }): Promise<import('@/types/database').TripDetails | null> {
    setLoading(true);
    setError(null);
    try {
      const { details } = await callAI<{ details: import('@/types/database').TripDetails }>('generate-trip-details', { trip });
      return details;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate details');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { generate, loading, error };
}

export function usePlanIdea() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate(idea: IdeaContext): Promise<ItineraryDay[] | null> {
    setLoading(true);
    setError(null);
    try {
      const { itinerary } = await callAI<{ itinerary: ItineraryDay[] }>('plan-idea', { idea });
      return itinerary;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to generate plan');
      return null;
    } finally {
      setLoading(false);
    }
  }

  return { generate, loading, error };
}

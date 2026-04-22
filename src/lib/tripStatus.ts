import type { Trip } from '@/types/database';
import { ymdFromDateLocal } from './ymd';

export type TripStatus = 'upcoming' | 'in-progress' | 'completed';

/**
 * Derive the real status of a trip from its dates, treating the stored
 * `status` column as a fallback rather than a source of truth.
 *
 * Rationale: the old import pipeline (pre parser fix) saved past trips with
 * `status = 'upcoming'`, and user-editable status fields drift out of sync
 * whenever dates change. Dates are unambiguous; status is a cache. Always
 * prefer dates when they're present.
 *
 * Comparison uses the user's LOCAL calendar day (not UTC) so evening-browsing
 * doesn't silently flip "today" to "tomorrow".
 */
export function deriveTripStatus(
  trip: Pick<Trip, 'start_date' | 'end_date' | 'status'>,
  now: Date = new Date(),
): TripStatus {
  const today = ymdFromDateLocal(now);
  const { start_date, end_date } = trip;

  if (end_date && end_date < today) return 'completed';
  if (start_date && start_date > today) return 'upcoming';
  if (start_date || end_date) return 'in-progress';

  // No dates set at all → fall back to whatever the DB says.
  return trip.status ?? 'upcoming';
}

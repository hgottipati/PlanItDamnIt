export interface TripDetails {
  about?: string;
  getting_there?: {
    drive_time?: string;
    distance?: string;
    directions?: string;
    parking?: string;
    nearest_airport?: string;
  };
  accommodation?: Array<{
    name: string;
    type?: string;
    address?: string;
    check_in?: string;
    check_out?: string;
    confirmation?: string;
    notes?: string;
  }>;
  weather?: {
    summary?: string;
    temperature?: string;
    tips?: string[];
  };
  dining?: Array<{
    name: string;
    meal?: string;
    address?: string;
    notes?: string;
  }>;
  packing_list?: string[];
  packed?: string[];
  budget?: {
    total_estimated?: number;
    currency?: string;
    breakdown?: Array<{ category: string; amount: number; notes?: string }>;
  };
  permits?: string[];
  emergency?: {
    contacts?: Array<{ name: string; phone?: string; notes?: string }>;
    nearest_hospital?: string;
    notes?: string;
  };
  nearby?: Array<{
    name: string;
    distance?: string;
    description?: string;
  }>;
}

export interface Trip {
  id: string;
  user_id: string;
  title: string;
  location: string | null;
  start_date: string | null;
  end_date: string | null;
  image_url: string | null;
  people: string[];
  status: 'upcoming' | 'in-progress' | 'completed';
  itinerary: ItineraryDay[];
  notes: string[];
  latitude: number | null;
  longitude: number | null;
  // ISO 3166-1 alpha-2, e.g. 'US'. Added 2026 to drive the Memory Gallery
  // passport-globe heatmap. See migration 010_trip_country_code.sql.
  country_code: string | null;
  details: TripDetails | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface TripInsert {
  title: string;
  location?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  image_url?: string | null;
  people?: string[];
  status?: 'upcoming' | 'in-progress' | 'completed';
  itinerary?: ItineraryDay[];
  notes?: string[];
  latitude?: number | null;
  longitude?: number | null;
  country_code?: string | null;
  details?: TripDetails | null;
  user_id?: string;
}

export interface TripUpdate {
  title?: string;
  location?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  image_url?: string | null;
  people?: string[];
  status?: 'upcoming' | 'in-progress' | 'completed';
  itinerary?: ItineraryDay[];
  notes?: string[];
  latitude?: number | null;
  longitude?: number | null;
  country_code?: string | null;
  details?: TripDetails | null;
  is_public?: boolean;
}

export interface ItineraryDay {
  day: string;
  activities: ItineraryActivity[];
}

export interface ItineraryActivity {
  text: string;
  hasPhoto: boolean;
}

export interface Task {
  id: string;
  user_id: string;
  trip_id: string;
  title: string;
  completed: boolean;
  category: string | null;
  due_date: string | null;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskInsert {
  trip_id: string;
  title: string;
  completed?: boolean;
  category?: string | null;
  due_date?: string | null;
  assigned_to?: string | null;
  user_id?: string;
}

export interface TaskUpdate {
  title?: string;
  completed?: boolean;
  category?: string | null;
  due_date?: string | null;
  assigned_to?: string | null;
}

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Idea {
  id: string;
  user_id: string;
  title: string;
  location: string | null;
  country: string | null;
  country_code: string | null;
  category: string;
  tags: string[];
  image_url: string | null;
  description: string | null;
  notes: string | null;
  start_date: string | null;
  end_date: string | null;
  latitude: number | null;
  longitude: number | null;
  source_url: string | null;
  wiki_url: string | null;
  status: 'wishlist' | 'planned' | 'visited';
  source: string | null;
  source_card_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface IdeaInsert {
  title: string;
  location?: string | null;
  country?: string | null;
  country_code?: string | null;
  category?: string;
  tags?: string[];
  image_url?: string | null;
  description?: string | null;
  notes?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  source_url?: string | null;
  wiki_url?: string | null;
  status?: 'wishlist' | 'planned' | 'visited';
  source?: string | null;
  source_card_id?: string | null;
  user_id?: string;
}

export interface IdeaUpdate {
  title?: string;
  location?: string | null;
  country?: string | null;
  country_code?: string | null;
  category?: string;
  tags?: string[];
  image_url?: string | null;
  description?: string | null;
  notes?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  source_url?: string | null;
  wiki_url?: string | null;
  status?: 'wishlist' | 'planned' | 'visited';
  source?: string | null;
  source_card_id?: string | null;
}

// ─── Discovery ────────────────────────────────────────────────────────────
export type DiscoveryBudget = 'shoestring' | 'comfortable' | 'splurge';
export type DiscoveryLength = 'weekend' | 'week' | 'long';
export type DiscoveryWhen = 'next_3mo' | 'this_year' | 'anytime';

export interface DestinationCard {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  pitch: string;
  hero_image_url: string;
  vibes: string[];
  budget: DiscoveryBudget | null;
  typical_length: DiscoveryLength | null;
  best_months: number[];
  country: string | null;
  region: string | null;
  latitude: number | null;
  longitude: number | null;
  active: boolean;
  created_at: string;
}

export type DiscoveryVerdict = 'planit' | 'damnit';

export interface DiscoveryHistoryRow {
  user_id: string;
  card_id: string;
  verdict: DiscoveryVerdict;
  created_at: string;
}

export interface DiscoveryPrefs {
  vibes: string[];
  length: DiscoveryLength | 'flexible';
  budget: DiscoveryBudget | 'flexible';
  when: DiscoveryWhen;
}

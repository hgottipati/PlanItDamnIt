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

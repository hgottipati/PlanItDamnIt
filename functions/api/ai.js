/**
 * Cloudflare Pages Function — /api/ai
 *
 * Proxies requests to OpenAI, keeping the API key server-side.
 *
 * Required CF Pages environment variable:
 *   OPENAI_API_KEY — your OpenAI API key (sk-...)
 *
 * Supported actions (POST body):
 *   { action: 'generate-itinerary', trip: { title, location, startDate, endDate, nights, notes } }
 *   { action: 'generate-tasks',     trip: { title, location, startDate, endDate } }
 *   { action: 'plan-idea',          idea: { title, location, description, tags } }
 */

const ALLOWED_ORIGINS = [
  'https://plan-it-damn-it.pages.dev',
  'http://localhost:5173',
  'http://localhost:4173',
];

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

// ── Prompts ────────────────────────────────────────────────────────────────

function itineraryPrompt(trip) {
  const { title, location, startDate, endDate, nights, notes } = trip;
  const dateRange = startDate && endDate ? `${startDate} to ${endDate}` : 'dates flexible';
  const notesText = notes?.length ? `\nContext notes: ${notes.slice(0, 3).join('; ')}` : '';
  return `Trip: "${title}"
Location: ${location || 'not specified'}
Dates: ${dateRange} (${nights || '?'} nights)${notesText}

Generate a complete day-by-day itinerary for this trip.`;
}

function tasksPrompt(trip) {
  const { title, location, startDate, endDate } = trip;
  return `Trip: "${title}"
Location: ${location || 'not specified'}
Dates: ${startDate || '?'} to ${endDate || '?'}

Generate a practical preparation checklist — things to book, pack, and arrange before this trip.`;
}

function planIdeaPrompt(idea) {
  const { title, location, description, tags } = idea;
  // Title may contain "(N days)" hint injected by the client
  const daysMatch = title.match(/\((\d+)\s*days?\)/i);
  const days = daysMatch ? parseInt(daysMatch[1]) : 3;
  const cleanTitle = title.replace(/\s*\(\d+\s*days?\)/i, '').trim();
  return `I want to plan: "${cleanTitle}"
${location ? `Location: ${location}` : ''}
${description ? `About: ${description}` : ''}
${tags?.length ? `Tags: ${tags.join(', ')}` : ''}

Generate a ${days}-day itinerary for this trip.`;
}

const ITINERARY_SYSTEM = `You are an expert travel planner. Generate detailed, practical, locally-specific trip itineraries.

Return ONLY valid JSON:
{
  "itinerary": [
    {
      "day": "Day 1 — Evocative Day Title",
      "activities": [
        {"text": "Specific activity with helpful details, timing, and local tips", "hasPhoto": true}
      ]
    }
  ]
}

Rules:
- 4–7 activities per day, progressing naturally through the day
- Use real place names, restaurant names, trail names
- Include practical details (opening hours, drive time, booking tips)
- hasPhoto: true for scenic spots, viewpoints, landmarks worth photographing
- Day titles like: "Day 1 — Arrive & Explore", "Day 2 — Into the Wilderness"
- Include morning/afternoon/evening flow`;

const PARSE_TRIP_SYSTEM = `You are a travel data parser. Extract trip information from any travel text (emails, itineraries, booking confirmations, Tripit exports, etc.).

Return ONLY valid JSON:
{
  "trips": [
    {
      "title": "Trip name (e.g. 'Tokyo Trip', 'NYC Weekend')",
      "location": "City, Country or region",
      "start_date": "YYYY-MM-DD or null",
      "end_date": "YYYY-MM-DD or null",
      "people": ["name1", "name2"],
      "status": "upcoming" or "completed" (completed if dates are in the past),
      "itinerary": [
        {
          "day": "Day 1 — Title",
          "activities": [{"text": "Activity description", "hasPhoto": false}]
        }
      ],
      "notes": ["any important note, confirmation number, tip"]
    }
  ]
}

Rules:
- Extract ALL trips mentioned in the text (could be multiple)
- Infer status: if end_date is before today (${new Date().toISOString().slice(0,10)}) use "completed", otherwise "upcoming"
- If no specific itinerary is mentioned, set itinerary to []
- Confirmation numbers, booking refs → put in notes
- If location is ambiguous, use the most specific one
- People: only include names of travelers, not airline/hotel names`;

const TRIP_DETAILS_SYSTEM = `You are a travel planning expert. Generate comprehensive, practical trip details.

Return ONLY valid JSON matching this structure exactly:
{
  "about": "2-3 sentence destination description",
  "getting_there": {
    "drive_time": "X hours Y min",
    "distance": "XX miles",
    "directions": "Key route description (highway, notable turns, landmarks)",
    "parking": "Parking info, fees, tips",
    "nearest_airport": "Airport code — City Name, X hours"
  },
  "accommodation": [
    { "name": "Place name", "type": "campsite/hotel/airbnb/hostel", "address": "Address", "check_in": "Time", "check_out": "Time", "notes": "Any tips" }
  ],
  "weather": {
    "summary": "Expected conditions during trip dates",
    "temperature": "Low–High °F",
    "tips": ["Tip about weather", "What to prepare for"]
  },
  "dining": [
    { "name": "Restaurant/spot name", "meal": "breakfast/lunch/dinner/snack", "address": "City or area", "notes": "Why it's worth it" }
  ],
  "packing_list": ["Item 1", "Item 2"],
  "packed": [],
  "budget": {
    "total_estimated": 000,
    "currency": "USD",
    "breakdown": [
      { "category": "Gas", "amount": 00, "notes": "Round trip" }
    ]
  },
  "permits": ["Permit or document required"],
  "emergency": {
    "contacts": [{ "name": "Ranger Station / relevant authority", "phone": "XXX-XXX-XXXX", "notes": "" }],
    "nearest_hospital": "Hospital name, City — X min drive",
    "notes": "Any important safety note"
  },
  "nearby": [
    { "name": "Attraction name", "distance": "XX min", "description": "Why visit" }
  ]
}

Be specific: real place names, real highways, real restaurants. If location is vague, give best estimates.
Packing list should be tailored to the trip type (camping, beach, city, ski, etc.) — 12-20 items.
Budget should be realistic estimates for the location.`;

function tripDetailsPrompt(trip) {
  const { title, location, startDate, endDate, nights, people } = trip;
  const dateRange = startDate && endDate ? `${startDate} to ${endDate}` : 'dates flexible';
  const groupSize = people?.length || 1;
  return `Trip: "${title}"
Location: ${location || 'not specified'}
Dates: ${dateRange} (${nights || '?'} nights)
Group size: ${groupSize} ${groupSize === 1 ? 'person' : 'people'}

Generate comprehensive trip details including getting there, accommodation suggestions, weather, dining, packing list, budget, permits, emergency contacts, and nearby attractions.`;
}

function parseTripPrompt(text) {
  return `Extract all trip information from this travel text:\n\n${text.slice(0, 8000)}`;
}

const TASKS_SYSTEM = `You are a trip planning assistant. Generate a practical preparation task list.

Return ONLY valid JSON:
{
  "tasks": [
    {"title": "Specific actionable task", "category": "Logistics|Gear|Booking|Food|Health|Other", "priority": "high|medium|low"}
  ]
}

Rules:
- 8–15 tasks, ordered by when they should be done (earliest first)
- Be specific: "Book campsite at X" not "Book accommodation"
- Include booking deadlines, gear checks, permit requirements
- Categories: Booking, Logistics, Gear, Food, Health, Documents`;

// ── OpenAI call ────────────────────────────────────────────────────────────

async function callOpenAI(apiKey, systemPrompt, userPrompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 3000,
      response_format: { type: 'json_object' },
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `OpenAI error ${res.status}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty response from OpenAI');
  return JSON.parse(content);
}

// ── Handler ────────────────────────────────────────────────────────────────

export async function onRequestOptions({ request }) {
  const origin = request.headers.get('Origin') ?? '';
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin') ?? '';
  const headers = { 'Content-Type': 'application/json', ...corsHeaders(origin) };

  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'OPENAI_API_KEY not configured' }), { status: 500, headers });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400, headers });
  }

  const { action } = body;

  try {
    let result;

    if (action === 'generate-itinerary') {
      result = await callOpenAI(apiKey, ITINERARY_SYSTEM, itineraryPrompt(body.trip));
      if (!Array.isArray(result.itinerary)) throw new Error('Unexpected response shape');
      return new Response(JSON.stringify({ itinerary: result.itinerary }), { headers });
    }

    if (action === 'generate-tasks') {
      result = await callOpenAI(apiKey, TASKS_SYSTEM, tasksPrompt(body.trip));
      if (!Array.isArray(result.tasks)) throw new Error('Unexpected response shape');
      return new Response(JSON.stringify({ tasks: result.tasks }), { headers });
    }

    if (action === 'plan-idea') {
      result = await callOpenAI(apiKey, ITINERARY_SYSTEM, planIdeaPrompt(body.idea));
      if (!Array.isArray(result.itinerary)) throw new Error('Unexpected response shape');
      return new Response(JSON.stringify({ itinerary: result.itinerary }), { headers });
    }

    if (action === 'generate-trip-details') {
      result = await callOpenAI(apiKey, TRIP_DETAILS_SYSTEM, tripDetailsPrompt(body.trip));
      return new Response(JSON.stringify({ details: result }), { headers });
    }

    if (action === 'parse-trip') {
      if (!body.text) throw new Error('text is required');
      result = await callOpenAI(apiKey, PARSE_TRIP_SYSTEM, parseTripPrompt(body.text));
      if (!Array.isArray(result.trips)) throw new Error('Unexpected response shape');
      return new Response(JSON.stringify({ trips: result.trips }), { headers });
    }

    return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), { status: 400, headers });

  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers });
  }
}

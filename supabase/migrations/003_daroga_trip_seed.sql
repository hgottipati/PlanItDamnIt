-- Replace YOUR_USER_ID with your actual user UUID from Authentication > Users
-- e.g. 'cae91b84-3b9b-4eda-a538-5251b16c3a91'

insert into trips (
  user_id,
  title,
  location,
  start_date,
  end_date,
  image_url,
  people,
  status,
  latitude,
  longitude,
  itinerary,
  notes
) values (
  'YOUR_USER_ID',
  '🏕️ Daroga State Park Camping',
  'Daroga State Park, WA',
  '2026-07-10',
  '2026-07-12',
  'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=1200&h=600&fit=crop',
  '{}',
  'upcoming',
  47.9131,
  -120.0331,
  '[
    {
      "day": "Day 1 — Arrive & Settle In",
      "activities": [
        {"text": "Leave home mid-morning (~3 hr drive to Daroga)", "hasPhoto": false},
        {"text": "Check in and set up camp at your site", "hasPhoto": true},
        {"text": "Afternoon swim in the park lagoon — warm and calm, great for wading", "hasPhoto": true},
        {"text": "Hit the playground or sports courts (tennis, basketball, volleyball)", "hasPhoto": false},
        {"text": "Cook dinner at the campsite — keep it simple after the drive", "hasPhoto": false},
        {"text": "Evening stroll along the Columbia shoreline — east-side stars are hard to beat", "hasPhoto": true}
      ]
    },
    {
      "day": "Day 2 — Lake Chelan Day Trip",
      "activities": [
        {"text": "Breakfast at camp, then head to Lake Chelan (~50 min drive)", "hasPhoto": false},
        {"text": "Don Morse Park or Lakeside Park — public beach swimming", "hasPhoto": true},
        {"text": "Rent kayaks or SUP boards for on-water time", "hasPhoto": true},
        {"text": "Lunch in downtown Chelan or Manson", "hasPhoto": false},
        {"text": "Afternoon: Slidewaters waterpark or Manson fruit stands", "hasPhoto": false},
        {"text": "Head back to Daroga for a calm evening dinner under the stars", "hasPhoto": true}
      ]
    },
    {
      "day": "Day 3 — Pack Up & Head Home",
      "activities": [
        {"text": "Slow morning — coffee, quick lagoon dip or short walk", "hasPhoto": true},
        {"text": "Break camp and pack up", "hasPhoto": false},
        {"text": "Optional stop: Wenatchee riverfront / Pybus Market", "hasPhoto": false},
        {"text": "Grab fresh fruit at a roadside stand on US-97", "hasPhoto": false},
        {"text": "Head home — enjoy the drive through the Cascades", "hasPhoto": false}
      ]
    }
  ]',
  array[
    '{"activities":["Swimming (lagoon)","Kayaking & paddleboarding","Boating (two ramps)","Fishing","Hiking & walking trails","Biking","Sports courts (tennis, basketball, volleyball)","Playground","Bird & wildlife watching"],"water_info":"The park''s shallow lagoon warms into the high 60s–70s°F in July — beginner-friendly for wading and paddling. Columbia River main channel is cooler with current; treat it like big-river water. One full day on Lake Chelan (~50 min drive) for deeper swimming and rentals.","terrain":"Columbia River country off Highway 97 — a green, irrigated oasis of lawns, lagoon, and shade trees surrounded by dry, rolling sage-steppe hills. East-side sunshine nearly guaranteed.","best_for":["Families","Boating","Swimming","Sports & playgrounds","Central WA road trips"],"distance":"~155 mi","drive_time":"~3 hrs"}',
    'Book campsites early — Daroga fills fast in July. Reserve at washington.goingtocamp.com',
    'Discover Pass required for parking — buy online ahead of time',
    'Walk-in and boat-in sites can be ½ mile from parking — pack light',
    'Overnight moorage is an add-on fee if boating in — check current rates',
    'Cell service is limited at the park — download offline maps before leaving'
  ]
);

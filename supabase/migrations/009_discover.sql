-- ============================================================================
-- 009_discover.sql — Tinder-style trip discovery feature
-- ----------------------------------------------------------------------------
-- Introduces:
--   • destination_cards — curated, globally-readable reference pool (40 seed rows)
--   • discovery_history — per-user swipe ledger (PlanIt / DamnIt)
--   • profiles.discovery_prefs JSONB — per-user filter preferences
--   • ideas.source / ideas.source_card_id — trace wishlist entries back to a card
--
-- Notes on images:
--   Seed hero images use Unsplash's public CDN (`images.unsplash.com/photo-…`),
--   which the app already hot-links in other places. If any single URL 404s,
--   the ImageWithFallback component shows an emoji placeholder — the deck is
--   never broken by a bad photo. To swap a specific image later:
--       update destination_cards set hero_image_url = '…' where slug = '…';
-- ============================================================================

-- ── destination_cards ──────────────────────────────────────────────────────
create table if not exists destination_cards (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  subtitle text,
  pitch text not null,
  hero_image_url text not null,
  vibes text[] not null default '{}',
  budget text check (budget in ('shoestring','comfortable','splurge')),
  typical_length text check (typical_length in ('weekend','week','long')),
  best_months int[] not null default '{}',
  country text,
  region text,
  latitude double precision,
  longitude double precision,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists destination_cards_active_idx on destination_cards (active) where active = true;
create index if not exists destination_cards_vibes_idx  on destination_cards using gin (vibes);

alter table destination_cards enable row level security;
-- Anyone authenticated can read active cards. No client-side writes — this is
-- curated reference data, edited only via migrations or admin SQL.
drop policy if exists "Active destination cards are readable" on destination_cards;
create policy "Active destination cards are readable" on destination_cards
  for select using (active = true);

-- ── discovery_history ──────────────────────────────────────────────────────
create table if not exists discovery_history (
  user_id uuid references auth.users on delete cascade not null,
  card_id uuid references destination_cards on delete cascade not null,
  verdict text not null check (verdict in ('planit','damnit')),
  created_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create index if not exists discovery_history_user_created_idx
  on discovery_history (user_id, created_at desc);

alter table discovery_history enable row level security;
drop policy if exists "Users manage own discovery history" on discovery_history;
create policy "Users manage own discovery history" on discovery_history
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ── profiles.discovery_prefs ───────────────────────────────────────────────
-- Stored as JSONB so we can evolve preference shape without migrations.
-- Expected shape:
--   { "vibes": ["adventure","nature"],
--     "length": "weekend"|"week"|"long"|"flexible",
--     "budget": "shoestring"|"comfortable"|"splurge",
--     "when":   "next_3mo"|"this_year"|"anytime" }
alter table profiles add column if not exists discovery_prefs jsonb;

-- ── ideas.source / ideas.source_card_id ────────────────────────────────────
alter table ideas add column if not exists source         text;
alter table ideas add column if not exists source_card_id uuid references destination_cards on delete set null;
create index if not exists ideas_source_idx on ideas (source) where source is not null;

-- ============================================================================
-- Seed pool — 40 diverse destinations
-- ============================================================================
insert into destination_cards
  (slug, title, subtitle, pitch, hero_image_url, vibes, budget, typical_length, best_months, country, region, latitude, longitude)
values
  -- Adventure + Nature
  ('patagonia-chile',       'Patagonia',          'Chile + Argentina',
   'Glaciers, gaucho country, and the emptiest roads in the Americas.',
   'https://images.unsplash.com/photo-1531065208531-4036c0dba3ca?w=1200&q=80',
   array['adventure','nature','off-grid'], 'splurge', 'long', array[11,12,1,2,3],
   'Chile', 'South America', -51.27, -72.97),

  ('torres-del-paine',      'Torres del Paine',   'Patagonia''s crown',
   'Granite towers, electric-blue lakes, and the W trek that ruins all other hikes.',
   'https://images.unsplash.com/photo-1518105779142-d975f22f1b0a?w=1200&q=80',
   array['adventure','nature'], 'comfortable', 'week', array[11,12,1,2,3],
   'Chile', 'South America', -51.0, -73.0),

  ('new-zealand-south',     'South Island',       'New Zealand',
   'Fjords, one-lane bridges, and sheep-outnumbering-humans energy.',
   'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=1200&q=80',
   array['adventure','nature','road-trip'], 'comfortable', 'long', array[12,1,2,3],
   'New Zealand', 'Oceania', -44.0, 170.5),

  ('nepal-annapurna',       'Annapurna Circuit',  'Himalayan Nepal',
   'Twelve days above the clouds, tea houses, and the Thorong La pass at sunrise.',
   'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1200&q=80',
   array['adventure','nature','off-grid'], 'shoestring', 'long', array[3,4,5,9,10,11],
   'Nepal', 'Asia', 28.53, 83.88),

  ('iceland-ring-road',     'Iceland',            'The full Ring Road',
   'Ten days. One road. Every waterfall, black beach, and hot spring you can eat.',
   'https://images.unsplash.com/photo-1520769490916-9665aa8862a0?w=1200&q=80',
   array['adventure','nature','road-trip'], 'comfortable', 'week', array[6,7,8,9],
   'Iceland', 'Europe', 64.96, -19.02),

  ('moab-utah',             'Moab',               'Southern Utah',
   'Red rock, slickrock, and campground stars bright enough to read by.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','nature','road-trip'], 'shoestring', 'weekend', array[4,5,9,10],
   'United States', 'North America', 38.57, -109.55),

  ('costa-rica-pura-vida',  'Costa Rica',         'Cloud forests + coasts',
   'Sloths in the morning, waves in the afternoon, pura vida on repeat.',
   'https://images.unsplash.com/photo-1518182170546-07661fd94144?w=1200&q=80',
   array['adventure','nature','beach'], 'comfortable', 'week', array[12,1,2,3,4],
   'Costa Rica', 'Central America', 9.75, -83.75),

  ('banff-canada',          'Banff',              'Canadian Rockies',
   'Lakes so turquoise you''ll check whether Canada filters them on purpose.',
   'https://images.unsplash.com/photo-1609825488888-3a766db05542?w=1200&q=80',
   array['adventure','nature'], 'comfortable', 'week', array[6,7,8,9],
   'Canada', 'North America', 51.50, -115.93),

  ('dolomites-italy',       'The Dolomites',      'Northern Italy',
   'Limestone cathedrals, rifugios serving wine at 8,000 ft, via ferratas for days.',
   'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80',
   array['adventure','nature'], 'comfortable', 'week', array[6,7,8,9],
   'Italy', 'Europe', 46.41, 11.85),

  -- Beach
  ('maldives',              'The Maldives',       'Indian Ocean atolls',
   'Overwater bungalows, coral gardens, and the quietest sunrise you''ll ever hear.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['beach'], 'splurge', 'week', array[12,1,2,3,4],
   'Maldives', 'Asia', 3.2, 73.22),

  ('tulum-mexico',           'Tulum',              'Yucatán Peninsula',
   'Cenotes, ceviche, Mayan ruins perched on a Caribbean cliff.',
   'https://images.unsplash.com/photo-1509233725247-49e657c54213?w=1200&q=80',
   array['beach','cultural'], 'comfortable', 'weekend', array[11,12,1,2,3,4],
   'Mexico', 'North America', 20.21, -87.46),

  ('santorini-greece',      'Santorini',          'Cyclades, Greece',
   'White cubes on a black cliff, sunset wine, the caldera glowing at dusk.',
   'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=1200&q=80',
   array['beach','cultural'], 'comfortable', 'week', array[5,6,9,10],
   'Greece', 'Europe', 36.39, 25.46),

  ('algarve-portugal',      'The Algarve',        'Southern Portugal',
   'Golden cliffs, fresh grilled sardines, and the cheapest rosé in Europe.',
   'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
   array['beach','food'], 'shoestring', 'week', array[4,5,6,9,10],
   'Portugal', 'Europe', 37.09, -8.25),

  ('seychelles',            'Seychelles',         'Granite islands, turquoise sea',
   'Pink-granite beaches nobody has heard of and everybody should.',
   'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=1200&q=80',
   array['beach','off-grid'], 'splurge', 'week', array[4,5,10,11],
   'Seychelles', 'Africa', -4.68, 55.49),

  ('big-sur-california',    'Big Sur',            'California coast',
   'Highway 1 curves, redwoods, and fog that lifts just as the ocean opens up.',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
   array['beach','nature','road-trip'], 'comfortable', 'weekend', array[4,5,6,9,10],
   'United States', 'North America', 36.27, -121.80),

  -- City + Food
  ('tokyo-japan',           'Tokyo',              'Neon meets silence',
   'Yokocho alleyways, 3am ramen, and the cleanest subway on Earth.',
   'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80',
   array['city','food','cultural'], 'comfortable', 'week', array[3,4,5,10,11],
   'Japan', 'Asia', 35.68, 139.69),

  ('paris-france',          'Paris',              'Always a good idea',
   'Not the cliché — the small cafés, the Marais at dusk, the bookstores nobody blogs about.',
   'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80',
   array['city','food','cultural'], 'comfortable', 'week', array[5,6,9,10],
   'France', 'Europe', 48.86, 2.35),

  ('rome-italy',            'Rome',               'The eternal city',
   'Walk past a 2,000-year-old column on your way to dinner. Every night.',
   'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&q=80',
   array['city','cultural','food'], 'comfortable', 'week', array[4,5,6,9,10],
   'Italy', 'Europe', 41.90, 12.50),

  ('lisbon-portugal',       'Lisbon',             'Seven hills, one tram',
   'Tile facades, pastéis de nata warm from the oven, fado in a tiny back room.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['city','food'], 'shoestring', 'week', array[4,5,6,9,10],
   'Portugal', 'Europe', 38.72, -9.14),

  ('mexico-city',           'Mexico City',        'CDMX',
   'Tacos al pastor at 2am, Diego Rivera murals, the most underrated food city alive.',
   'https://images.unsplash.com/photo-1512813195386-6cf811ad3542?w=1200&q=80',
   array['city','food','cultural'], 'shoestring', 'weekend', array[3,4,5,10,11],
   'Mexico', 'North America', 19.43, -99.13),

  ('seoul-korea',           'Seoul',              'Future, fermented',
   'Palaces to K-BBQ to 4am karaoke — all in eight city blocks.',
   'https://images.unsplash.com/photo-1538485399081-7c8970d26657?w=1200&q=80',
   array['city','food','cultural'], 'comfortable', 'week', array[4,5,10],
   'South Korea', 'Asia', 37.57, 126.98),

  ('istanbul-turkey',       'Istanbul',           'Two continents, one dinner',
   'Ferry between Europe and Asia. Baklava on both sides. Bosphorus sunsets for free.',
   'https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?w=1200&q=80',
   array['city','cultural','food'], 'shoestring', 'week', array[4,5,9,10],
   'Turkey', 'Europe', 41.01, 28.98),

  ('buenos-aires',          'Buenos Aires',       'Paris of the south',
   'Malbec, milongas past midnight, and the best steak of your life for $12.',
   'https://images.unsplash.com/photo-1589909202802-8f4aadce1849?w=1200&q=80',
   array['city','food','cultural'], 'shoestring', 'week', array[10,11,3,4,5],
   'Argentina', 'South America', -34.60, -58.38),

  ('new-york-city',         'New York City',      'The city',
   'A weekend is never enough. Go anyway.',
   'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200&q=80',
   array['city','food','cultural'], 'splurge', 'weekend', array[5,6,9,10],
   'United States', 'North America', 40.71, -74.01),

  -- Food-first
  ('bologna-italy',         'Bologna',            'Italy''s food capital',
   'Ragù, tortellini, and parmigiano that makes you suspicious of everything else.',
   'https://images.unsplash.com/photo-1555992336-fb0d29498b13?w=1200&q=80',
   array['food','cultural'], 'comfortable', 'weekend', array[4,5,6,9,10],
   'Italy', 'Europe', 44.49, 11.34),

  ('san-sebastian-spain',   'San Sebastián',      'Basque Country',
   'A pintxo on every corner, Michelin stars per capita unmatched on Earth.',
   'https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=1200&q=80',
   array['food','beach'], 'comfortable', 'weekend', array[6,7,8,9],
   'Spain', 'Europe', 43.32, -1.98),

  ('hoi-an-vietnam',        'Hội An',             'Lantern town',
   'Tailored shirts in 24 hours, banh mi from a plastic stool, rice paddies by bike.',
   'https://images.unsplash.com/photo-1528127269322-539801943592?w=1200&q=80',
   array['food','cultural'], 'shoestring', 'week', array[2,3,4],
   'Vietnam', 'Asia', 15.88, 108.33),

  ('oaxaca-mexico',         'Oaxaca',             'Mezcal + mole country',
   'Seven moles, a dozen mezcal varieties, and a market older than the US.',
   'https://images.unsplash.com/photo-1585036156171-384164a8c675?w=1200&q=80',
   array['food','cultural'], 'shoestring', 'week', array[11,12,1,2,3],
   'Mexico', 'North America', 17.06, -96.72),

  -- Cultural
  ('kyoto-japan',           'Kyoto',              'Old-world Japan',
   'Thousand-gate shrines at dawn, matcha, and temples quieter than a library.',
   'https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=1200&q=80',
   array['cultural','food'], 'comfortable', 'week', array[3,4,5,10,11],
   'Japan', 'Asia', 35.01, 135.77),

  ('marrakech-morocco',     'Marrakech',          'Red city of the south',
   'Riads hidden in the medina, mint tea that cures jet lag, souks you can get happily lost in.',
   'https://images.unsplash.com/photo-1597212618440-806262de4f6b?w=1200&q=80',
   array['cultural','food'], 'shoestring', 'weekend', array[3,4,5,9,10,11],
   'Morocco', 'Africa', 31.63, -7.99),

  ('varanasi-india',        'Varanasi',           'The Ganges',
   'Dawn boat ride, evening ceremony, one of the oldest cities continuously inhabited by humans.',
   'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1200&q=80',
   array['cultural'], 'shoestring', 'week', array[10,11,12,1,2,3],
   'India', 'Asia', 25.32, 82.97),

  ('petra-jordan',          'Petra',              'Rose-red city, half as old as time',
   'Walk the Siq at sunrise. The Treasury appears. You''ll remember it forever.',
   'https://images.unsplash.com/photo-1580834341580-8c17a3a630ca?w=1200&q=80',
   array['cultural','adventure'], 'comfortable', 'week', array[3,4,5,9,10,11],
   'Jordan', 'Asia', 30.33, 35.44),

  ('angkor-wat',            'Angkor Wat',         'Cambodia''s temples',
   'Sunrise over stone. Jungle-wrapped ruins. The cheapest food of your life.',
   'https://images.unsplash.com/photo-1539367628448-4bc5c9d171c8?w=1200&q=80',
   array['cultural','adventure'], 'shoestring', 'week', array[11,12,1,2],
   'Cambodia', 'Asia', 13.41, 103.87),

  -- Off-grid
  ('faroe-islands',         'Faroe Islands',      'Between Iceland + Norway',
   'Green sea cliffs, 50,000 sheep, puffins, and weather that changes your mood four times an hour.',
   'https://images.unsplash.com/photo-1601556123240-462c6bd7d9b3?w=1200&q=80',
   array['off-grid','nature'], 'comfortable', 'week', array[6,7,8],
   'Faroe Islands', 'Europe', 62.0, -6.78),

  ('svalbard-norway',       'Svalbard',           '78° North',
   'Polar bears outnumber people. Snowmobiles are the taxis. Northern lights from your hotel bed.',
   'https://images.unsplash.com/photo-1548777123-e216912df7d8?w=1200&q=80',
   array['off-grid','adventure','nature'], 'splurge', 'week', array[3,4,6,7,8],
   'Norway', 'Europe', 78.22, 15.65),

  ('bhutan',                'Bhutan',             'The last Shangri-La',
   'Monasteries clinging to cliffs, a kingdom that measures Gross National Happiness.',
   'https://images.unsplash.com/photo-1553855720-34a09fb00c15?w=1200&q=80',
   array['off-grid','cultural'], 'splurge', 'week', array[3,4,5,9,10,11],
   'Bhutan', 'Asia', 27.51, 90.43),

  -- Road trips
  ('pacific-coast-highway', 'Pacific Coast Highway', 'California, Oregon, Washington',
   'Ten days. Three states. Every sea stack, every foggy headland, every $4 oyster.',
   'https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=1200&q=80',
   array['road-trip','beach','nature'], 'comfortable', 'week', array[5,6,7,8,9,10],
   'United States', 'North America', 36.0, -121.9),

  ('scottish-highlands',    'Scottish Highlands', 'Lochs, glens, whisky',
   'Castles, single-track roads, and a distillery every 30 miles. Bring waterproofs.',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
   array['road-trip','nature','cultural'], 'comfortable', 'week', array[5,6,7,8,9],
   'United Kingdom', 'Europe', 57.12, -4.71),

  ('garden-route-sa',       'Garden Route',       'South Africa''s southern coast',
   'Whales, penguins, wine country, ostriches, and a week of drives between the three.',
   'https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=1200&q=80',
   array['road-trip','nature','adventure'], 'comfortable', 'week', array[10,11,12,1,2,3,4],
   'South Africa', 'Africa', -34.05, 22.78),

  -- Pure nature
  ('yellowstone',           'Yellowstone',        'Montana + Wyoming',
   'Geysers, bison traffic jams, and the largest super-volcano on the continent.',
   'https://images.unsplash.com/photo-1508575137365-0d4d082ba099?w=1200&q=80',
   array['nature','adventure','road-trip'], 'shoestring', 'weekend', array[5,6,7,8,9],
   'United States', 'North America', 44.43, -110.59)

on conflict (slug) do nothing;

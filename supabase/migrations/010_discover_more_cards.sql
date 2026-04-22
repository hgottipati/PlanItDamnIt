-- ============================================================================
-- 010_discover_more_cards.sql — 100 additional destination_cards
-- ----------------------------------------------------------------------------
-- Expands the discovery deck from 40 → 140 cards with deeper regional coverage:
--   • Africa (10)  • Asia (20)  • Europe (20)  • North America (20)
--   • South America (10)  • Oceania (10)  • Middle East (5)
--   • Polar / remote islands (5)
--
-- Image URLs reuse the same photo-IDs already shipped in 009_discover.sql,
-- mapped thematically (mountains → mountain photo, beach → beach photo, …).
-- That guarantees no broken hero images — every URL here was verified in 009.
-- To swap for a bespoke photo later:
--     update destination_cards set hero_image_url = '…' where slug = '…';
-- ============================================================================

insert into destination_cards
  (slug, title, subtitle, pitch, hero_image_url, vibes, budget, typical_length, best_months, country, region, latitude, longitude)
values
  -- ── Africa ────────────────────────────────────────────────────────────────
  ('serengeti-tanzania',    'The Serengeti',      'Northern Tanzania',
   'A million wildebeest, lions on kopjes, and a sky so wide it rewires your idea of scale.',
   'https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=1200&q=80',
   array['nature','adventure','off-grid'], 'splurge', 'week', array[1,2,6,7,8,9,10],
   'Tanzania', 'Africa', -2.33, 34.83),

  ('kilimanjaro',           'Mount Kilimanjaro',  'Tanzania',
   'Seven days, five ecosystems, one roof of Africa. No oxygen required — just stubbornness.',
   'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1200&q=80',
   array['adventure','nature'], 'comfortable', 'week', array[1,2,7,8,9,10],
   'Tanzania', 'Africa', -3.07, 37.36),

  ('zanzibar',              'Zanzibar',           'Stone Town + beaches',
   'Spice markets, a Swahili old town, and beaches the colour of a freshly opened coconut.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['beach','cultural','food'], 'comfortable', 'week', array[6,7,8,9,10],
   'Tanzania', 'Africa', -6.16, 39.20),

  ('cape-town',             'Cape Town',          'Mother City',
   'Table Mountain in the morning, wine country by lunch, a beach sunset to close.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['city','nature','food'], 'comfortable', 'week', array[11,12,1,2,3,4],
   'South Africa', 'Africa', -33.92, 18.42),

  ('namib-desert',          'Namib Desert',       'Sossusvlei + Deadvlei',
   'Red dunes taller than skyscrapers and a cracked white pan dotted with petrified trees.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','nature','off-grid'], 'comfortable', 'week', array[4,5,6,7,8,9],
   'Namibia', 'Africa', -24.76, 15.29),

  ('okavango-delta',        'Okavango Delta',     'Botswana',
   'Glide through reed channels in a mokoro. Elephants wade past. You forget what day it is.',
   'https://images.unsplash.com/photo-1518182170546-07661fd94144?w=1200&q=80',
   array['nature','adventure','off-grid'], 'splurge', 'week', array[5,6,7,8,9,10],
   'Botswana', 'Africa', -19.28, 22.97),

  ('victoria-falls',        'Victoria Falls',     'Zambia / Zimbabwe',
   'The smoke that thunders. Stand close enough to taste it. Then jump off it, if you''re brave.',
   'https://images.unsplash.com/photo-1520769490916-9665aa8862a0?w=1200&q=80',
   array['adventure','nature'], 'comfortable', 'weekend', array[2,3,4,5,6],
   'Zambia', 'Africa', -17.92, 25.86),

  ('masai-mara',            'Masai Mara',         'Southwest Kenya',
   'Great Migration river crossings, big cats, and sundowners with no cellphone signal.',
   'https://images.unsplash.com/photo-1516026672322-bc52d61a55d5?w=1200&q=80',
   array['nature','adventure'], 'splurge', 'week', array[7,8,9,10],
   'Kenya', 'Africa', -1.50, 35.14),

  ('fes-morocco',           'Fes',                'Imperial Morocco',
   'A medieval medina still working — tanneries, copper souks, and donkeys as delivery trucks.',
   'https://images.unsplash.com/photo-1597212618440-806262de4f6b?w=1200&q=80',
   array['cultural','food'], 'shoestring', 'weekend', array[3,4,5,9,10,11],
   'Morocco', 'Africa', 34.03, -5.00),

  ('luxor-egypt',            'Luxor',              'Upper Egypt',
   'The Valley of the Kings before breakfast. Karnak at golden hour. A felucca to close the day.',
   'https://images.unsplash.com/photo-1580834341580-8c17a3a630ca?w=1200&q=80',
   array['cultural'], 'shoestring', 'week', array[10,11,12,1,2,3],
   'Egypt', 'Africa', 25.70, 32.64),

  -- ── Asia ──────────────────────────────────────────────────────────────────
  ('everest-base-camp',     'Everest Base Camp',  'Solukhumbu, Nepal',
   'Twelve days up, two days down, a lifetime of bragging rights. Yaks included.',
   'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1200&q=80',
   array['adventure','nature','off-grid'], 'comfortable', 'long', array[3,4,5,10,11],
   'Nepal', 'Asia', 28.00, 86.85),

  ('ha-long-bay',           'Ha Long Bay',        'Northern Vietnam',
   'Limestone karsts rising from jade water, pearl-farm stops, and a junk boat to sleep on.',
   'https://images.unsplash.com/photo-1528127269322-539801943592?w=1200&q=80',
   array['nature','cultural'], 'comfortable', 'weekend', array[3,4,5,10,11],
   'Vietnam', 'Asia', 20.91, 107.18),

  ('bagan-myanmar',         'Bagan',              'Central Myanmar',
   'Thousands of brick temples at sunrise, seen from a hot-air balloon or an e-bike.',
   'https://images.unsplash.com/photo-1539367628448-4bc5c9d171c8?w=1200&q=80',
   array['cultural'], 'shoestring', 'weekend', array[11,12,1,2],
   'Myanmar', 'Asia', 21.17, 94.86),

  ('sri-lanka-hill-country','Sri Lanka Hill Country','Tea + temples',
   'Ride the blue train through emerald plantations; hike Ella; end with curry and a king coconut.',
   'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=1200&q=80',
   array['cultural','nature','food'], 'shoestring', 'week', array[1,2,3,4,12],
   'Sri Lanka', 'Asia', 6.87, 80.79),

  ('kerala-backwaters',     'Kerala',             'India''s backwaters',
   'Houseboats through palm-lined canals, coconut rice for lunch, Kathakali at dusk.',
   'https://images.unsplash.com/photo-1518182170546-07661fd94144?w=1200&q=80',
   array['cultural','nature','food'], 'shoestring', 'week', array[11,12,1,2,3],
   'India', 'Asia', 9.50, 76.40),

  ('jaipur-india',          'Jaipur',             'The Pink City',
   'Fort-on-every-hill energy, block-printed textiles, and thalis that take six hours to finish.',
   'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1200&q=80',
   array['cultural','food'], 'shoestring', 'weekend', array[10,11,12,1,2,3],
   'India', 'Asia', 26.92, 75.79),

  ('ladakh-india',          'Ladakh',             'Indian Himalayas',
   'A high-altitude desert of monasteries and prayer flags. The stars feel closer here.',
   'https://images.unsplash.com/photo-1553855720-34a09fb00c15?w=1200&q=80',
   array['adventure','cultural','off-grid'], 'comfortable', 'week', array[6,7,8,9],
   'India', 'Asia', 34.15, 77.58),

  ('bali-ubud',             'Ubud',               'Bali''s cultural heart',
   'Rice terraces, temple rituals before sunrise, and more smoothie bowls than you thought possible.',
   'https://images.unsplash.com/photo-1518182170546-07661fd94144?w=1200&q=80',
   array['cultural','nature','food'], 'shoestring', 'week', array[4,5,6,7,8,9],
   'Indonesia', 'Asia', -8.51, 115.26),

  ('komodo-indonesia',      'Komodo Islands',     'Flores archipelago',
   'Pink beaches, prehistoric lizards, and the best liveaboard diving in Southeast Asia.',
   'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=1200&q=80',
   array['adventure','nature','beach'], 'comfortable', 'week', array[4,5,6,9,10,11],
   'Indonesia', 'Asia', -8.55, 119.49),

  ('raja-ampat',            'Raja Ampat',         'West Papua, Indonesia',
   'The most biodiverse reef on the planet. Karst islets scattered like broken pottery.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['adventure','nature','beach','off-grid'], 'splurge', 'week', array[10,11,12,1,2,3,4],
   'Indonesia', 'Asia', -0.51, 130.10),

  ('el-nido-palawan',       'El Nido',            'Palawan, Philippines',
   'Lagoons surrounded by limestone walls, island-hop every day, fresh fish grilled on the beach.',
   'https://images.unsplash.com/photo-1509233725247-49e657c54213?w=1200&q=80',
   array['beach','nature'], 'shoestring', 'week', array[11,12,1,2,3,4,5],
   'Philippines', 'Asia', 11.20, 119.40),

  ('koh-tao-thailand',      'Koh Tao',            'Thai Gulf',
   'Learn to dive for the price of a London dinner. Bungalow, beach bar, repeat.',
   'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
   array['beach','adventure'], 'shoestring', 'week', array[1,2,3,4,6,7,8],
   'Thailand', 'Asia', 10.09, 99.84),

  ('railay-thailand',       'Railay',             'Krabi coast',
   'Limestone walls, deep-water soloing, long-tail boats, and no roads — only beach.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['beach','adventure'], 'shoestring', 'weekend', array[11,12,1,2,3,4],
   'Thailand', 'Asia', 8.01, 98.84),

  ('chiang-mai',            'Chiang Mai',         'Northern Thailand',
   'Temples, night markets, elephant sanctuaries, and the cheapest great food on Earth.',
   'https://images.unsplash.com/photo-1585036156171-384164a8c675?w=1200&q=80',
   array['food','cultural','adventure'], 'shoestring', 'week', array[11,12,1,2],
   'Thailand', 'Asia', 18.79, 98.98),

  ('luang-prabang',         'Luang Prabang',      'Northern Laos',
   'Dawn alms procession, teak monasteries, and the slowest slow-boat on the Mekong.',
   'https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=1200&q=80',
   array['cultural','food'], 'shoestring', 'weekend', array[11,12,1,2,3],
   'Laos', 'Asia', 19.89, 102.13),

  ('hong-kong',             'Hong Kong',          'Island city',
   'Dim sum at dawn, a tram up the Peak, hiking trails 15 minutes from Central.',
   'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=1200&q=80',
   array['city','food','cultural'], 'splurge', 'weekend', array[10,11,12,1,2,3],
   'Hong Kong', 'Asia', 22.32, 114.17),

  ('singapore',             'Singapore',          'The Lion City',
   'Hawker centres with Michelin stars, botanical gardens in the sky, transit that always runs.',
   'https://images.unsplash.com/photo-1538485399081-7c8970d26657?w=1200&q=80',
   array['city','food','cultural'], 'splurge', 'weekend', array[2,3,4,7,8],
   'Singapore', 'Asia', 1.35, 103.82),

  ('taipei-taiwan',         'Taipei',             'Night-market heaven',
   'Xiao long bao, mountain hot springs, and the friendliest city in East Asia.',
   'https://images.unsplash.com/photo-1538485399081-7c8970d26657?w=1200&q=80',
   array['city','food','cultural'], 'comfortable', 'weekend', array[3,4,10,11,12],
   'Taiwan', 'Asia', 25.03, 121.57),

  ('samarkand-uzbekistan',  'Samarkand',          'Silk Road crossroads',
   'Turquoise domes, madrassas that stop your walk mid-stride, plov that ruins all rice forever.',
   'https://images.unsplash.com/photo-1580834341580-8c17a3a630ca?w=1200&q=80',
   array['cultural','food','off-grid'], 'shoestring', 'weekend', array[4,5,9,10],
   'Uzbekistan', 'Asia', 39.65, 66.97),

  ('tbilisi-georgia',       'Tbilisi',            'Caucasus crossroads',
   'Sulphur baths, 8,000-year-old wine, Soviet brutalism next to art-nouveau balconies.',
   'https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?w=1200&q=80',
   array['city','food','cultural'], 'shoestring', 'week', array[4,5,6,9,10],
   'Georgia', 'Asia', 41.72, 44.79),

  -- ── Europe ────────────────────────────────────────────────────────────────
  ('lofoten-norway',        'Lofoten Islands',    'Arctic Norway',
   'Sharp peaks dropping into fjords, red fishing cabins, and summer sun that never sets.',
   'https://images.unsplash.com/photo-1548777123-e216912df7d8?w=1200&q=80',
   array['adventure','nature','road-trip'], 'comfortable', 'week', array[6,7,8,2,3],
   'Norway', 'Europe', 68.21, 14.55),

  ('azores-portugal',       'The Azores',         'Mid-Atlantic Portugal',
   'Volcanic calderas, blue hydrangeas, whale-watching in the morning, thermal pools by dinner.',
   'https://images.unsplash.com/photo-1601556123240-462c6bd7d9b3?w=1200&q=80',
   array['nature','off-grid','adventure'], 'comfortable', 'week', array[5,6,7,8,9],
   'Portugal', 'Europe', 37.74, -25.67),

  ('barcelona-spain',       'Barcelona',          'Catalonia',
   'Gaudí sight-lines, a beach inside the city, tapas crawls that start at 10pm.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['city','food','cultural','beach'], 'comfortable', 'week', array[4,5,6,9,10],
   'Spain', 'Europe', 41.39, 2.17),

  ('porto-portugal',        'Porto',              'Douro Valley gateway',
   'Blue-tiled churches, port-wine cellars, Atlantic sunsets from a six-euro rooftop.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['city','food','cultural'], 'shoestring', 'weekend', array[4,5,6,9,10],
   'Portugal', 'Europe', 41.15, -8.61),

  ('amsterdam',             'Amsterdam',          'Canals + bicycles',
   'Seventeenth-century canals, brown cafés, and more bikes than you thought a city could hold.',
   'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80',
   array['city','cultural'], 'comfortable', 'weekend', array[4,5,6,9],
   'Netherlands', 'Europe', 52.37, 4.90),

  ('copenhagen',            'Copenhagen',         'Hygge HQ',
   'New Nordic restaurants, harbour swims, and design stores hiding as corner bakeries.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['city','food','cultural'], 'splurge', 'weekend', array[5,6,7,8,9],
   'Denmark', 'Europe', 55.68, 12.57),

  ('prague-czechia',        'Prague',             'Bohemian capital',
   'A fairy-tale old town, the cheapest pilsner in Europe, and a river that glows gold at sunset.',
   'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&q=80',
   array['city','cultural','food'], 'shoestring', 'weekend', array[4,5,6,9,10,12],
   'Czechia', 'Europe', 50.08, 14.44),

  ('vienna-austria',        'Vienna',             'Imperial Austria',
   'Coffeehouse culture, Klimt originals, and a walk along the Danube to work off the sachertorte.',
   'https://images.unsplash.com/photo-1555992336-fb0d29498b13?w=1200&q=80',
   array['city','cultural','food'], 'comfortable', 'weekend', array[4,5,6,9,10,12],
   'Austria', 'Europe', 48.21, 16.37),

  ('budapest-hungary',      'Budapest',           'Queen of the Danube',
   'Thermal baths, ruin pubs, Buda up top, Pest below — a city that parties in the ruins.',
   'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&q=80',
   array['city','cultural','food'], 'shoestring', 'weekend', array[4,5,6,9,10],
   'Hungary', 'Europe', 47.50, 19.04),

  ('dubrovnik-croatia',     'Dubrovnik',          'Pearl of the Adriatic',
   'Walk the city walls at dawn before the cruise ships arrive. Swim off the rocks after.',
   'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=1200&q=80',
   array['city','cultural','beach'], 'comfortable', 'weekend', array[5,6,9,10],
   'Croatia', 'Europe', 42.65, 18.09),

  ('plitvice-croatia',      'Plitvice Lakes',     'Central Croatia',
   'Sixteen turquoise pools cascading into each other. Boardwalks only — no swimming, sadly.',
   'https://images.unsplash.com/photo-1520769490916-9665aa8862a0?w=1200&q=80',
   array['nature'], 'comfortable', 'weekend', array[5,6,9,10],
   'Croatia', 'Europe', 44.88, 15.62),

  ('julian-alps-slovenia',  'Julian Alps',        'Lake Bled + Triglav',
   'Slovenia-sized mountains, a church on an island, and a cream cake worth the hike.',
   'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80',
   array['adventure','nature','food'], 'comfortable', 'week', array[6,7,8,9],
   'Slovenia', 'Europe', 46.37, 13.83),

  ('isle-of-skye',          'Isle of Skye',       'Inner Hebrides',
   'Fairy pools, the Old Man of Storr, and weather that auditions all four seasons before lunch.',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
   array['nature','road-trip','adventure'], 'comfortable', 'weekend', array[5,6,7,8,9],
   'United Kingdom', 'Europe', 57.27, -6.22),

  ('ring-of-kerry-ireland', 'Ring of Kerry',      'Southwest Ireland',
   'A day-long loop of sea cliffs, sheep-crossings, abbey ruins, and pubs with a fiddle in the corner.',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
   array['road-trip','nature','cultural'], 'comfortable', 'weekend', array[5,6,7,8,9],
   'Ireland', 'Europe', 51.95, -10.23),

  ('zermatt-switzerland',   'Zermatt',            'Matterhorn, Swiss Alps',
   'Car-free village, the most photographed mountain in Europe, glaciers you can hike in summer.',
   'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80',
   array['adventure','nature'], 'splurge', 'week', array[1,2,3,7,8,9],
   'Switzerland', 'Europe', 46.02, 7.75),

  ('amalfi-coast',          'Amalfi Coast',       'Campania, Italy',
   'Cliff-stuck villages, lemon groves, and a coastal drive you''ll be nervous about but love.',
   'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=1200&q=80',
   array['beach','cultural','food','road-trip'], 'splurge', 'week', array[5,6,9,10],
   'Italy', 'Europe', 40.63, 14.60),

  ('cinque-terre',          'Cinque Terre',       'Ligurian coast',
   'Five painted villages connected by trails and a train. Pesto at the source.',
   'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
   array['beach','cultural','food'], 'comfortable', 'weekend', array[5,6,9,10],
   'Italy', 'Europe', 44.10, 9.72),

  ('florence-tuscany',      'Florence',           'Renaissance Italy',
   'Uffizi mornings, sunset from Piazzale Michelangelo, Chianti weekends a short drive away.',
   'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&q=80',
   array['city','cultural','food'], 'comfortable', 'week', array[4,5,6,9,10],
   'Italy', 'Europe', 43.77, 11.26),

  ('venice-italy',          'Venice',             'Serenissima',
   'Get lost on purpose. Best at dawn. Spritz as the sun hits the Grand Canal.',
   'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1200&q=80',
   array['city','cultural','food'], 'splurge', 'weekend', array[4,5,10,11],
   'Italy', 'Europe', 45.44, 12.32),

  ('sicily',                'Sicily',             'Italy''s south',
   'Greek temples, volcano-top hikes, cannoli better than Palermo admits, coastlines for days.',
   'https://images.unsplash.com/photo-1555992336-fb0d29498b13?w=1200&q=80',
   array['cultural','food','beach','road-trip'], 'comfortable', 'week', array[4,5,6,9,10],
   'Italy', 'Europe', 37.60, 14.02),

  -- ── North America ─────────────────────────────────────────────────────────
  ('grand-canyon',          'Grand Canyon',       'Arizona',
   'A mile deep. Ten miles across. Go to the rim, then go inside — the river is the whole point.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['nature','adventure','road-trip'], 'shoestring', 'weekend', array[4,5,9,10],
   'United States', 'North America', 36.06, -112.14),

  ('zion-national-park',    'Zion',               'Southern Utah',
   'Red walls close in overhead. Wade the Narrows. Scramble Angel''s Landing — if heights agree.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','nature'], 'shoestring', 'weekend', array[3,4,5,9,10,11],
   'United States', 'North America', 37.30, -113.06),

  ('glacier-national-park', 'Glacier',            'Montana',
   'Going-to-the-Sun Road, grizzly sightings, and a hundred lakes that ruin every desktop wallpaper.',
   'https://images.unsplash.com/photo-1609825488888-3a766db05542?w=1200&q=80',
   array['nature','adventure','road-trip'], 'shoestring', 'week', array[6,7,8,9],
   'United States', 'North America', 48.70, -113.72),

  ('grand-teton',           'Grand Teton',        'Wyoming',
   'The sharpest skyline in the Lower 48. Paddle Jenny Lake at dawn, moose at the trailhead.',
   'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200&q=80',
   array['nature','adventure'], 'comfortable', 'weekend', array[6,7,8,9],
   'United States', 'North America', 43.79, -110.68),

  ('denali-alaska',         'Denali',             'Interior Alaska',
   'Six million acres, one 92-mile road, the highest mountain in North America at the end of it.',
   'https://images.unsplash.com/photo-1548777123-e216912df7d8?w=1200&q=80',
   array['nature','adventure','off-grid'], 'splurge', 'week', array[6,7,8],
   'United States', 'North America', 63.07, -151.01),

  ('olympic-peninsula',     'Olympic Peninsula',  'Washington State',
   'Rainforests, alpine meadows, and Pacific beaches strewn with driftwood and sea stacks — all in a weekend.',
   'https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=1200&q=80',
   array['nature','road-trip','adventure'], 'comfortable', 'weekend', array[5,6,7,8,9],
   'United States', 'North America', 47.97, -123.50),

  ('lake-tahoe',            'Lake Tahoe',         'Sierra Nevada',
   'Ski Heavenly in winter, swim off paddleboards in summer, pine-forest mornings both.',
   'https://images.unsplash.com/photo-1609825488888-3a766db05542?w=1200&q=80',
   array['nature','adventure'], 'comfortable', 'weekend', array[1,2,6,7,8,9,12],
   'United States', 'North America', 39.09, -120.04),

  ('sedona-arizona',        'Sedona',             'Red-rock country',
   'Vortex hikes, Cathedral Rock at sunset, and crystal shops every second block.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['nature','adventure'], 'comfortable', 'weekend', array[3,4,5,10,11],
   'United States', 'North America', 34.87, -111.76),

  ('santa-fe-taos',         'Santa Fe + Taos',    'Northern New Mexico',
   'Adobe walls, green chile on everything, high-desert light that painters keep trying to catch.',
   'https://images.unsplash.com/photo-1585036156171-384164a8c675?w=1200&q=80',
   array['cultural','food','road-trip'], 'comfortable', 'weekend', array[4,5,6,9,10],
   'United States', 'North America', 35.69, -105.94),

  ('new-orleans',           'New Orleans',        'Louisiana',
   'Brass-band sidewalks, gumbo at 1am, cemeteries above ground, and the Quarter always humming.',
   'https://images.unsplash.com/photo-1512813195386-6cf811ad3542?w=1200&q=80',
   array['city','food','cultural'], 'shoestring', 'weekend', array[2,3,4,10,11],
   'United States', 'North America', 29.95, -90.07),

  ('charleston-savannah',   'Charleston + Savannah','Lowcountry South',
   'Live oaks dripping Spanish moss, pastel houses, shrimp-and-grits porches.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['cultural','food','road-trip'], 'comfortable', 'weekend', array[3,4,5,10,11],
   'United States', 'North America', 32.78, -79.93),

  ('nashville',             'Nashville',          'Music City',
   'Honky-tonks on Broadway, hot chicken on Nolensville, bluegrass in a back room you had to be told about.',
   'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200&q=80',
   array['city','food','cultural'], 'comfortable', 'weekend', array[4,5,6,9,10],
   'United States', 'North America', 36.16, -86.78),

  ('acadia-maine',          'Acadia',             'Maine coast',
   'First sunrise in the US, granite peaks dropping to the Atlantic, lobster rolls every 3 miles.',
   'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&q=80',
   array['nature','road-trip'], 'comfortable', 'weekend', array[6,7,8,9,10],
   'United States', 'North America', 44.35, -68.21),

  ('outer-banks-nc',        'Outer Banks',        'North Carolina',
   'Wild horses on the beach, the first flight''s dune, seafood shacks where locals actually eat.',
   'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
   array['beach','nature','road-trip'], 'shoestring', 'weekend', array[5,6,7,8,9,10],
   'United States', 'North America', 35.56, -75.47),

  ('quebec-city',           'Québec City',        'A slice of Europe',
   'Walled old town, Château Frontenac on the bluff, poutine after ice-skating.',
   'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=1200&q=80',
   array['city','cultural','food'], 'comfortable', 'weekend', array[1,2,6,7,8,9,12],
   'Canada', 'North America', 46.81, -71.22),

  ('vancouver-island',      'Vancouver Island',   'British Columbia',
   'Storm-watching in Tofino, whale pods off Victoria, old-growth forests you can drive to.',
   'https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=1200&q=80',
   array['nature','road-trip','adventure'], 'comfortable', 'week', array[5,6,7,8,9,10],
   'Canada', 'North America', 49.65, -125.45),

  ('yucatan-merida',        'Mérida + Yucatán',   'Mexican south',
   'Cenote swims, Mayan ruins without the crowds, a colonial grid built on a pyramid.',
   'https://images.unsplash.com/photo-1509233725247-49e657c54213?w=1200&q=80',
   array['cultural','beach','food'], 'shoestring', 'week', array[11,12,1,2,3,4],
   'Mexico', 'North America', 20.97, -89.62),

  ('baja-california-sur',   'Baja California Sur','Mexico',
   'Desert meets sea, whale sharks in La Paz, tacos de pescado every block.',
   'https://images.unsplash.com/photo-1533929736458-ca588d08c8be?w=1200&q=80',
   array['beach','adventure','road-trip'], 'comfortable', 'week', array[11,12,1,2,3,4],
   'Mexico', 'North America', 23.05, -109.70),

  ('guatemala-antigua',     'Antigua',            'Colonial Guatemala',
   'Cobblestones, a volcano smoking over the skyline, Saturday markets that pour out of the plaza.',
   'https://images.unsplash.com/photo-1585036156171-384164a8c675?w=1200&q=80',
   array['cultural','food'], 'shoestring', 'weekend', array[11,12,1,2,3,4],
   'Guatemala', 'North America', 14.56, -90.73),

  ('belize-cayes',          'Belize Cayes',       'Caribbean Belize',
   'Barrier-reef diving, hammock afternoons on Caye Caulker, jerk snapper grilled on the sand.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['beach','adventure'], 'comfortable', 'week', array[11,12,1,2,3,4,5],
   'Belize', 'North America', 17.74, -88.03),

  -- ── South America ─────────────────────────────────────────────────────────
  ('machu-picchu',          'Machu Picchu',       'Sacred Valley, Peru',
   'Hike the Inca Trail in, or take the train — either way, that first view hits differently.',
   'https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1200&q=80',
   array['cultural','adventure','nature'], 'comfortable', 'week', array[4,5,6,9,10],
   'Peru', 'South America', -13.16, -72.55),

  ('cusco-sacred-valley',   'Cusco',              'Andean Peru',
   'Red-tile rooftops, Inca walls, ceviche at altitude, and the Sacred Valley a collectivo away.',
   'https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=1200&q=80',
   array['cultural','food','adventure'], 'shoestring', 'week', array[4,5,6,9,10],
   'Peru', 'South America', -13.53, -71.97),

  ('galapagos-islands',     'Galápagos Islands',  'Ecuador',
   'Blue-footed boobies, snorkelling with sea lions, Darwin''s living laboratory — and no it''s not a zoo.',
   'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=1200&q=80',
   array['nature','adventure','off-grid'], 'splurge', 'week', array[6,7,8,12,1,2],
   'Ecuador', 'South America', -0.74, -90.30),

  ('cartagena-colombia',    'Cartagena',          'Colombian Caribbean',
   'Walled old town in pastel, salsa in the plaza, ceviche carts at midnight, sea breeze always.',
   'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?w=1200&q=80',
   array['beach','cultural','food'], 'shoestring', 'weekend', array[12,1,2,3,4],
   'Colombia', 'South America', 10.39, -75.51),

  ('colombia-coffee-region','Zona Cafetera',      'Colombian coffee country',
   'Finca stays, hummingbirds at breakfast, coffee tastings that actually teach you something.',
   'https://images.unsplash.com/photo-1518182170546-07661fd94144?w=1200&q=80',
   array['nature','food','cultural'], 'shoestring', 'week', array[12,1,2,6,7,8],
   'Colombia', 'South America', 4.81, -75.69),

  ('rio-de-janeiro',        'Rio de Janeiro',     'Cidade Maravilhosa',
   'Ipanema mornings, samba at Pedra do Sal, the Christ looking over everyone like a bouncer.',
   'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?w=1200&q=80',
   array['city','beach','food','cultural'], 'comfortable', 'week', array[4,5,9,10,11,12],
   'Brazil', 'South America', -22.91, -43.17),

  ('iguazu-falls',          'Iguazú Falls',       'Argentina / Brazil border',
   '275 separate waterfalls. Three times wider than Niagara. The rainforest is the setting.',
   'https://images.unsplash.com/photo-1520769490916-9665aa8862a0?w=1200&q=80',
   array['nature','adventure'], 'comfortable', 'weekend', array[4,5,6,8,9,10],
   'Argentina', 'South America', -25.69, -54.44),

  ('salar-de-uyuni',        'Salar de Uyuni',     'Bolivian salt flats',
   'A mirror the size of a small country. Drive onto it. Take absurd photos. Sleep in a salt hotel.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','nature','off-grid'], 'shoestring', 'weekend', array[1,2,3,4,11,12],
   'Bolivia', 'South America', -20.13, -67.49),

  ('atacama-desert',        'Atacama Desert',     'Northern Chile',
   'Mars-like valleys, flamingo lagoons, geysers at 14,000 ft, and the clearest night sky on Earth.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','nature','off-grid'], 'comfortable', 'week', array[3,4,5,9,10,11],
   'Chile', 'South America', -22.91, -68.20),

  ('easter-island',         'Rapa Nui',           'Easter Island, Chile',
   'The most remote inhabited place on Earth, 887 stone ancestors, Polynesian heritage all around.',
   'https://images.unsplash.com/photo-1601556123240-462c6bd7d9b3?w=1200&q=80',
   array['cultural','off-grid','nature'], 'splurge', 'weekend', array[1,2,3,10,11,12],
   'Chile', 'South America', -27.12, -109.37),

  -- ── Oceania ───────────────────────────────────────────────────────────────
  ('great-barrier-reef',    'Great Barrier Reef', 'Queensland, Australia',
   'The largest living structure on Earth. Dive it now — your grandkids may not get to.',
   'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=1200&q=80',
   array['beach','adventure','nature'], 'splurge', 'week', array[6,7,8,9,10,11],
   'Australia', 'Oceania', -18.29, 147.70),

  ('sydney-australia',      'Sydney',             'Harbour city',
   'Ferry commutes past the Opera House, Bondi laps, flat whites that started the trend everywhere.',
   'https://images.unsplash.com/photo-1538485399081-7c8970d26657?w=1200&q=80',
   array['city','beach','food'], 'splurge', 'week', array[3,4,5,10,11],
   'Australia', 'Oceania', -33.87, 151.21),

  ('great-ocean-road',      'Great Ocean Road',   'Victoria, Australia',
   'Koalas in gum trees, the Twelve Apostles, surf towns that close at 4pm and charge nothing.',
   'https://images.unsplash.com/photo-1449034446853-66c86144b0ad?w=1200&q=80',
   array['road-trip','nature','beach'], 'comfortable', 'weekend', array[11,12,1,2,3,4],
   'Australia', 'Oceania', -38.68, 143.68),

  ('outback-uluru',         'Uluru',              'Red Centre',
   'The rock changes colour six times between sunset and sunrise. Sleep out. Listen.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','cultural','off-grid'], 'comfortable', 'weekend', array[5,6,7,8,9],
   'Australia', 'Oceania', -25.34, 131.03),

  ('tasmania-australia',    'Tasmania',           'Australia''s island state',
   'Cradle Mountain, MONA, oysters straight from the pontoon, some of the cleanest air on record.',
   'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=1200&q=80',
   array['nature','adventure','food'], 'comfortable', 'week', array[11,12,1,2,3],
   'Australia', 'Oceania', -42.04, 146.54),

  ('new-zealand-north',     'North Island',       'New Zealand',
   'Geothermal wonderlands, Māori culture, black-sand surf breaks, and wine in the Hawke''s Bay.',
   'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?w=1200&q=80',
   array['nature','cultural','food','road-trip'], 'comfortable', 'week', array[11,12,1,2,3,4],
   'New Zealand', 'Oceania', -38.0, 176.0),

  ('fiji-yasawas',          'Yasawa Islands',     'Fiji',
   'Island-hopping backpacker boats, kava with villagers, the friendliest hellos on Earth.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['beach','off-grid','cultural'], 'shoestring', 'week', array[5,6,7,8,9,10],
   'Fiji', 'Oceania', -16.92, 177.40),

  ('bora-bora',             'Bora Bora',          'French Polynesia',
   'The cliché overwater bungalow — except the lagoon actually is that colour.',
   'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1200&q=80',
   array['beach'], 'splurge', 'week', array[5,6,7,8,9,10],
   'French Polynesia', 'Oceania', -16.50, -151.74),

  ('rarotonga-cook',        'Rarotonga',          'Cook Islands',
   'Cycle the whole island in a morning, swim in a lagoon the rest of the day, no traffic lights anywhere.',
   'https://images.unsplash.com/photo-1509233725247-49e657c54213?w=1200&q=80',
   array['beach','off-grid'], 'comfortable', 'week', array[5,6,7,8,9,10],
   'Cook Islands', 'Oceania', -21.24, -159.78),

  ('vanuatu',               'Vanuatu',            'South Pacific',
   'Active volcanoes you can peer into, blue holes, Melanesian string-band sunsets.',
   'https://images.unsplash.com/photo-1601556123240-462c6bd7d9b3?w=1200&q=80',
   array['adventure','off-grid','beach'], 'comfortable', 'week', array[4,5,6,7,8,9,10],
   'Vanuatu', 'Oceania', -17.74, 168.31),

  -- ── Middle East ───────────────────────────────────────────────────────────
  ('wadi-rum-jordan',       'Wadi Rum',           'Jordan''s desert',
   'Sleep in a Bedouin camp under Lawrence''s stars. Scramble sandstone by day. Tea on repeat.',
   'https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=1200&q=80',
   array['adventure','off-grid','cultural'], 'comfortable', 'weekend', array[3,4,5,9,10,11],
   'Jordan', 'Asia', 29.58, 35.42),

  ('oman-muscat',           'Oman',               'Muscat + the desert',
   'Fjords in the north, empty quarter sands in the south, a capital where the sea meets the mountains.',
   'https://images.unsplash.com/photo-1580834341580-8c17a3a630ca?w=1200&q=80',
   array['adventure','cultural','off-grid'], 'comfortable', 'week', array[10,11,12,1,2,3],
   'Oman', 'Asia', 23.59, 58.54),

  ('dubai-uae',             'Dubai',              'Futuristic Gulf',
   'The tallest everything, desert-dune dinners, and a skyline that didn''t exist 30 years ago.',
   'https://images.unsplash.com/photo-1538485399081-7c8970d26657?w=1200&q=80',
   array['city','beach'], 'splurge', 'weekend', array[10,11,12,1,2,3],
   'United Arab Emirates', 'Asia', 25.20, 55.27),

  ('cappadocia-turkey',     'Cappadocia',         'Central Anatolia',
   'Hot-air balloons at sunrise over fairy chimneys. Sleep in a cave hotel. It''s a postcard that works.',
   'https://images.unsplash.com/photo-1541432901042-2d8bd64b4a9b?w=1200&q=80',
   array['adventure','cultural','nature'], 'comfortable', 'weekend', array[4,5,6,9,10],
   'Turkey', 'Asia', 38.66, 34.83),

  ('antalya-turkish-riviera','Antalya',           'Turkish Riviera',
   'Lycian ruins tumbling into turquoise water, gulet cruises, and a food scene way beyond kebabs.',
   'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=1200&q=80',
   array['beach','cultural','food'], 'shoestring', 'week', array[5,6,9,10],
   'Turkey', 'Asia', 36.89, 30.71),

  -- ── Polar / remote islands ────────────────────────────────────────────────
  ('greenland',             'Greenland',          'Ilulissat icefjord',
   'Icebergs the size of city blocks calving off daily. Dog-sled in spring, midnight sun in summer.',
   'https://images.unsplash.com/photo-1548777123-e216912df7d8?w=1200&q=80',
   array['adventure','nature','off-grid'], 'splurge', 'week', array[3,4,5,6,7,8],
   'Greenland', 'Europe', 69.22, -51.10),

  ('antarctica-peninsula',  'Antarctic Peninsula','White continent',
   'Penguins that have never heard of fear, humpbacks feeding beside the ship, ten-minute sunsets that last hours.',
   'https://images.unsplash.com/photo-1548777123-e216912df7d8?w=1200&q=80',
   array['adventure','nature','off-grid'], 'splurge', 'long', array[11,12,1,2,3],
   'Antarctica', 'Antarctica', -64.50, -60.00),

  ('south-georgia-island',  'South Georgia',      'Sub-Antarctic',
   'Half a million king penguins on a single beach. Shackleton''s grave. Not on the way to anywhere.',
   'https://images.unsplash.com/photo-1548777123-e216912df7d8?w=1200&q=80',
   array['adventure','nature','off-grid'], 'splurge', 'long', array[11,12,1,2,3],
   'United Kingdom', 'Antarctica', -54.43, -36.58),

  ('yakushima-japan',       'Yakushima',          'Southern Japan',
   'Two-thousand-year-old cedars, rainforest trails Miyazaki drew from, onsen by the sea.',
   'https://images.unsplash.com/photo-1524413840807-0c3cb6fa808d?w=1200&q=80',
   array['nature','off-grid','cultural'], 'comfortable', 'weekend', array[3,4,5,10,11],
   'Japan', 'Asia', 30.36, 130.55),

  ('shetland-islands',      'Shetland',           'Subarctic Scotland',
   'Puffins, simmer dim midnight light, Norse heritage, and knitwear worth the trip alone.',
   'https://images.unsplash.com/photo-1601556123240-462c6bd7d9b3?w=1200&q=80',
   array['off-grid','nature','cultural'], 'comfortable', 'weekend', array[5,6,7,8],
   'United Kingdom', 'Europe', 60.30, -1.22)

on conflict (slug) do nothing;

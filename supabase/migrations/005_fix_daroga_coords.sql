-- Fix Daroga State Park coordinates on any existing seeded trips.
-- The original seed (003_daroga_trip_seed.sql) used approximate coordinates
-- that were off by a few miles. Correct location: ~47.9131, -120.0331.

update trips
set latitude = 47.9131,
    longitude = -120.0331
where location ilike 'Daroga State Park%'
  and latitude between 47.85 and 47.87
  and longitude between -119.99 and -119.97;

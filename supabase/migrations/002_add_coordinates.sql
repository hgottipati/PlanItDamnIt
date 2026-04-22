-- Add coordinates to trips for map display
alter table trips add column if not exists latitude double precision;
alter table trips add column if not exists longitude double precision;

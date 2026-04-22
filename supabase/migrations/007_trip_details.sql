-- Rich trip details stored as a single flexible JSONB column
alter table trips add column if not exists details jsonb default '{}';

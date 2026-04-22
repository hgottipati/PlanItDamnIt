-- Trip sharing: allow owners to mark a trip as publicly viewable.
-- Anyone with the share URL can then read that single trip (including
-- anonymous / logged-out visitors). Owners retain exclusive write access.

-- 1. Add the flag. Default false so existing trips stay private.
alter table trips
  add column if not exists is_public boolean not null default false;

-- Helpful partial index for the public read lookups.
create index if not exists trips_is_public_idx
  on trips (is_public)
  where is_public = true;

-- 2. Replace the catch-all "Users manage own trips" policy with granular
--    per-action policies so we can allow public SELECTs without also
--    allowing public writes.
drop policy if exists "Users manage own trips" on trips;

create policy "Owners can read their trips" on trips
  for select
  using (auth.uid() = user_id);

create policy "Anyone can read public trips" on trips
  for select
  using (is_public = true);

create policy "Owners can insert trips" on trips
  for insert
  with check (auth.uid() = user_id);

create policy "Owners can update trips" on trips
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Owners can delete trips" on trips
  for delete
  using (auth.uid() = user_id);

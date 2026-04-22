create table if not exists ideas (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  title text not null,
  location text,
  country text,
  country_code text,
  category text default 'international',
  image_url text,
  description text,
  notes text,
  latitude double precision,
  longitude double precision,
  source_url text,
  wiki_url text,
  status text default 'wishlist' check (status in ('wishlist', 'planned', 'visited')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table ideas enable row level security;
create policy "Users manage own ideas" on ideas
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create trigger ideas_updated_at before update on ideas
  for each row execute function update_updated_at();

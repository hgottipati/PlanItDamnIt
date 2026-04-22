alter table ideas add column if not exists start_date date;
alter table ideas add column if not exists end_date date;
alter table ideas add column if not exists tags text[] default '{}';

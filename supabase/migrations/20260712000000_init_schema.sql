-- Faithful: initial schema
-- Mirrors src/lib/types.ts (Prayer, Tag, PrayerUpdate) plus profiles/reflections
-- that the mock data layer doesn't model yet.

-- ---------------------------------------------------------------------------
-- profiles: one row per auth.users row, for app-specific settings.
-- auth.users itself is managed by Supabase; we don't own that table.
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  reflection_tone text not null default 'gentle' check (reflection_tone in ('gentle', 'direct')),
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "profiles: owner select" on profiles
  for select using (id = auth.uid());
create policy "profiles: owner insert" on profiles
  for insert with check (id = auth.uid());
create policy "profiles: owner update" on profiles
  for update using (id = auth.uid());

-- Auto-create a profile row whenever a new auth user signs up, and seed
-- their default tags at the same time (see below). This runs as the
-- Postgres function owner (security definer), bypassing RLS just for
-- this one bootstrap step.
create function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id);

  insert into public.tags (user_id, name, hue, is_default)
  values
    (new.id, 'Thanksgiving', 45, true),
    (new.id, 'Intercession', 220, true),
    (new.id, 'Confession', 0, true),
    (new.id, 'Petition', 160, true);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
-- tags: default + user-created, each with a hue for the UI's color chip.
-- ---------------------------------------------------------------------------
create table tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  hue integer not null check (hue >= 0 and hue < 360),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

alter table tags enable row level security;

create policy "tags: owner all" on tags
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- prayers: the core journal entry.
-- `preview` is intentionally not stored here — derive it from `body`
-- (e.g. truncate) at query time, so there's no risk of it drifting out
-- of sync with the full text.
-- ---------------------------------------------------------------------------
create table prayers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  favorite boolean not null default false,
  answered boolean not null default false,
  answered_at timestamptz,
  created_at timestamptz not null default now()
);

alter table prayers enable row level security;

create policy "prayers: owner all" on prayers
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create index prayers_user_created_idx on prayers (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- prayer_tags: many-to-many between prayers and tags.
-- user_id is duplicated here (rather than joining through prayers/tags)
-- so the RLS policy is a direct column check, not a subquery.
-- ---------------------------------------------------------------------------
create table prayer_tags (
  prayer_id uuid not null references prayers (id) on delete cascade,
  tag_id uuid not null references tags (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (prayer_id, tag_id)
);

alter table prayer_tags enable row level security;

create policy "prayer_tags: owner all" on prayer_tags
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- prayer_updates: threaded dated updates under a prayer.
-- ---------------------------------------------------------------------------
create table prayer_updates (
  id uuid primary key default gen_random_uuid(),
  prayer_id uuid not null references prayers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

alter table prayer_updates enable row level security;

create policy "prayer_updates: owner all" on prayer_updates
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create index prayer_updates_prayer_idx on prayer_updates (prayer_id, created_at);

-- ---------------------------------------------------------------------------
-- ai_reflections: generated once per prayer (kept separate from `prayers`
-- since it's produced async/streamed, and could be regenerated later).
-- ---------------------------------------------------------------------------
create table ai_reflections (
  id uuid primary key default gen_random_uuid(),
  prayer_id uuid not null references prayers (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  verse text not null,
  verse_ref text not null,
  question text not null,
  created_at timestamptz not null default now()
);

alter table ai_reflections enable row level security;

create policy "ai_reflections: owner all" on ai_reflections
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

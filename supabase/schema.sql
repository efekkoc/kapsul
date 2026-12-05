-- ============================================================
-- Kapsül — Supabase PostgreSQL Schema
-- ============================================================
-- Run this SQL in your Supabase Dashboard -> SQL Editor.

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. capsules table
-- ------------------------------------------------------------
create table if not exists public.capsules (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(trim(title)) between 1 and 80),
  max_shots integer not null default 10 check (max_shots between 1 and 50),
  reveal_at timestamptz not null,
  created_by text not null check (char_length(trim(created_by)) between 1 and 50),
  blind_mode boolean not null default false,
  frame_theme text not null default 'cream',
  prompts jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists capsules_slug_idx on public.capsules (slug);
create index if not exists capsules_reveal_at_idx on public.capsules (reveal_at);

-- ------------------------------------------------------------
-- 2. photos table
-- ------------------------------------------------------------
create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  guest_id text not null check (char_length(trim(guest_id)) between 8 and 100),
  guest_name text not null check (char_length(trim(guest_name)) between 1 and 50),
  r2_key text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists photos_capsule_id_idx on public.photos (capsule_id, created_at asc);
create index if not exists photos_capsule_guest_idx on public.photos (capsule_id, guest_id);

-- ------------------------------------------------------------
-- 3. Server-side atomic enforcement trigger
--    Guarantees shot limit & reveal-time lock even under
--    concurrent mobile uploads.
-- ------------------------------------------------------------
create or replace function public.enforce_photo_constraints()
returns trigger
language plpgsql
security definer
as $$
declare
  v_max_shots integer;
  v_reveal_at timestamptz;
  v_current_shots integer;
begin
  -- Serialize concurrent inserts for the same (capsule_id, guest_id)
  perform pg_advisory_xact_lock(hashtext(new.capsule_id::text || ':' || new.guest_id));

  select max_shots, reveal_at
    into v_max_shots, v_reveal_at
    from public.capsules
   where id = new.capsule_id;

  if not found then
    raise exception 'CAPSULE_NOT_FOUND' using errcode = 'P0002';
  end if;

  if now() >= v_reveal_at then
    raise exception 'CAPSULE_ALREADY_REVEALED' using errcode = 'P0001';
  end if;

  select count(*)
    into v_current_shots
    from public.photos
   where capsule_id = new.capsule_id
     and guest_id = new.guest_id;

  if v_current_shots >= v_max_shots then
    raise exception 'SHOT_LIMIT_REACHED' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_photo_constraints on public.photos;
create trigger trg_enforce_photo_constraints
  before insert on public.photos
  for each row
  execute function public.enforce_photo_constraints();

-- ------------------------------------------------------------
-- 4. Row Level Security (RLS)
--    All reads/writes go exclusively through Next.js API routes
--    using SUPABASE_SERVICE_ROLE_KEY so locked photos can never
--    be queried directly from the browser before reveal_at.
-- ------------------------------------------------------------
alter table public.capsules enable row level security;
alter table public.photos enable row level security;

-- No public anon/authenticated policies are intentionally granted.

create table if not exists public.capsule_reminders (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  email text not null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (capsule_id, email)
);

create table if not exists public.print_orders (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  customer_name text not null,
  contact text not null,
  address text not null,
  frame_theme text not null default 'cream',
  photo_count integer not null,
  photo_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.capsule_reminders enable row level security;
alter table public.print_orders enable row level security;

-- EightGates Workout Tracker schema for Supabase (Postgres)
-- Paste this whole file into Supabase -> SQL Editor -> Run.

create table if not exists public.user_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  unit text not null default 'kg' check (unit in ('kg', 'lb')),
  default_sets integer not null default 2 check (default_sets >= 1 and default_sets <= 10),
  days jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  day_key text not null check (day_key in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')),
  exercise_key text not null,
  exercise_name text not null,
  weight numeric(6,2) not null default 0,
  sets integer not null default 3 check (sets >= 1 and sets <= 50),
  reps integer not null default 10 check (reps >= 1 and reps <= 500),
  unit text not null default 'kg' check (unit in ('kg', 'lb')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date, exercise_key)
);

create index if not exists workout_logs_user_date_idx
  on public.workout_logs (user_id, log_date desc);

create index if not exists workout_logs_user_exercise_idx
  on public.workout_logs (user_id, exercise_key, log_date desc);

-- Ensure authenticated users can access these tables through the Data API (RLS restricts rows).
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_plans to authenticated;
grant select, insert, update, delete on public.workout_logs to authenticated;

-- Row Level Security: every user sees and edits only their own rows.
alter table public.user_plans enable row level security;
alter table public.workout_logs enable row level security;

drop policy if exists "Users read own plan" on public.user_plans;
drop policy if exists "Users insert own plan" on public.user_plans;
drop policy if exists "Users update own plan" on public.user_plans;
drop policy if exists "Users delete own plan" on public.user_plans;

create policy "Users read own plan"
  on public.user_plans for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users insert own plan"
  on public.user_plans for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users update own plan"
  on public.user_plans for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own plan"
  on public.user_plans for delete to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users read own logs" on public.workout_logs;
drop policy if exists "Users insert own logs" on public.workout_logs;
drop policy if exists "Users update own logs" on public.workout_logs;
drop policy if exists "Users delete own logs" on public.workout_logs;

create policy "Users read own logs"
  on public.workout_logs for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users insert own logs"
  on public.workout_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users update own logs"
  on public.workout_logs for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own logs"
  on public.workout_logs for delete to authenticated
  using ((select auth.uid()) = user_id);

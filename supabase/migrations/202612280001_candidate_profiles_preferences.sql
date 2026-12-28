-- Atama Rotası: geçici OTP prototipi için aday profilleri ve tercih tabloları
-- Supabase SQL Editor'da çalıştırın. Gerçek SMS doğrulaması öncesi geçici giriş kaldırılacaktır.

create table if not exists public.candidate_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  branch text not null,
  gender text not null check (gender in ('male', 'female')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_profiles_phone_unique unique (phone)
);

create table if not exists public.candidate_preferences (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references auth.users(id) on delete cascade,
  period_id uuid not null references public.appointment_periods(id) on delete cascade,
  position_id uuid not null references public.positions(id) on delete cascade,
  preference_order integer not null check (preference_order > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint candidate_preferences_order_unique unique (candidate_id, period_id, preference_order),
  constraint candidate_preferences_position_unique unique (candidate_id, period_id, position_id)
);

create index if not exists candidate_preferences_period_position_idx
  on public.candidate_preferences(period_id, position_id);

alter table public.candidate_profiles enable row level security;
alter table public.candidate_preferences enable row level security;

drop policy if exists "Candidates can view own profile" on public.candidate_profiles;
create policy "Candidates can view own profile"
  on public.candidate_profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Candidates can insert own profile" on public.candidate_profiles;
create policy "Candidates can insert own profile"
  on public.candidate_profiles for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "Candidates can update own profile" on public.candidate_profiles;
create policy "Candidates can update own profile"
  on public.candidate_profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Candidates can view own preferences" on public.candidate_preferences;
create policy "Candidates can view own preferences"
  on public.candidate_preferences for select to authenticated
  using (auth.uid() = candidate_id);

drop policy if exists "Candidates can insert own preferences" on public.candidate_preferences;
create policy "Candidates can insert own preferences"
  on public.candidate_preferences for insert to authenticated
  with check (auth.uid() = candidate_id);

drop policy if exists "Candidates can update own preferences" on public.candidate_preferences;
create policy "Candidates can update own preferences"
  on public.candidate_preferences for update to authenticated
  using (auth.uid() = candidate_id) with check (auth.uid() = candidate_id);

drop policy if exists "Candidates can delete own preferences" on public.candidate_preferences;
create policy "Candidates can delete own preferences"
  on public.candidate_preferences for delete to authenticated
  using (auth.uid() = candidate_id);

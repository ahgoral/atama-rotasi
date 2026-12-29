-- Phone lookup is callable only by the server using the Supabase service-role key.
-- A per-IP rolling window limits lookup attempts to 10 per 10 minutes.

create table if not exists public.auth_phone_lookup_limits (
  ip_hash text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0
);

alter table public.auth_phone_lookup_limits enable row level security;
revoke all on public.auth_phone_lookup_limits from anon, authenticated, public;

create or replace function public.auth_phone_lookup_allowed(p_ip_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  insert into public.auth_phone_lookup_limits (ip_hash, window_started_at, request_count)
  values (p_ip_hash, now(), 1)
  on conflict (ip_hash) do update
    set window_started_at = case
          when public.auth_phone_lookup_limits.window_started_at < now() - interval '10 minutes' then now()
          else public.auth_phone_lookup_limits.window_started_at
        end,
        request_count = case
          when public.auth_phone_lookup_limits.window_started_at < now() - interval '10 minutes' then 1
          else public.auth_phone_lookup_limits.request_count + 1
        end
  returning request_count into v_count;

  return v_count <= 10;
end;
$$;

create or replace function public.auth_candidate_phone_exists(p_phone text)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.candidate_profiles
    where phone = regexp_replace(p_phone, '[^0-9]', '', 'g')
  );
$$;

revoke all on function public.auth_phone_lookup_allowed(text) from public, anon, authenticated;
revoke all on function public.auth_candidate_phone_exists(text) from public, anon, authenticated;
grant execute on function public.auth_phone_lookup_allowed(text) to service_role;
grant execute on function public.auth_candidate_phone_exists(text) to service_role;

-- Periodically discard expired IP hashes; this does not affect active limits.
delete from public.auth_phone_lookup_limits
where window_started_at < now() - interval '1 day';

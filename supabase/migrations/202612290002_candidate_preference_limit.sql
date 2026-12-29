-- Enforce the official DHY maximum of ten preferences per candidate and period.
-- The advisory transaction lock prevents concurrent inserts from exceeding the limit.
create or replace function public.enforce_candidate_preference_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_count integer;
begin
  if tg_op = 'UPDATE'
     and new.candidate_id = old.candidate_id
     and new.period_id = old.period_id then
    return new;
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(new.candidate_id::text || ':' || new.period_id::text, 0)
  );

  select count(*)
    into existing_count
    from public.candidate_preferences
   where candidate_id = new.candidate_id
     and period_id = new.period_id;

  if existing_count >= 10 then
    raise exception 'Bir dönem için en fazla 10 tercih kaydedilebilir.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists candidate_preferences_limit_trigger
  on public.candidate_preferences;

create trigger candidate_preferences_limit_trigger
before insert or update of candidate_id, period_id
on public.candidate_preferences
for each row
execute function public.enforce_candidate_preference_limit();

revoke all on function public.enforce_candidate_preference_limit() from public;

-- Keep candidate identity fields consistent with already-saved preferences.
-- The same candidate-level advisory lock is used by preference writes.
create or replace function public.prevent_profile_change_with_preferences()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.branch is distinct from old.branch
     or new.gender is distinct from old.gender then
    perform pg_advisory_xact_lock(hashtextextended(old.id::text, 0));

    if exists (
      select 1
        from public.candidate_preferences cp
       where cp.candidate_id = old.id
    ) then
      raise exception 'Kayıtlı tercihleriniz bulunduğu için branş veya cinsiyet bilginizi değiştiremezsiniz. Önce tercih listenizi silin.'
        using errcode = 'check_violation';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists candidate_profile_preference_guard
  on public.candidate_profiles;

create trigger candidate_profile_preference_guard
before update of branch, gender
on public.candidate_profiles
for each row
execute function public.prevent_profile_change_with_preferences();

revoke all on function public.prevent_profile_change_with_preferences() from public;

-- Validate direct API writes as well as writes made through the application RPC.
create or replace function public.validate_candidate_preference()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_branch text;
  v_gender text;
  v_period_id uuid;
begin
  if auth.uid() is not null and auth.uid() <> new.candidate_id then
    raise exception 'Yalnızca kendi tercihlerinizi değiştirebilirsiniz.'
      using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.candidate_id::text, 0));

  select cp.branch, cp.gender
    into v_branch, v_gender
    from public.candidate_profiles cp
   where cp.id = new.candidate_id;

  select p.period_id
    into v_period_id
    from public.positions p
   where p.id = new.position_id;

  if v_branch is null or v_gender is null or v_period_id is distinct from new.period_id
     or not exists (
       select 1
         from public.positions p
        where p.id = new.position_id
          and p.period_id = new.period_id
          and p.branch = v_branch
          and (
            p.details->>'gender_restriction' is distinct from 'male'
            or v_gender = 'male'
          )
     ) then
    raise exception 'Tercih edilen kadro adayın branşına, cinsiyetine veya dönemine uygun değil.'
      using errcode = 'check_violation';
  end if;

  return new;
end;
$$;

drop trigger if exists candidate_preference_integrity_guard
  on public.candidate_preferences;

create trigger candidate_preference_integrity_guard
before insert or update of candidate_id, period_id, position_id
on public.candidate_preferences
for each row
execute function public.validate_candidate_preference();

revoke all on function public.validate_candidate_preference() from public;

-- Serialize the RPC against profile edits for the same candidate.
create or replace function public.save_candidate_preferences(
  p_period_id uuid,
  p_position_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_candidate_id uuid := auth.uid();
  v_branch text;
  v_gender text;
  v_count integer;
  v_valid_count integer;
begin
  if v_candidate_id is null then
    raise exception 'Tercihleri kaydetmek için giriş yapmalısınız.'
      using errcode = '28000';
  end if;

  if p_period_id is null or not exists (
    select 1 from public.appointment_periods ap where ap.id = p_period_id
  ) then
    raise exception 'Geçerli bir atama dönemi bulunamadı.'
      using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_candidate_id::text, 0));

  if coalesce(cardinality(p_position_ids), 0) > 10 then
    raise exception 'Bir dönem için en fazla 10 tercih kaydedilebilir.'
      using errcode = 'check_violation';
  end if;

  if coalesce(cardinality(p_position_ids), 0) <> (
    select count(distinct requested.position_id)::integer
      from unnest(coalesce(p_position_ids, '{}'::uuid[])) as requested(position_id)
  ) then
    raise exception 'Aynı kadro birden fazla kez seçilemez veya geçersiz seçim var.'
      using errcode = 'check_violation';
  end if;

  select cp.branch, cp.gender
    into v_branch, v_gender
    from public.candidate_profiles cp
   where cp.id = v_candidate_id;

  if v_branch is null or v_gender is null then
    raise exception 'Aday profili bulunamadı veya eksik.'
      using errcode = '23503';
  end if;

  select count(*)::integer
    into v_count
    from unnest(coalesce(p_position_ids, '{}'::uuid[])) as requested(position_id);

  select count(*)::integer
    into v_valid_count
    from unnest(coalesce(p_position_ids, '{}'::uuid[])) as requested(position_id)
    join public.positions p on p.id = requested.position_id
   where p.period_id = p_period_id
     and p.branch = v_branch
     and (
       p.details->>'gender_restriction' is distinct from 'male'
       or v_gender = 'male'
     );

  if v_valid_count <> v_count then
    raise exception 'Seçimleriniz arasında branşınıza, cinsiyetinize veya döneme uygun olmayan kadro var. Listeyi yenileyip tekrar deneyin.'
      using errcode = 'check_violation';
  end if;

  delete from public.candidate_preferences
   where candidate_id = v_candidate_id
     and period_id = p_period_id;

  insert into public.candidate_preferences (
    candidate_id, period_id, position_id, preference_order
  )
  select v_candidate_id, p_period_id, requested.position_id, requested.ordinality::integer
    from unnest(coalesce(p_position_ids, '{}'::uuid[]))
         with ordinality as requested(position_id, ordinality);
end;
$$;

revoke all on function public.save_candidate_preferences(uuid, uuid[]) from public;
grant execute on function public.save_candidate_preferences(uuid, uuid[]) to authenticated;

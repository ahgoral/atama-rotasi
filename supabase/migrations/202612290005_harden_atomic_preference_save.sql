-- Harden the atomic preference save RPC.
-- Serialize concurrent saves for the same candidate/period and validate every
-- requested position before replacing the existing list.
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

  perform pg_advisory_xact_lock(
    hashtextextended(v_candidate_id::text || ':' || p_period_id::text, 0)
  );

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

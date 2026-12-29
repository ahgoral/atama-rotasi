-- Save a candidate's complete preference list atomically.
-- This avoids losing the previous list if a delete succeeds but an insert fails.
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

  if coalesce(cardinality(p_position_ids), 0) > 10 then
    raise exception 'Bir dönem için en fazla 10 tercih kaydedilebilir.'
      using errcode = 'check_violation';
  end if;

  if cardinality(p_position_ids) is distinct from (
    select count(distinct x)::integer from unnest(coalesce(p_position_ids, '{}'::uuid[])) as x
  ) then
    raise exception 'Aynı kadro birden fazla kez seçilemez.'
      using errcode = 'check_violation';
  end if;

  select branch, gender into v_branch, v_gender
    from public.candidate_profiles
   where id = v_candidate_id;

  if v_branch is null then
    raise exception 'Aday profili bulunamadı.'
      using errcode = '23503';
  end if;

  select count(*) into v_count
    from unnest(coalesce(p_position_ids, '{}'::uuid[]));

  select count(*) into v_valid_count
    from unnest(coalesce(p_position_ids, '{}'::uuid[])) as requested(position_id)
    join public.positions p on p.id = requested.position_id
   where p.period_id = p_period_id
     and p.branch = v_branch
     and (p.details->>'gender_restriction' is distinct from 'male' or v_gender = 'male');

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

-- Aggregate candidate demand without exposing individual preference lists.
create or replace function public.get_position_demand(
  p_period_id uuid,
  p_branch text
)
returns table (
  position_id uuid,
  candidate_count bigint,
  top5_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    cp.position_id,
    count(distinct cp.candidate_id) as candidate_count,
    case
      when count(distinct cp.candidate_id) filter (where cp.preference_order <= 5) >= 3
      then count(distinct cp.candidate_id) filter (where cp.preference_order <= 5)
      else null
    end as top5_count
  from public.candidate_preferences cp
  join public.positions p on p.id = cp.position_id
  where cp.period_id = p_period_id
    and p.branch = p_branch
  group by cp.position_id
  having count(distinct cp.candidate_id) >= 3;
$$;

revoke all on function public.get_position_demand(uuid, text) from public;
grant execute on function public.get_position_demand(uuid, text) to anon, authenticated;

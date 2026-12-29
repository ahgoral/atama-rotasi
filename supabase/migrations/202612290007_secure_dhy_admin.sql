-- Secure DHY administration. The first administrator must be added manually
-- by a trusted project owner in Supabase SQL Editor (see comments at the end).
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
drop policy if exists "Admins can view their own admin membership" on public.admin_users;
create policy "Admins can view their own admin membership"
  on public.admin_users for select to authenticated
  using (user_id = auth.uid());

revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users au where au.user_id = auth.uid()
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.admin_upsert_period(
  p_id uuid,
  p_institution_slug text,
  p_title text,
  p_slug text,
  p_appointment_type text,
  p_description text,
  p_status text,
  p_source_url text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_institution_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = '42501';
  end if;
  if nullif(trim(p_title), '') is null or nullif(trim(p_slug), '') is null then
    raise exception 'Dönem adı ve dönem kodu zorunludur.' using errcode = '22023';
  end if;
  select id into v_institution_id from public.institutions where slug = p_institution_slug limit 1;
  if v_institution_id is null then
    raise exception 'Kurum bulunamadı.' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.appointment_periods (
      institution_id, title, slug, appointment_type, description, status, source_url
    ) values (
      v_institution_id, trim(p_title), trim(p_slug), coalesce(nullif(trim(p_appointment_type), ''), 'dhy'),
      nullif(trim(p_description), ''), coalesce(nullif(trim(p_status), ''), 'draft'), nullif(trim(p_source_url), '')
    ) returning id into v_id;
  else
    if exists (
      select 1 from public.appointment_periods ap
       where ap.id = p_id and ap.slug is distinct from trim(p_slug)
    ) then
      raise exception 'Mevcut dönem kodu değiştirilemez; aday tercihleri ve uygulama bağlantıları bu kodu kullanır.' using errcode = '22023';
    end if;
    update public.appointment_periods set
      institution_id = v_institution_id,
      title = trim(p_title),
      slug = trim(p_slug),
      appointment_type = coalesce(nullif(trim(p_appointment_type), ''), 'dhy'),
      description = nullif(trim(p_description), ''),
      status = coalesce(nullif(trim(p_status), ''), 'draft'),
      source_url = nullif(trim(p_source_url), '')
    where id = p_id
    returning id into v_id;
    if v_id is null then raise exception 'Dönem bulunamadı.' using errcode = '22023'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.admin_upsert_period(uuid,text,text,text,text,text,text,text) from public;
grant execute on function public.admin_upsert_period(uuid,text,text,text,text,text,text,text) to authenticated;

create or replace function public.admin_upsert_position(
  p_id uuid,
  p_period_id uuid,
  p_position_title text,
  p_branch text,
  p_province text,
  p_unit_name text,
  p_quota integer,
  p_requirements text,
  p_details jsonb,
  p_source_reference text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = '42501';
  end if;
  if p_period_id is null or not exists (select 1 from public.appointment_periods where id = p_period_id) then
    raise exception 'Geçerli bir atama dönemi seçin.' using errcode = '22023';
  end if;
  if nullif(trim(p_position_title), '') is null or nullif(trim(p_branch), '') is null
     or nullif(trim(p_province), '') is null or nullif(trim(p_unit_name), '') is null
     or p_quota is null or p_quota < 0 then
    raise exception 'Unvan, branş, il, birim ve sıfır veya daha büyük münhal sayısı zorunludur.' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.positions (
      period_id, position_title, branch, province, unit_name, quota, requirements, details, source_reference
    ) values (
      p_period_id, trim(p_position_title), trim(p_branch), trim(p_province), trim(p_unit_name),
      p_quota, nullif(trim(p_requirements), ''), coalesce(p_details, '{}'::jsonb), nullif(trim(p_source_reference), '')
    ) returning id into v_id;
  else
    update public.positions set
      period_id = p_period_id, position_title = trim(p_position_title), branch = trim(p_branch),
      province = trim(p_province), unit_name = trim(p_unit_name), quota = p_quota,
      requirements = nullif(trim(p_requirements), ''), details = coalesce(p_details, '{}'::jsonb),
      source_reference = nullif(trim(p_source_reference), '')
    where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Kadro bulunamadı.' using errcode = '22023'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.admin_upsert_position(uuid,uuid,text,text,text,text,integer,text,jsonb,text) from public;
grant execute on function public.admin_upsert_position(uuid,uuid,text,text,text,text,integer,text,jsonb,text) to authenticated;

create or replace function public.admin_delete_position(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = '42501';
  end if;
  if exists (select 1 from public.candidate_preferences where position_id = p_id) then
    raise exception 'Bu kadroya kayıtlı aday tercihleri var. Tercih verisi bulunan kadro silinemez.' using errcode = '23503';
  end if;
  delete from public.positions where id = p_id;
  if not found then raise exception 'Kadro bulunamadı.' using errcode = '22023'; end if;
end;
$$;
revoke all on function public.admin_delete_position(uuid) from public;
grant execute on function public.admin_delete_position(uuid) to authenticated;

create or replace function public.admin_import_positions(
  p_period_id uuid,
  p_rows jsonb
)
returns table(inserted_count integer, skipped_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row jsonb;
  v_inserted integer := 0;
  v_skipped integer := 0;
  v_quota integer;
  v_title text;
  v_branch text;
  v_province text;
  v_unit text;
begin
  if not public.is_admin() then
    raise exception 'Bu işlem için yönetici yetkisi gerekir.' using errcode = '42501';
  end if;
  if p_period_id is null or not exists (select 1 from public.appointment_periods where id = p_period_id) then
    raise exception 'Geçerli bir atama dönemi seçin.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) = 0 or jsonb_array_length(p_rows) > 5000 then
    raise exception 'Aktarım 1–5000 satır arasında olmalıdır.' using errcode = '22023';
  end if;

  -- Validate the complete file before writing any row.
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_title := nullif(trim(v_row->>'position_title'), '');
    v_branch := nullif(trim(v_row->>'branch'), '');
    v_province := nullif(trim(v_row->>'province'), '');
    v_unit := nullif(trim(v_row->>'unit_name'), '');
    begin v_quota := (v_row->>'quota')::integer;
    exception when others then raise exception 'Münhal sayısı sayı olmalıdır.' using errcode = '22023'; end;
    if v_title is null or v_branch is null or v_province is null or v_unit is null or v_quota is null or v_quota < 0 then
      raise exception 'Dosyada zorunlu alanı eksik veya hatalı satır var. Hiçbir kayıt aktarılmadı.' using errcode = '22023';
    end if;
  end loop;

  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_title := trim(v_row->>'position_title');
    v_branch := trim(v_row->>'branch');
    v_province := trim(v_row->>'province');
    v_unit := trim(v_row->>'unit_name');
    v_quota := (v_row->>'quota')::integer;
    if exists (
      select 1 from public.positions p
       where p.period_id = p_period_id and p.position_title = v_title and p.branch = v_branch
         and p.province = v_province and p.unit_name = v_unit
    ) then
      v_skipped := v_skipped + 1;
    else
      insert into public.positions (
        period_id, position_title, branch, province, unit_name, quota, requirements, details, source_reference
      ) values (
        p_period_id, v_title, v_branch, v_province, v_unit, v_quota,
        nullif(trim(v_row->>'requirements'), ''), coalesce(v_row->'details', '{}'::jsonb),
        nullif(trim(v_row->>'source_reference'), '')
      );
      v_inserted := v_inserted + 1;
    end if;
  end loop;
  return query select v_inserted, v_skipped;
end;
$$;
revoke all on function public.admin_import_positions(uuid,jsonb) from public;
grant execute on function public.admin_import_positions(uuid,jsonb) to authenticated;

-- Bootstrap only after the intended administrator has signed in once:
-- insert into public.admin_users (user_id)
-- select id from auth.users where phone = '+90XXXXXXXXXX'
-- on conflict (user_id) do nothing;

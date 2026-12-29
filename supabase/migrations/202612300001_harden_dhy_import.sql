-- Harden DHY imports against malformed payloads and whitespace/case variants.
-- This migration is additive: it replaces only the admin import RPC.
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

  if p_period_id is null or not exists (
    select 1 from public.appointment_periods where id = p_period_id
  ) then
    raise exception 'Geçerli bir atama dönemi seçin.' using errcode = '22023';
  end if;

  if p_rows is null or jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'Aktarım verisi dizi biçiminde olmalıdır.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) not between 1 and 5000 then
    raise exception 'Aktarım 1–5000 satır arasında olmalıdır.' using errcode = '22023';
  end if;

  -- Validate the complete payload before inserting anything.
  for v_row in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(v_row) is distinct from 'object' then
      raise exception 'Aktarım satırlarının tamamı nesne biçiminde olmalıdır.' using errcode = '22023';
    end if;

    v_title := nullif(trim(v_row->>'position_title'), '');
    v_branch := nullif(trim(v_row->>'branch'), '');
    v_province := nullif(trim(v_row->>'province'), '');
    v_unit := nullif(trim(v_row->>'unit_name'), '');

    begin
      v_quota := (v_row->>'quota')::integer;
    exception when others then
      raise exception 'Münhal sayısı tam sayı olmalıdır.' using errcode = '22023';
    end;

    if v_title is null or v_branch is null or v_province is null
       or v_unit is null or v_quota is null or v_quota < 0 then
      raise exception 'Dosyada zorunlu alanı eksik veya hatalı satır var. Hiçbir kayıt aktarılmadı.' using errcode = '22023';
    end if;

    if v_row ? 'details' and jsonb_typeof(v_row->'details') not in ('object', 'null') then
      raise exception 'Kadro detayları geçersiz biçimde.' using errcode = '22023';
    end if;
  end loop;

  -- Insert new rows; normalized duplicates already in the period are skipped.
  -- Duplicates within the same payload are also skipped after the first insert.
  for v_row in select value from jsonb_array_elements(p_rows) loop
    v_title := trim(v_row->>'position_title');
    v_branch := trim(v_row->>'branch');
    v_province := trim(v_row->>'province');
    v_unit := trim(v_row->>'unit_name');
    v_quota := (v_row->>'quota')::integer;

    if exists (
      select 1
      from public.positions p
      where p.period_id = p_period_id
        and lower(regexp_replace(trim(p.position_title), '\s+', ' ', 'g')) = lower(regexp_replace(v_title, '\s+', ' ', 'g'))
        and lower(regexp_replace(trim(p.branch), '\s+', ' ', 'g')) = lower(regexp_replace(v_branch, '\s+', ' ', 'g'))
        and lower(regexp_replace(trim(p.province), '\s+', ' ', 'g')) = lower(regexp_replace(v_province, '\s+', ' ', 'g'))
        and lower(regexp_replace(trim(p.unit_name), '\s+', ' ', 'g')) = lower(regexp_replace(v_unit, '\s+', ' ', 'g'))
    ) then
      v_skipped := v_skipped + 1;
    else
      insert into public.positions (
        period_id, position_title, branch, province, unit_name,
        quota, requirements, details, source_reference
      ) values (
        p_period_id, v_title, v_branch, v_province, v_unit,
        v_quota,
        nullif(trim(v_row->>'requirements'), ''),
        coalesce(v_row->'details', '{}'::jsonb),
        nullif(trim(v_row->>'source_reference'), '')
      );
      v_inserted := v_inserted + 1;
    end if;
  end loop;

  return query select v_inserted, v_skipped;
end;
$$;

revoke all on function public.admin_import_positions(uuid, jsonb) from public;
grant execute on function public.admin_import_positions(uuid, jsonb) to authenticated;

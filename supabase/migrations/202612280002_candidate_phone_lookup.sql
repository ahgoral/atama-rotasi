-- TEST-ONLY: kayıtlı telefon numarasını giriş ekranında kontrol etmek için.
-- Gerçek SMS OTP öncesinde bu fonksiyon kaldırılmalı; anonim telefon sorgusu üretimde açık bırakılmamalı.
create or replace function public.candidate_phone_exists(p_phone text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.candidate_profiles
    where phone = p_phone
  );
$$;

revoke all on function public.candidate_phone_exists(text) from public;
grant execute on function public.candidate_phone_exists(text) to anon, authenticated;

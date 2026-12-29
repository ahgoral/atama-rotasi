-- Remove the anonymous phone-existence lookup.
-- The login UI now lets the candidate choose sign-in or registration without
-- revealing whether a phone number has an account.
drop function if exists public.candidate_phone_exists(text);

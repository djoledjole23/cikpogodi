-- Da li je nalog potvrdio mejl. Igra ovo pita pre upisa na rang listu.
-- Funkcija radi sa pravima vlasnika, pa nalog aplikacije (npr. cloudflare_app) ne mora
-- da ima nikakav pristup šemi auth: dobija samo da/ne za jedan nalog.
create or replace function public.nalog_potvrdjen(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from auth.users u where u.id = p_user and u.email_confirmed_at is not null);
$$;

revoke all on function public.nalog_potvrdjen(uuid) from public, anon, authenticated;

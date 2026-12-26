-- 1. Dates d'arrivée fixées par le serveur
create or replace function private.pin_created_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    new.created_at := now();
  end if;
  return new;
end $$;

create or replace function private.pin_subscribed_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user not in ('service_role', 'postgres', 'supabase_admin') then
    new.subscribed_at := now();
  end if;
  return new;
end $$;

create trigger pin_created_at before insert on public.appointments
  for each row execute function private.pin_created_at();
create trigger pin_created_at before insert on public.contact_requests
  for each row execute function private.pin_created_at();
create trigger pin_created_at before insert on public.pre_registrations
  for each row execute function private.pin_created_at();
create trigger pin_created_at before insert on public.simulations
  for each row execute function private.pin_created_at();
create trigger pin_subscribed_at before insert on public.newsletter_subscribers
  for each row execute function private.pin_subscribed_at();

-- 2. Redirections : seules les colonnes utiles au site sont lisibles sans connexion
drop policy "Anyone can read active redirects" on public.seo_redirects;
create policy "Visitors can read active redirects" on public.seo_redirects
  for select to anon using (is_active = true);
revoke select on public.seo_redirects from anon;
grant select (id, from_path, to_path, redirect_type, is_active) on public.seo_redirects to anon;

-- 3. Sessions : horaires publics recopiés depuis les notes des sessions manuelles
create or replace function private.session_hours_from_notes() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.source_id is null and new.web_schedule is null and new.notes is not null
     and length(new.notes) <= 100
     and btrim(new.notes) ~* '^([01]?\d|2[0-3])\s*[h:]\s*[0-5]\d\s*(-|–|—|à)\s*([01]?\d|2[0-3])\s*[h:]\s*[0-5]\d(\s*(/|·|,|;|et|\+)\s*([01]?\d|2[0-3])\s*[h:]\s*[0-5]\d\s*(-|–|—|à)\s*([01]?\d|2[0-3])\s*[h:]\s*[0-5]\d)?$'
     and exists (select 1 from public.formations f
                 where f.id = new.formation_id and f.category like 'continue-%') then
    new.web_schedule := btrim(new.notes);
  end if;
  return new;
end $$;

create trigger session_hours_from_notes before insert or update on public.formation_sessions
  for each row execute function private.session_hours_from_notes();

-- Recopie pour les sessions existantes (le déclencheur fait le travail)
update public.formation_sessions s set notes = s.notes
  where s.source_id is null and s.web_schedule is null and s.notes is not null;

drop policy "Anyone can view active sessions" on public.formation_sessions;
create policy "Visitors can view open sessions of active formations" on public.formation_sessions
  for select to anon using (
    status = any (array['upcoming'::text, 'ongoing'::text])
    and formation_id in (select f.id from public.formations f where f.is_active)
  );
revoke select on public.formation_sessions from anon;
grant select (id, formation_id, start_date, end_date, start_time, end_time, location,
  max_participants, current_participants, price_override, status, created_at, updated_at,
  source_id, web_schedule, web_mode, web_title) on public.formation_sessions to anon;
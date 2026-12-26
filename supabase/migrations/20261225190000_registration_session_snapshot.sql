-- Le planning peut évoluer entre la saisie et le traitement de la file CRM.
-- Appliquer avant la nouvelle version de push-crm-leads. Pas de reprise historique.
alter table public.pre_registrations add column crm_session_snapshot jsonb;

create function ecole_sync.capture_registration_session() returns trigger
language plpgsql security definer set search_path = pg_catalog
as $$
begin
  if tg_op = 'UPDATE' then
    -- Conserver le choix initial. Un changement de session exige une vérification.
    new.crm_session_snapshot := old.crm_session_snapshot;
    return new;
  end if;

  -- Ignorer toute suggestion du navigateur. Les dates et horaires proviennent
  -- du planning verrouillé dans cette transaction, sans les notes internes.
  new.crm_session_snapshot := null;
  if new.session_id is not null then
    select jsonb_build_object(
      'id', s.id, 'start_date', s.start_date, 'end_date', s.end_date,
      'start_time', s.start_time, 'end_time', s.end_time, 'web_schedule', s.web_schedule
    ) into new.crm_session_snapshot
    from public.formation_sessions s where s.id = new.session_id for share;
  end if;
  return new;
end;
$$;
revoke all on function ecole_sync.capture_registration_session() from public, anon, authenticated, service_role;
create trigger capture_registration_session
  before insert or update of crm_session_snapshot on public.pre_registrations
  for each row execute function ecole_sync.capture_registration_session();

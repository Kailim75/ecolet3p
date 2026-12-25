-- Contrôle au dernier instant des demandes du site. Le contrôle CRM existant
-- reste en place, y compris pour les mises à jour de dossiers par le centre.
-- Aucun décompte de place ici : la demande reste à confirmer par l'école.
create function ecole_sync.guard_public_registration() returns trigger
language plpgsql security definer set search_path = pg_catalog
as $$
declare
  course record;
  local_now timestamp;
  expected_price numeric;
  valid boolean;
begin
  if exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    return new;
  end if;

  -- Les droits de modification du planning ne sont jamais accordés au visiteur.
  -- Attendre les éventuelles modifications en cours avant de relire l'heure.
  select s.status, s.start_date, s.start_time, s.max_participants, s.current_participants,
         s.web_mode, coalesce(nullif(btrim(s.web_title), ''), f.title) as title,
         f.is_active, f.category, coalesce(s.price_override, f.price) as price
    into course
    from public.formation_sessions s join public.formations f on f.id = s.formation_id
    where s.id = new.session_id for share of s, f;

  local_now := clock_timestamp() at time zone 'Europe/Paris';
  valid := found and course.status = 'upcoming' and course.is_active
    and course.current_participants >= 0 and course.current_participants < course.max_participants
    and course.category not in ('continue', 'mobilite')
    and case when course.category ~ '^((continue|passerelle)-)?(taxi|vtc|vmdtr)$' or course.category = 'mobilite-taxi'
      then course.start_date > local_now::date
      else course.start_date + course.start_time > local_now end;

  -- Barème public src/data/tarifs.json. À synchroniser par migration si le
  -- catalogue FC ou mobilité évolue. Un tarif spécial nécessite le centre.
  expected_price := case course.category
    when 'continue-taxi' then 250 when 'continue-vtc' then 170
    when 'continue-vmdtr' then 250 when 'mobilite-taxi' then 440 end;
  if expected_price is not null then
    valid := valid and course.price = expected_price and coalesce(course.web_mode, 'sur_place') = 'sur_place';
  end if;
  if course.category = 'mobilite-taxi' then
    -- Une seule zone reconnue dans le titre. L'adresse du centre ne suffit pas.
    valid := valid and ((course.title ~* '\m(75|paris)\M') <> (course.title ~* '\m(92|hauts[- ]de[- ]seine)\M'));
  end if;

  if valid is not true then
    raise exception 'Cette session n’est plus disponible aux conditions du site. Contactez l’école.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function ecole_sync.guard_public_registration() from public, anon, authenticated, service_role;

-- Le rôle est celui de l'appelant, avant l'entrée dans la fonction. Ni les
-- imports du service ni les demandes de renseignement sans date ne passent ici.
create trigger check_public_registration_session
  before insert on public.pre_registrations for each row
  when (new.session_id is not null and current_user in ('anon', 'authenticated'))
  execute function ecole_sync.guard_public_registration();

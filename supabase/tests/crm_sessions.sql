-- Base de test du site après la migration. Ce test n'appelle aucun service,
-- n'insère aucun prospect et ne requiert pas le lancement de pg_cron.
begin;

-- Tester le déclencheur avec une table locale, sans déclencher les notifications.
create temporary table probe_registration(session_id uuid) on commit drop;
create trigger probe_crm_session before insert on probe_registration
  for each row execute function ecole_sync.guard_registration();

do $test$
declare
  ts timestamptz := clock_timestamp();
  day1 date := (ts at time zone 'Europe/Paris')::date + 1000;
  source uuid := gen_random_uuid();
  course uuid;
  manual uuid;
  linked uuid;
  msg jsonb;
  entry jsonb;
  failed boolean;
begin
  if (select enabled from ecole_sync.state)
     or exists (select 1 from public.formation_sessions where source_id is not null) then
    raise exception 'Exécuter ce test avant activation sur une base de test isolée';
  end if;
  if has_schema_privilege('anon','ecole_sync','usage')
     or has_schema_privilege('authenticated','ecole_sync','usage')
     or has_function_privilege('anon','ecole_sync.apply_snapshot(jsonb)','execute')
     or has_function_privilege('anon','public.ecole_claim_sync(uuid)','execute')
     or has_function_privilege('authenticated','public.ecole_claim_sync(uuid)','execute')
     or has_function_privilege('anon','public.ecole_finish_sync(uuid,jsonb)','execute')
     or has_function_privilege('authenticated','public.ecole_finish_sync(uuid,jsonb)','execute') then
    raise exception 'Droits excessifs';
  end if;

  select id into course from public.formations where category='continue-vtc' and is_active;
  if course is null then
    insert into public.formations(title,duration,category,is_active,price)
      values ('VTC test','14 h','continue-vtc',true,170) returning id into course;
  end if;
  insert into public.formation_sessions(
    formation_id,start_date,end_date,start_time,end_time,location,max_participants,
    current_participants,status,price_override,notes)
  values (course,day1,day1+1,'09:30','17:30','3 rue Corneille, 92120 Montrouge',
          10,2,'upcoming',170,'Note du gestionnaire')
  returning id into manual;
  entry := jsonb_build_object(
    'source_id',source, 'category','continue-vtc', 'title','Formation continue VTC',
    'start_date',day1, 'end_date',day1+1, 'start_time','09:30', 'end_time','17:30',
    'schedule','9h30 – 12h30 et 13h30 – 17h30', 'mode','sur_place', 'price',170,
    'max_participants',10, 'current_participants',2, 'duration_hours',14,
    'location','3 rue Corneille, 92120 Montrouge');
  msg := jsonb_build_object('version',1,'complete',true,'count',1,'generated_at',ts,
                            'sessions',jsonb_build_array(entry));

  -- Même profil qu'une FCO publiée, mais hors des dates autorisées : le conflit
  -- est consigné, la ligne manuelle reste intacte et rien n'est créé en double.
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts-interval '1 second'));
  if (select source_id is not null or notes is distinct from 'Note du gestionnaire'
        or status <> 'upcoming' or current_participants <> 2
      from public.formation_sessions where id=manual)
     or exists (select 1 from public.formation_sessions where source_id=source)
     or (select count(*) from public.formation_sessions where formation_id=course and start_date=day1) <> 1
     or not exists (select 1 from ecole_sync.conflicts c where c.source_id=source
                    and c.site_ids=array[manual] and c.reason like 'Rapprochement manuel%') then
    raise exception 'Collision manuelle non isolée';
  end if;

  -- Création sans collision, suivi d'une nouvelle publication sans changement.
  entry := entry || jsonb_build_object('start_date',day1+4,'end_date',day1+5);
  msg := msg || jsonb_build_object('sessions',jsonb_build_array(entry));
  perform ecole_sync.apply_snapshot(msg);
  select id into strict linked from public.formation_sessions
    where source_id=source and current_participants=2 and status='upcoming' and notes is null
      and web_duration_hours=14;
  if linked=manual then raise exception 'Session manuelle remplacée'; end if;
  insert into probe_registration values (linked);
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '1 second'));
  if (select count(*) from public.formation_sessions where id=linked and source_id=source) <> 1 then
    raise exception 'Identifiant instable';
  end if;

  -- Un changement de durée seul doit être pris en compte, même pour une fraction d’heure.
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '1250 milliseconds',
    'sessions',jsonb_build_array(entry || '{"duration_hours":13.5}'::jsonb)));
  if not exists (select 1 from public.formation_sessions where id=linked and web_duration_hours=13.5) then
    raise exception 'Durée isolée ignorée';
  end if;
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '1500 milliseconds',
    'sessions',jsonb_build_array(entry || '{"duration_hours":null}'::jsonb)));
  if not exists (select 1 from public.formation_sessions where id=linked and web_duration_hours is null) then
    raise exception 'Durée retirée encore affichée';
  end if;

  -- Aucune mise à jour partielle, même si le premier élément est valide.
  entry := entry || '{"price":199,"current_participants":12}'::jsonb;
  foreach msg in array array[
    msg || jsonb_build_object('generated_at',ts+interval '2 seconds','complete',false),
    msg || jsonb_build_object('generated_at',ts+interval '2 seconds','count',0),
    msg || jsonb_build_object('generated_at',ts+interval '2 seconds','count',2,
                              'sessions',jsonb_build_array(entry,entry)),
    msg || jsonb_build_object('generated_at',ts+interval '2 seconds','count',2,
                              'sessions',jsonb_build_array(entry,entry-'title')),
    msg || jsonb_build_object('generated_at',ts+interval '2 seconds',
                              'sessions',jsonb_build_array(entry || '{"duration_hours":-1}'::jsonb)),
    msg || jsonb_build_object('generated_at',ts-interval '10 minutes'),
    msg
  ] loop
    failed := false;
    begin
      perform ecole_sync.apply_snapshot(msg);
    exception when raise_exception then failed := true;
    end;
    if not failed or not exists (select 1 from public.formation_sessions where id=linked
                                 and price_override=170 and current_participants=2 and status='upcoming') then
      raise exception 'Instantané défectueux accepté';
    end if;
  end loop;

  msg := jsonb_build_object('version',1,'complete',true,'count',1,
         'generated_at',ts+interval '3 seconds','sessions',jsonb_build_array(entry));
  perform ecole_sync.apply_snapshot(msg);
  if not exists (select 1 from public.formation_sessions where id=linked and price_override=199
        and current_participants=10 and max_participants=10 and status='upcoming') then
    raise exception 'Mise à jour des prix ou plafonnement des places incorrect';
  end if;
  begin
    insert into probe_registration values (linked);
    raise exception 'Session complète encore réservable';
  exception when check_violation then null;
  end;

  -- Retrait et réapparition : même ligne, même lien, aucune note manuelle modifiée.
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '4 seconds',
                                                              'count',0,'sessions','[]'::jsonb));
  if not exists (select 1 from public.formation_sessions where id=linked and status='cancelled')
     or not exists (select 1 from public.formation_sessions where id=manual and status='upcoming'
                    and source_id is null and notes='Note du gestionnaire') then
    raise exception 'Retrait incorrect';
  end if;
  begin
    insert into probe_registration values (linked);
    raise exception 'Session retirée encore réservable';
  exception when check_violation then null;
  end;
  insert into probe_registration values (null),(manual);
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '5 seconds',
      'sessions',jsonb_build_array(entry || '{"current_participants":1}'::jsonb)));
  insert into probe_registration values (linked);
  if not exists (select 1 from public.formation_sessions where id=linked and status='upcoming'
                 and current_participants=1) then raise exception 'Réapparition incorrecte'; end if;

  if exists (select 1 from ecole_sync.conflicts) then raise exception 'Journal des conflits non purgé'; end if;

  -- Un conflit sur une session ne bloque pas le retrait confirmé d'une autre.
  source := gen_random_uuid();
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '5500 milliseconds',
      'sessions',jsonb_build_array(entry || jsonb_build_object('source_id',source,'start_date',day1,'end_date',day1+1))));
  if not exists (select 1 from public.formation_sessions where id=linked and status='cancelled')
     or exists (select 1 from public.formation_sessions where source_id=source)
     or not exists (select 1 from public.formation_sessions where id=manual and status='upcoming'
                    and source_id is null and notes='Note du gestionnaire')
     or not exists (select 1 from ecole_sync.conflicts c where c.source_id=source and c.site_ids=array[manual]) then
    raise exception 'Retrait bloqué par un conflit ou conflit non consigné';
  end if;

  -- Rattachement validé par le gestionnaire, sans changement de la clé historique.
  source := gen_random_uuid();
  insert into ecole_sync.manual_matches(source_id,site_id) values (source,manual);
  entry := entry || jsonb_build_object('source_id',source,'start_date',day1,'end_date',day1+1);
  perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '6 seconds',
                                                              'sessions',jsonb_build_array(entry)));
  if not exists (select 1 from public.formation_sessions s where s.id=manual and s.source_id=source
                 and s.notes='Note du gestionnaire' and s.price_override=199 and s.web_duration_hours=14) then
    raise exception 'Rattachement manuel incorrect';
  end if;
  if exists (select 1 from ecole_sync.conflicts) then raise exception 'Conflit résolu non purgé'; end if;

  -- Cas de reprise historique, uniquement tant que ces dates sont à venir
  -- et si la base de test ne possède pas déjà la session concernée.
  if (ts at time zone 'Europe/Paris')::date <= date '2026-12-21'
     and not exists (select 1 from public.formation_sessions
                     where formation_id=course and start_date=date '2026-12-21') then
    insert into public.formation_sessions(formation_id,start_date,end_date,start_time,end_time,
      location,max_participants,current_participants,status,price_override,notes)
    values (course,'2026-12-21','2026-12-22','09:30','17:30','3 rue Corneille, 92120 Montrouge',
      10,0,'upcoming',170,'Horaires existants') returning id into manual;
    source := gen_random_uuid();
    entry := entry || jsonb_build_object('source_id',source,'start_date','2026-12-21',
        'end_date','2026-12-22','current_participants',1,'price',170);
    perform ecole_sync.apply_snapshot(msg || jsonb_build_object('generated_at',ts+interval '7 seconds',
                                                                'sessions',jsonb_build_array(entry)));
    if not exists (select 1 from public.formation_sessions s where s.id=manual and s.source_id=source
          and s.current_participants=1 and s.notes='Horaires existants') then
      raise exception 'Reprise de la session FCO incorrecte';
    end if;
  end if;
  raise notice 'Vérifications de synchronisation réussies';
end;
$test$;

rollback;

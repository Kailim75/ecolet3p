-- Sur une base de test isolée après migration. Aucun prospect ni envoi.
begin;
create temporary table probe_registration(session_id uuid, message text) on commit drop;
create trigger check_public_registration_session
  before insert on probe_registration for each row
  when (new.session_id is not null and current_user in ('anon', 'authenticated'))
  execute function ecole_sync.guard_public_registration();
grant insert on probe_registration to anon, authenticated, service_role;

do $test$
declare
  today date := (clock_timestamp() at time zone 'Europe/Paris')::date;
  f uuid;
  s uuid;
  bad text;
  db_role text;
  job text;
  other uuid;
  cma constant text := 'Dossier CMA déclaré validé par le candidat';
begin
  if not exists (
    select from pg_trigger where tgrelid = 'public.pre_registrations'::regclass
      and tgname = 'check_public_registration_session' and tgenabled = 'O'
  ) then raise exception 'Contrôle absent'; end if;
  insert into public.formations(title,duration,category,is_active,price)
    values ('FC Taxi essai','14 h','continue-taxi',true,250) returning id into f;
  insert into public.formation_sessions(formation_id,start_date,start_time,end_time,max_participants,current_participants,status)
    values (f,today + 1,'09:30','17:30',10,1,'upcoming') returning id into s;
  foreach db_role in array array['anon','authenticated'] loop
    execute format('set local role %I',db_role);
    insert into probe_registration values (null),(s);
    reset role;
  end loop;
  foreach bad in array array[
    'start_date = (clock_timestamp() at time zone ''Europe/Paris'')::date',
    'price_override = 215', 'web_duration_hours = 7', 'web_mode = ''distance''', 'status = ''cancelled''', 'current_participants = 10'
  ] loop
    begin
      execute 'update public.formation_sessions set ' || bad || ' where id = $1' using s;
      set local role anon;
      insert into probe_registration values (s);
      raise exception 'Demande acceptée malgré %', bad;
    exception when check_violation then null;
    end;
  end loop;
  update public.formations set category = 'mobilite-taxi', price = 440 where id = f;
  update public.formation_sessions set source_id = gen_random_uuid(), web_title = 'Mobilité 92' where id = s;
  set local role anon;
  insert into probe_registration values (s);
  reset role;
  update public.formation_sessions set web_title = 'Mobilité 75 et 92' where id = s;
  set local role authenticated;
  begin
    insert into probe_registration values (s);
    raise exception 'Département ambigu admis';
  exception when check_violation then null;
  end;
  reset role;
  set local role service_role;
  insert into probe_registration values (s);
  reset role;
  if (select count(*) from probe_registration) <> 6 then raise exception 'Résultat inattendu'; end if;

  -- Les anciennes dates de journée ne sont pas réservables par identifiant.
  foreach job in array array['vtc','taxi','vmdtr'] loop
    update public.formations set category=job, price=990 where id=f;
    update public.formation_sessions set source_id=null, web_title=null where id=s;
    foreach db_role in array array['anon','authenticated'] loop
      if not has_column_privilege(db_role,'public.formation_sessions','web_duration_hours','SELECT') then
        raise exception 'Durée inaccessible à %', db_role;
      end if;
      execute format('set local role %I',db_role);
      begin
        insert into probe_registration values (s);
        raise exception 'Initiale % sans lien CRM acceptée pour %', job, db_role;
      exception when check_violation then null;
      end;
      reset role;
    end loop;
    update public.formation_sessions set source_id=gen_random_uuid() where id=s;
    set local role anon;
    insert into probe_registration values (s);
    reset role;

    update public.formations set category='passerelle-'||job, price=665 where id=f;
    update public.formation_sessions set web_duration_hours=case when job='taxi' then 14 else 7 end,
      price_override=null, web_mode='sur_place' where id=s;
    set local role anon;
    insert into probe_registration values (s);
    reset role;
    foreach bad in array array['price_override=668','price_override=750',
        case when job='taxi' then 'web_duration_hours=7' else 'web_duration_hours=14' end] loop
      begin
        execute 'update public.formation_sessions set ' || bad || ' where id = $1' using s;
        set local role anon;
        insert into probe_registration values (s);
        raise exception 'Passerelle % acceptée malgré %', job, bad;
      exception when check_violation then null;
      end;
    end loop;
  end loop;

  update public.formations set category='tpmr', price=290 where id=f;
  update public.formation_sessions set web_duration_hours=14, source_id=null where id=s;
  set local role anon;
  insert into probe_registration values (s);
  reset role;
  foreach bad in array array['price_override=250','web_duration_hours=7','web_mode=''distance'''] loop
    begin
      execute 'update public.formation_sessions set ' || bad || ' where id = $1' using s;
      set local role anon;
      insert into probe_registration values (s);
      raise exception 'PMR acceptée malgré %', bad;
    exception when check_violation then null;
    end;
  end loop;

  -- Exception des trois soirées. Elle expire le 11 janvier à minuit à Paris.
  update public.formation_sessions set start_date='2027-01-11',end_date='2027-01-22',
    start_time='18:00',end_time='21:30',location='3 rue Corneille, 92120 Montrouge',
    web_title=null,web_schedule=null,web_duration_hours=null,web_mode=null where id=s;
  foreach job in array array['vtc','taxi','vmdtr'] loop
    update public.formations set category=job, price=990 where id=f;
    set local role anon;
    if today >= date '2027-01-11' then
      begin
        insert into probe_registration values (s,cma);
        raise exception 'Soirée % encore ouverte le jour du début ou après', job;
      exception when check_violation then null;
      end;
      reset role;
      continue;
    end if;
    insert into probe_registration values (s,'Demande' || E'\n' || cma || E'\n' || 'Coordonnées');
    foreach bad in array array[null,'',cma||' à vérifier','Non : '||cma] loop
      begin
        insert into probe_registration values (s,bad);
        raise exception 'Soirée % acceptée sans déclaration CMA exacte', job;
      exception when check_violation then null;
      end;
    end loop;
    reset role;
    foreach bad in array array[
      'end_date=''2027-01-23''','start_time=''18:30''','end_time=''21:00''',
      'price_override=980','web_mode=''distance''','location=''Autre lieu''',
      'web_title=''Autre offre''','web_schedule=''18h00 à 20h00'''
    ] loop
      begin
        execute 'update public.formation_sessions set ' || bad || ' where id = $1' using s;
        set local role anon;
        insert into probe_registration values (s,cma);
        raise exception 'Soirée % acceptée malgré %', job, bad;
      exception when check_violation then null;
      end;
    end loop;
    update public.formation_sessions set web_mode='sur_place' where id=s;
    insert into public.formation_sessions(formation_id,start_date,end_date,start_time,end_time,web_mode,source_id)
      values(f,'2027-01-11','2027-01-22','18:00','21:30','distance',gen_random_uuid()) returning id into other;
    set local role authenticated;
    insert into probe_registration values (s,cma);
    reset role;
    update public.formation_sessions set web_mode='sur_place',web_duration_hours=40 where id=other;
    set local role anon;
    insert into probe_registration values (other,cma);
    begin
      insert into probe_registration values (other,null);
      raise exception 'Soirée % du CRM acceptée sans déclaration CMA', job;
    exception when check_violation then null;
    end;
    begin
      insert into probe_registration values (s,cma);
      raise exception 'Doublon manuel % encore réservable', job;
    exception when check_violation then null;
    end;
    reset role;
    update public.formation_sessions set source_id=null,web_mode=null where id=other;
    set local role anon;
    begin
      insert into probe_registration values (s,cma);
      raise exception 'Soirée % avec deux lignes manuelles acceptée', job;
    exception when check_violation then null;
    end;
    reset role;
    update public.formation_sessions set status='cancelled' where id=other;
    update public.formation_sessions set web_mode=null where id=s;
  end loop;
end;
$test$;
rollback;

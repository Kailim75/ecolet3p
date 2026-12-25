-- Sur une base de test isolée après migration. Aucun prospect ni envoi.
begin;
create temporary table probe_registration(session_id uuid) on commit drop;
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
    'price_override = 215', 'web_mode = ''distance''', 'status = ''cancelled''', 'current_participants = 10'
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
end;
$test$;
rollback;

-- Base de recette locale uniquement. Les insertions du formulaire sont
-- reproduites sur une table temporaire, sans créer de prospect ni de tâche.
begin;
create temporary table probe_crm_time (
  id integer primary key, session_id uuid, crm_session_snapshot jsonb
) on commit drop;
create trigger capture_registration_session
  before insert or update of crm_session_snapshot on probe_crm_time
  for each row execute function ecole_sync.capture_registration_session();
grant insert on probe_crm_time to anon;

do $test$
declare
  f uuid;
  s uuid;
  jour date := current_date + 7;
  horaires text := '09:30 – 12:30 et 13:30 – 17:30';
  attendu jsonb;
begin
  if not exists (
    select from pg_trigger where tgrelid = 'public.pre_registrations'::regclass
      and tgname = 'capture_registration_session' and tgenabled = 'O'
  ) then raise exception 'Capture des horaires absente'; end if;

  insert into public.formations(title,duration,category,is_active,price)
    values ('FC Taxi recette','14 h','continue-taxi',true,250) returning id into f;
  insert into public.formation_sessions(formation_id,start_date,end_date,start_time,end_time,web_schedule,
      max_participants,current_participants,status,notes)
    values (f,jour,jour+1,'09:30','17:30',horaires,10,1,'upcoming','Ne pas transmettre') returning id into s;
  attendu := jsonb_build_object('id',s,'start_date',jour,'end_date',jour+1,
    'start_time','09:30:00','end_time','17:30:00','web_schedule',horaires);
  set local role anon;
  insert into probe_crm_time values (1,s,'{"start_date":"1900-01-01"}'),(2,null,'{"id":"faux"}');
  reset role;
  if (select crm_session_snapshot from probe_crm_time where id = 2) is not null then
    raise exception 'Une demande sans session a conservé de faux horaires';
  end if;
  update public.formation_sessions set start_date=jour+7,end_date=jour+8,web_schedule='10:00 – 18:00' where id=s;
  update probe_crm_time set crm_session_snapshot=null where id=1;
  if (select crm_session_snapshot from probe_crm_time where id = 1) is distinct from attendu then
    raise exception 'Les dates ou les horaires initiaux ont été perdus';
  end if;
end;
$test$;
rollback;

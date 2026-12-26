-- À exécuter sur une copie de test jetable sans webhooks, après la migration
-- 20261226140000. Ces vérifications n'appellent ni Campus ni Alma.
begin;
do $test$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
  f uuid;
  s uuid;
  r1 uuid;
  r2 uuid;
  invoice uuid := gen_random_uuid();
  code text;
  h text;
  plan jsonb;
  approval jsonb;
  actor text;
begin
  foreach actor in array array['anon','authenticated'] loop
    if has_table_privilege(actor, 'public.alma_authorizations', 'SELECT,INSERT,UPDATE')
       or has_function_privilege(actor, 'public.issue_alma_authorization_for_invoice(uuid,uuid,text,integer,text,date,text,timestamptz,timestamptz,jsonb,uuid)', 'EXECUTE')
       or has_function_privilege(actor, 'public.record_alma_pending_payment(text,text,uuid)', 'EXECUTE')
       or has_function_privilege(actor, 'public.claim_alma_authorization(text)', 'EXECUTE')
       then raise exception 'Accès public inattendu'; end if;
  end loop;
  select jsonb_agg(jsonb_build_object('due_date', to_char(today + i * 30, 'YYYY-MM-DD'),
    'purchase_amount', 24750) order by i) into plan from generate_series(0,3) i;
  insert into public.formations(title,duration,category,is_active,price)
    values ('VTC essai','41 h','vtc',true,990) returning id into f;
  insert into public.formation_sessions(formation_id,start_date,end_date,start_time,end_time,max_participants,current_participants,status)
    values (f,today+1,today+12,'18:00','21:30',10,1,'upcoming') returning id into s;
  insert into public.pre_registrations(first_name,last_name,email,phone,formation_title,formation_duration,session_id,status)
    values ('ESSAI','FACTURE','facture@example.invalid','0639980001','VTC essai','41 h',s,'confirmed') returning id into r1;
  insert into public.pre_registrations(first_name,last_name,email,phone,formation_title,formation_duration,session_id,status)
    values ('ESSAI','MANUEL','manuel@example.invalid','0639980002','VTC essai','41 h',s,'confirmed') returning id into r2;
  set local role service_role;
  begin
    perform public.issue_alma_authorization_for_invoice(r1,s,'initiale-vtc-soiree',99000,'TEST-1',
      today-15,'TEST',now(),now()+interval '1 h',plan,null);
    raise exception 'Facture manquante acceptée';
  exception when check_violation then null;
  end;
  code := public.issue_alma_authorization_for_invoice(r1,s,'initiale-vtc-soiree',99000,'TEST-1',
    today-15,'TEST',now(),now()+interval '1 h',plan,invoice);
  h := encode(sha256(convert_to(code, 'UTF8')), 'hex');
  if public.record_alma_pending_payment(h,'test_1',invoice) then
    raise exception 'Code non consommé accepté';
  end if;
  begin
    perform public.issue_alma_authorization_for_invoice(r2,s,'initiale-vtc-soiree',99000,'TEST-2',
      today-15,'TEST',now(),now()+interval '1 h',plan,invoice);
    raise exception 'Facture associée deux fois';
  exception when unique_violation then null;
  end;
  if exists (select 1 from public.alma_authorizations where registration_id = r2) then
    raise exception 'Autorisation orpheline';
  end if;
  approval := public.claim_alma_authorization(h);
  if (approval->>'facture_id')::uuid is distinct from invoice or (approval->'order') ? 'facture_id'
    then raise exception 'Rattachement incorrect'; end if;
  if public.claim_alma_authorization(h) is not null then raise exception 'Code réutilisé'; end if;
  if public.record_alma_pending_payment(h,'test_1',null)
     or public.record_alma_pending_payment(h,'test_1',gen_random_uuid())
     then raise exception 'Facture non vérifiée acceptée'; end if;
  if not public.record_alma_pending_payment(h,'test_1',invoice)
    then raise exception 'Échec de la trace'; end if;
  if public.record_alma_pending_payment(h,'autre',invoice)
    then raise exception 'Réécriture de la trace'; end if;
  if not exists (select 1 from public.alma_authorizations where registration_id = r1
     and facture_id = invoice and alma_payment_id = 'test_1' and payment_recorded_at >= used_at)
     then raise exception 'Trace incorrecte'; end if;

  -- Les anciennes signatures restent utilisables pour le suivi manuel.
  code := public.issue_alma_authorization(r2,s,'initiale-vtc-soiree',99000,'TEST-2',
    today-15,'TEST',now(),now()+interval '1 h',plan);
  h := encode(sha256(convert_to(code, 'UTF8')), 'hex');
  approval := public.claim_alma_authorization(h);
  if approval is null or approval->>'facture_id' is not null then
    raise exception 'Rattachement indu';
  end if;
  begin
    perform public.record_alma_pending_payment(h,'test_1',null);
    raise exception 'Identifiant Alma réutilisé';
  exception when unique_violation then null;
  end;
  begin
    perform public.record_alma_pending_payment(h,' ',null);
    raise exception 'Identifiant vide accepté';
  exception when check_violation then null;
  end;
  if not public.record_alma_pending_payment(h,'test_2',null)
     then raise exception 'Échec de la trace manuelle'; end if;
  if (select count(*) from public.pre_registrations where id in (r1,r2) and status = 'confirmed') <> 2
     then raise exception 'Statut de dossier modifié'; end if;
  reset role;
end;
$test$;
rollback;

-- Base de test jetable uniquement, sans webhooks ni service d'envoi.
-- Utilise les tables du site après la migration des autorisations Alma.
begin;
do $test$
declare
  today date := (now() at time zone 'Europe/Paris')::date;
  f uuid;
  s uuid;
  r uuid;
  token text;
  h text;
  payment jsonb;
  actor text;
  plan jsonb;
  invalid jsonb;
begin
  select jsonb_agg(jsonb_build_object('due_date', to_char(today + i * 5, 'YYYY-MM-DD'),
    'purchase_amount', 24750) order by i) into plan from generate_series(0,3) i;
  foreach actor in array array['anon','authenticated'] loop
    if has_table_privilege(actor, 'public.alma_authorizations', 'SELECT')
       or has_function_privilege(actor, 'public.claim_alma_authorization(text)', 'EXECUTE')
       or has_function_privilege(actor, 'public.issue_alma_authorization(uuid,uuid,text,integer,text,date,text,timestamptz,timestamptz,jsonb)', 'EXECUTE')
       then raise exception 'Accès public inattendu'; end if;
  end loop;
  if public.alma_session_offer('mobilite-taxi','09:00','sur_place','Mobilité 75 et 92') is not null
     or public.alma_session_offer('mobilite-taxi','09:00','sur_place','Hauts-de-Seine') is distinct from 'mobilite-92'
     or public.alma_session_offer('vtc','09:30','distance','VTC') is not null
     then raise exception 'Offre ambiguë'; end if;
  insert into public.formations(title,duration,category,is_active,price)
    values ('VTC essai','35 h','vtc',true,990) returning id into f;
  insert into public.formation_sessions(formation_id,start_date,end_date,start_time,end_time,max_participants,current_participants,status)
    values (f,today+1,today+12,'18:00','21:30',10,1,'upcoming') returning id into s;
  insert into public.pre_registrations(first_name,last_name,email,phone,formation_title,formation_duration,session_id,status)
    values ('ESSAI','NE PAS TRAITER','test@example.invalid','0600000000','VTC essai','35 h',s,'pending') returning id into r;
  begin
    perform public.issue_alma_authorization(r,s,'initiale-vtc-soiree',99000,'TEST',today-15,'TEST',now(),now()+interval '1 h',plan);
    raise exception 'Dossier en attente accepté';
  exception when raise_exception then
    if sqlerrm <> 'Dossier à vérifier' then raise; end if;
  end;
  update public.pre_registrations set status='confirmed' where id=r;
  set local role service_role;
  begin
    perform public.issue_alma_authorization(r,s,'initiale-vtc-soiree',99000,'TEST',today-2,'TEST',now(),now()+interval '1 h',plan);
    raise exception 'Date prématurée acceptée';
  exception when check_violation then null;
  end;
  foreach invalid in array array[
    'null'::jsonb, '[]'::jsonb, plan - 3,
    jsonb_set(plan,'{1,due_date}',plan#>'{0,due_date}'),
    jsonb_set(plan,'{3,purchase_amount}','24749'),
    jsonb_set(plan,'{3,purchase_amount}','"24750"'),
    jsonb_set(jsonb_set(plan,'{0,purchase_amount}','39900'),'{1,purchase_amount}','9600'),
    jsonb_set(plan,'{0,customer_fee}','200'),
    jsonb_set(plan,'{0,due_date}',to_jsonb(to_char(today - 1,'YYYY-MM-DD')))
  ] loop
    begin
      perform public.issue_alma_authorization(r,s,'initiale-vtc-soiree',99000,'TEST',today-15,'TEST',now(),now()+interval '1 h',invalid);
      raise exception 'Échéancier non conforme accepté';
    exception when check_violation then null;
    end;
  end loop;
  token := public.issue_alma_authorization(r,s,'initiale-vtc-soiree',99000,'TEST',today-15,'TEST',now(),now()+interval '1 h',plan);
  h := encode(sha256(convert_to(token, 'UTF8')), 'hex');
  payment := public.claim_alma_authorization(h);
  if payment->'approved_plan' is distinct from plan
     or payment->>'amount_cents' is distinct from '99000'
     or payment#>>'{order,installments_count}' is distinct from '4'
     or payment#>>'{order,offer_id}' is distinct from 'initiale-vtc-soiree'
     then raise exception 'Échéancier inattendu'; end if;
  if public.claim_alma_authorization(h) is not null then raise exception 'Double utilisation acceptée'; end if;
  reset role;
end;
$test$;
rollback;

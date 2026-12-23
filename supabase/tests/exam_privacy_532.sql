-- Exécuter sur une copie de test uniquement, une fois les deux migrations
-- installées. Pas de code d'accès envoyé ni de réservation persistante.
begin;
do $$
declare
  target text;
  db_role text;
  fake_id uuid := gen_random_uuid();
  sample_hash text := encode(sha256(convert_to(gen_random_uuid()::text, 'UTF8')), 'hex');
begin
  foreach target in array array['exam_results','practical_exams','driving_slots','driving_bookings','student_documents']
  loop
    if has_table_privilege('anon', 'public.' || target, 'SELECT,INSERT,UPDATE,DELETE')
       or not exists (select 1 from pg_policies where schemaname = 'public' and tablename = target
           and policyname = 'exam_staff_only' and permissive = 'RESTRICTIVE') then
      raise exception 'Unexpected permissions on %', target;
    end if;
  end loop;
  foreach db_role in array array['anon','authenticated','service_role'] loop
    if has_function_privilege(db_role,'public.book_driving_slot(uuid,uuid,text,integer,interval)','EXECUTE') then
      raise exception 'Legacy booking still callable by %', db_role;
    end if;
    if has_function_privilege(db_role,'public.exam_session_active(uuid,text)','EXECUTE') <> (db_role = 'service_role') then
      raise exception 'Unexpected session permission for %', db_role;
    end if;
  end loop;
  insert into public.exam_results (id, session_label, dossier_number, birth_date, full_name, exam_type, result, expires_at)
    values (fake_id,'ESSAI ' || fake_id::text,'00000001','1990-01-01','ESSAI FICTIF','VTC','non_admis',current_date+2);
  insert into private.exam_access (result_id, code_hash, valid_until, token_hash, token_until)
    values (fake_id, sample_hash, now()+interval '1 day', sample_hash, now()+interval '5 minutes');
  if public.exam_session_active(fake_id,sample_hash) is not true
     or public.exam_session_active(gen_random_uuid(),sample_hash) is not false
     or public.driving_session_result(sample_hash,false) is not null then
    raise exception 'Access must be restricted to the matching result';
  end if;
  perform public.driving_session_result(sample_hash,true);
  if public.exam_session_active(fake_id,sample_hash) is not false then
    raise exception 'Session still valid after logout';
  end if;
end $$;
rollback;

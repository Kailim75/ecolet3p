-- Après 20261221090500_exam_access.sql. Ne pas exposer les tables élèves
-- aux visiteurs, y compris en présence d'une politique permissive ultérieure.
begin;
set local lock_timeout = '4s';
revoke all on public.exam_results, public.practical_exams, public.driving_slots,
  public.driving_bookings, public.student_documents, public.exam_result_lookups from public, anon;
revoke all on public.exam_result_lookups from authenticated;
do $$
declare
  target text;
begin
  foreach target in array array['exam_results','practical_exams','driving_slots','driving_bookings','student_documents']
  loop
    execute format('alter table public.%I enable row level security', target);
    execute format(
      'create policy exam_staff_only on public.%I as restrictive for all to authenticated
      using (private.has_role(auth.uid(), ''admin''::public.app_role))
      with check (private.has_role(auth.uid(), ''admin''::public.app_role))', target
    );
  end loop;
end $$;

-- Ne change pas les règles d’accès des autres espaces de stockage.
create policy exam_files_no_anon on storage.objects as restrictive for all to anon
  using (bucket_id <> 'exam-attestations') with check (bucket_id <> 'exam-attestations');
create policy exam_files_staff_only on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'exam-attestations' or private.has_role(auth.uid(), 'admin'::public.app_role))
  with check (bucket_id <> 'exam-attestations' or private.has_role(auth.uid(), 'admin'::public.app_role));

-- Seule la procédure qui vérifie la session peut déléguer au mécanisme
-- de réservation historique. Ce dernier s'exécute sous le rôle propriétaire.
revoke all on function public.book_driving_slot(uuid,uuid,text,integer,interval)
  from public, anon, authenticated, service_role;
alter function public.book_driving_slot(uuid,uuid,text,integer,interval) set search_path = '';

-- Dernier contrôle juste avant de transmettre les résultats et les documents.
-- Le candidat non admis a aussi droit à son résultat, sans accès à la conduite.
create function public.exam_session_active(p_result_id uuid, p_token_hash text)
returns boolean language sql security definer set search_path = '' as $$
  select exists (
    select 1 from private.exam_access a
    join public.exam_results r on r.id = a.result_id
    where a.result_id = p_result_id and a.token_hash = p_token_hash
      and a.token_until > clock_timestamp() and a.valid_until > clock_timestamp()
      and r.is_published and r.expires_at >= (clock_timestamp() at time zone 'Europe/Paris')::date
  );
$$;
revoke all on function public.exam_session_active(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.exam_session_active(uuid,text) to service_role;
commit;

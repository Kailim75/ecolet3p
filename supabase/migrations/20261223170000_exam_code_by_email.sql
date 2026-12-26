-- L'élève demande lui-même son code : il part à l'adresse saisie par l'école.
-- Après 20261221090500_exam_access.sql. Le code n'est jamais stocké en clair.
begin;
set local lock_timeout = '4s';

-- Toutes les demandes comptent pour la limite par connexion ;
-- result_id n'est renseigné que si un code a été créé.
create table private.exam_code_requests (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  result_id uuid references public.exam_results(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index exam_code_requests_ip_idx on private.exam_code_requests (ip_hash, created_at);
create index exam_code_requests_result_idx on private.exam_code_requests (result_id, created_at);
alter table private.exam_code_requests enable row level security;
revoke all on private.exam_code_requests from public, anon, authenticated, service_role;

-- Renvoie {status: 'send', email, full_name}, {status: 'none'} ou {status: 'rate_limited'}.
-- Le serveur répond la même chose au visiteur pour 'send' et 'none'.
create function public.request_exam_code(
  p_dossier text, p_birth_date date, p_code_hash text, p_ip_hash text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  target record;
  recipient text;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' or
     p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then return '{"status":"none"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 1));
  delete from private.exam_code_requests where created_at < now() - interval '2 days';
  if (select count(*) from private.exam_code_requests
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 20 then
    return '{"status":"rate_limited"}';
  end if;

  -- Le résultat le plus récent de l'élève. Le verrou évite deux codes simultanés.
  select r.id, r.full_name, r.expires_at into target from public.exam_results r
    where r.dossier_number = p_dossier and r.birth_date = p_birth_date and r.is_published
      and r.expires_at >= (now() at time zone 'Europe/Paris')::date
    order by r.exam_date desc nulls last, r.created_at desc limit 1 for update;
  if found then
    select btrim(r.email) into recipient from public.exam_results r
      where r.dossier_number = p_dossier and r.birth_date = p_birth_date and btrim(r.email) <> ''
      order by (r.id = target.id) desc, r.created_at desc limit 1;
  end if;

  -- Un e-mail toutes les 10 minutes et 5 par jour au plus pour un même élève.
  if recipient is null
     or exists (select 1 from private.exam_code_requests
                where result_id = target.id and created_at > now() - interval '10 minutes')
     or (select count(*) from private.exam_code_requests
         where result_id = target.id and created_at > now() - interval '1 day') >= 5 then
    insert into private.exam_code_requests(ip_hash) values (p_ip_hash);
    return '{"status":"none"}';
  end if;

  insert into private.exam_code_requests(ip_hash, result_id) values (p_ip_hash, target.id);
  -- Une consultation déjà ouverte reste ouverte : seul le code change.
  insert into private.exam_access(result_id, code_hash, valid_until)
    values (target.id, p_code_hash,
      least(now() + interval '30 days', (target.expires_at + 1)::timestamp at time zone 'Europe/Paris'))
    on conflict (result_id) do update
      set code_hash = excluded.code_hash, valid_until = excluded.valid_until;
  return jsonb_build_object('status', 'send', 'email', recipient, 'full_name', target.full_name);
end $$;
revoke all on function public.request_exam_code(text,date,text,text) from public, anon, authenticated, service_role;
grant execute on function public.request_exam_code(text,date,text,text) to service_role;

commit;

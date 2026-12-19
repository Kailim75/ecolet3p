-- Une seule autorisation par résultat. Aucun code ni jeton en clair en base.
-- Les deux fonctions de vérification sont réservées au serveur.
begin;
set local lock_timeout = '4s';

create table private.exam_access (
  result_id uuid primary key references public.exam_results(id) on delete cascade,
  code_hash text not null unique,
  valid_until timestamptz not null,
  token_hash text unique,
  token_until timestamptz,
  check ((token_hash is null) = (token_until is null))
);
alter table private.exam_access enable row level security;
revoke all on private.exam_access from public, anon, authenticated, service_role;

-- Éviter la réutilisation si l'école masque ou réattribue un résultat.
create function private.invalidate_exam_access() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.exam_access where result_id = old.id;
  return new;
end $$;
revoke all on function private.invalidate_exam_access() from public, anon, authenticated, service_role;
create trigger invalidate_exam_access after update on public.exam_results
for each row when (
  new.is_published is not true or old.dossier_number is distinct from new.dossier_number
  or old.birth_date is distinct from new.birth_date or old.full_name is distinct from new.full_name
  or old.session_label is distinct from new.session_label or old.exam_type is distinct from new.exam_type
  or old.expires_at is distinct from new.expires_at or old.result is distinct from new.result
) execute function private.invalidate_exam_access();

create function public.manage_exam_access(p_result_id uuid, p_revoke boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  secret text;
  last_day date;
begin
  if auth.uid() is null or private.has_role(auth.uid(), 'admin'::public.app_role) is not true then
    raise exception 'Forbidden' using errcode = '42501';
  end if;
  if p_revoke is true then
    delete from private.exam_access where result_id = p_result_id;
    return 'revoked';
  end if;
  select expires_at into last_day from public.exam_results
    where id = p_result_id and is_published and expires_at >= (now() at time zone 'Europe/Paris')::date
    for update;
  if not found or p_revoke is null then raise exception 'Unavailable'; end if;

  -- Les 10 derniers chiffres hexadécimaux de chaque UUID v4 sont aléatoires.
  secret := right(gen_random_uuid()::text, 10) || right(gen_random_uuid()::text, 10);
  insert into private.exam_access(result_id, code_hash, valid_until)
    values (p_result_id, encode(sha256(convert_to(secret, 'UTF8')), 'hex'),
      least(now() + interval '30 days', (last_day + 1)::timestamp at time zone 'Europe/Paris'))
    on conflict (result_id) do update
      set code_hash = excluded.code_hash, valid_until = excluded.valid_until,
          token_hash = null, token_until = null;
  return upper(substr(secret,1,4)||'-'||substr(secret,5,4)||'-'||substr(secret,9,4)||'-'||
               substr(secret,13,4)||'-'||substr(secret,17,4));
end $$;
revoke all on function public.manage_exam_access(uuid,boolean) from public, anon, authenticated, service_role;
grant execute on function public.manage_exam_access(uuid,boolean) to authenticated;

-- Un jeton aléatoire de 10 minutes fait le lien avec la conduite. En base, uniquement son empreinte.
create function public.open_exam_session(
  p_dossier text, p_birth_date date, p_code_hash text, p_token_hash text, p_ip_hash text
) returns text language plpgsql security definer set search_path = '' as $$
declare
  matched uuid;
  since_time timestamptz := now() - interval '1 hour';
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' or
     p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' or
     p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then return 'not_found'; end if;
  -- Sérialiser les essais simultanés d'une même source.
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
  if (select count(*) from public.exam_result_lookups where ip_hash = p_ip_hash
      and not success and created_at >= since_time) >= 8 then
    return 'rate_limited';
  end if;

  update private.exam_access a
     set token_hash = p_token_hash, token_until = least(a.valid_until, now() + interval '10 minutes')
    from public.exam_results r
    where r.id = a.result_id and a.code_hash = p_code_hash and a.valid_until > now()
      and r.dossier_number = p_dossier and r.birth_date = p_birth_date and r.is_published
      and r.expires_at >= (now() at time zone 'Europe/Paris')::date
    returning a.result_id into matched;
  insert into public.exam_result_lookups(ip_hash, success) values(p_ip_hash, matched is not null);
  delete from public.exam_result_lookups where created_at < now() - interval '2 days';
  return coalesce(matched::text, 'not_found');
end $$;
revoke all on function public.open_exam_session(text,date,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.open_exam_session(text,date,text,text,text) to service_role;

create function public.driving_session_result(p_token_hash text, p_logout boolean)
returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if p_logout is true then
    update private.exam_access set token_hash = null, token_until = null where token_hash = p_token_hash;
    return null;
  end if;
  return (
    select r.id from private.exam_access a join public.exam_results r on r.id = a.result_id
    where p_logout is false and a.token_hash = p_token_hash
      and a.token_until > now() and a.valid_until > now()
      and r.is_published and r.result = 'admis'
      and r.expires_at >= (now() at time zone 'Europe/Paris')::date
  );
end $$;
revoke all on function public.driving_session_result(text,boolean) from public, anon, authenticated, service_role;
grant execute on function public.driving_session_result(text,boolean) to service_role;
commit;

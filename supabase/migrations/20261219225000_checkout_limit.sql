-- Création d'un paiement depuis le catalogue public.
-- Ce compteur ne contient ni adresse en clair, ni coordonnées, ni donnée financière.
begin;
set local lock_timeout = '4s';
create table private.alma_checkout_windows (
  source_hash text primary key,
  started_at timestamptz not null default now(),
  attempts integer not null default 1
);
alter table private.alma_checkout_windows enable row level security;
revoke all on private.alma_checkout_windows from public, anon, authenticated, service_role;
create index alma_checkout_windows_started_at_idx on private.alma_checkout_windows (started_at);

create function public.allow_alma_checkout(p_source_hash text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  allowed boolean;
begin
  if p_source_hash is null or p_source_hash !~ '^[0-9a-f]{64}$' then return false; end if;
  delete from private.alma_checkout_windows where started_at <= now() - interval '15 minutes';
  insert into private.alma_checkout_windows as w (source_hash)
    values (p_source_hash)
    on conflict (source_hash) do update set attempts = w.attempts + 1
      where w.attempts < 10
    returning true into allowed;
  return coalesce(allowed, false);
end $$;
revoke all on function public.allow_alma_checkout(text) from public, anon, authenticated, service_role;
grant execute on function public.allow_alma_checkout(text) to service_role;
commit;

-- Le service du centre vérifie au préalable la facture dans Campus (centre,
-- titulaire, montant et solde). Aucune de ces données ne provient du navigateur.
-- Les codes déjà émis restent valides, sans rattachement rétroactif de facture.
alter table public.alma_authorizations
  add column facture_id uuid unique check (facture_id <> '00000000-0000-0000-0000-000000000000'),
  add column alma_payment_id text unique,
  add column payment_recorded_at timestamptz,
  add constraint alma_pending_trace check (
    (alma_payment_id is null and payment_recorded_at is null)
    or (alma_payment_id is not null and length(alma_payment_id) between 1 and 255
      and alma_payment_id !~ '[[:space:][:cntrl:]]'
      and used_at is not null and payment_recorded_at is not null and payment_recorded_at >= used_at)
  );

-- La fonction historique reste disponible pour le rapprochement manuel.
-- Une facture déjà associée fait échouer toute la transaction, émission comprise.
create function public.issue_alma_authorization_for_invoice(
  p_registration uuid, p_session uuid, p_offer text, p_cents integer,
  p_contract text, p_signed_on date, p_schedule text,
  p_payable_from timestamptz, p_expires_at timestamptz, p_approved_plan jsonb,
  p_facture_id uuid
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  code text;
begin
  if p_facture_id is null then
    raise exception 'Facture requise' using errcode = '23514';
  end if;
  code := public.issue_alma_authorization(
    p_registration, p_session, p_offer, p_cents, p_contract, p_signed_on,
    p_schedule, p_payable_from, p_expires_at, p_approved_plan);
  update public.alma_authorizations
    set facture_id = p_facture_id
    where code_hash = encode(sha256(convert_to(code, 'UTF8')), 'hex')
      and registration_id = p_registration and facture_id is null and used_at is null;
  if not found then raise exception 'Rattachement impossible'; end if;
  return code;
end;
$$;
revoke all on function public.issue_alma_authorization_for_invoice(uuid,uuid,text,integer,text,date,text,timestamptz,timestamptz,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.issue_alma_authorization_for_invoice(uuid,uuid,text,integer,text,date,text,timestamptz,timestamptz,jsonb,uuid) to service_role;

-- Vérifications du dossier et consommation atomique inchangées.
-- La référence facultative reste dans la réponse du RPC privé.
create or replace function public.claim_alma_authorization(p_hash text)
returns jsonb language sql security invoker set search_path = '' as $$
  update public.alma_authorizations a set used_at = now()
  from public.pre_registrations r
  join public.formation_sessions s on s.id = r.session_id
  join public.formations f on f.id = s.formation_id
  where a.code_hash = p_hash and a.used_at is null and a.revoked_at is null
    and a.registration_id = r.id and a.session_id = s.id
    and r.status = 'confirmed' and s.status in ('upcoming','ongoing')
    and s.updated_at = a.approved_session_update and r.updated_at = a.approved_registration_update
    and coalesce(s.end_date,s.start_date) >= (now() at time zone 'Europe/Paris')::date
    and a.verified_at <= now() and a.payable_from <= now() and now() < a.expires_at
    and a.amount_cents = coalesce(s.price_override, f.price) * 100
    and a.offer_id = public.alma_session_offer(f.category::text, s.start_time, s.web_mode::text,
        coalesce(nullif(btrim(s.web_title), ''), f.title))
    and a.approved_plan #>> '{0,due_date}' = to_char(now() at time zone 'Europe/Paris', 'YYYY-MM-DD')
  returning jsonb_build_object('facture_id', a.facture_id, 'amount_cents', a.amount_cents, 'approved_plan', a.approved_plan,
    'order', jsonb_build_object(
    'offer_id',a.offer_id, 'installments_count',a.installments_count,
    'customer_first_name',r.first_name,'customer_last_name',r.last_name,
    'customer_email',r.email,'customer_phone',r.phone));
$$;
revoke all on function public.claim_alma_authorization(text) from public, anon, authenticated;
grant execute on function public.claim_alma_authorization(text) to service_role;

-- Trace de création uniquement. Ce lien ne vaut ni encaissement ni inscription.
-- Le code est déjà consommé. Aucun remplacement, même avec le même identifiant.
create function public.record_alma_pending_payment(p_hash text, p_payment_id text, p_facture_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
  with recorded as (
    update public.alma_authorizations
      set alma_payment_id = p_payment_id, payment_recorded_at = now()
      where code_hash = p_hash and used_at is not null and revoked_at is null
        and expires_at > now() and alma_payment_id is null
        and facture_id is not distinct from p_facture_id
      returning 1
  ) select exists (select 1 from recorded);
$$;
revoke all on function public.record_alma_pending_payment(text,text,uuid) from public, anon, authenticated;
grant execute on function public.record_alma_pending_payment(text,text,uuid) to service_role;

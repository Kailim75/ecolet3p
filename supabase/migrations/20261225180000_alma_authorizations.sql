-- Seul le centre, via un service de confiance, peut préparer un règlement
-- après vérification du contrat et du calendrier de paiement. La demande
-- publique, même avec le statut "confirmed", ne constitue jamais une autorisation.
create table public.alma_authorizations (
  code_hash text primary key check (code_hash ~ '^[0-9a-f]{64}$'),
  registration_id uuid not null unique references public.pre_registrations(id) on delete cascade,
  session_id uuid not null references public.formation_sessions(id) on delete cascade,
  contract_ref text not null unique check (length(trim(contract_ref)) > 0),
  signed_on date not null,
  approved_plan jsonb not null,
  schedule_ref text not null check (length(trim(schedule_ref)) > 0),
  verified_at timestamptz not null,
  payable_from timestamptz not null,
  expires_at timestamptz not null,
  offer_id text not null,
  amount_cents integer not null check (amount_cents > 0),
  installments_count smallint not null check (installments_count = 4),
  -- Ce parcours traite le premier versement d'une formation autofinancée.
  check (ceil(amount_cents::numeric / installments_count) * 10 <= amount_cents * 3),
  check (payable_from >= ((signed_on + 11)::timestamp at time zone 'Europe/Paris')),
  check (expires_at > payable_from),
  approved_session_update timestamptz not null,
  approved_registration_update timestamptz not null,
  revoked_at timestamptz,
  used_at timestamptz
);
alter table public.alma_authorizations enable row level security;
revoke all on public.alma_authorizations from public, anon, authenticated;
grant select,insert,update on public.alma_authorizations to service_role;

-- Même définition que le planning sur le site. Une mobilité sans zone
-- identifiable ou une offre en ligne nécessite un examen par le centre.
create function public.alma_session_offer(category text, begins time, modality text, title text)
returns text language sql immutable security invoker set search_path = '' as $$
  select case
    when coalesce(modality, 'sur_place') <> 'sur_place' or begins is null then null
    when category in ('taxi','vtc','vmdtr') then
      'initiale-' || category || case when begins >= time '17:00' then '-soiree' else '-journee' end
    when category = 'mobilite-taxi' then
      case when (title ~* '\m(75|paris)\M') <> (title ~* '\m(92|hauts[- ]de[- ]seine)\M')
        then case when title ~* '\m(75|paris)\M' then 'mobilite-75' else 'mobilite-92' end end
    when category = 'tpmr' then 'formation-pmr'
    when category in ('gestion','anglais') then 'formation-' || category
    when category ~ '^(passerelle|continue)-(taxi|vtc|vmdtr)$' then category
  end;
$$;
revoke all on function public.alma_session_offer(text,time,text,text) from public, anon, authenticated;
grant execute on function public.alma_session_offer(text,time,text,text) to service_role;

-- L'autorisation est consommée avant tout appel à Alma, même en cas de réponse
-- incertaine. Une double soumission ne produit jamais une seconde commande.
create function public.claim_alma_authorization(p_hash text)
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
  returning jsonb_build_object('amount_cents', a.amount_cents, 'approved_plan', a.approved_plan,
    'order', jsonb_build_object(
    'offer_id',a.offer_id, 'installments_count',a.installments_count,
    'customer_first_name',r.first_name,'customer_last_name',r.last_name,
    'customer_email',r.email,'customer_phone',r.phone));
$$;
revoke all on function public.claim_alma_authorization(text) from public, anon, authenticated;
grant execute on function public.claim_alma_authorization(text) to service_role;

-- Émission par le service de gestion du centre seulement. Le code est rendu
-- une seule fois au service appelant, jamais stocké en clair ni placé dans une URL.
create function public.issue_alma_authorization(
  p_registration uuid, p_session uuid, p_offer text, p_cents integer,
  p_contract text, p_signed_on date, p_schedule text,
  p_payable_from timestamptz, p_expires_at timestamptz, p_approved_plan jsonb
) returns text language plpgsql security invoker set search_path = '' as $$
declare
  item jsonb;
  due date;
  previous_due date;
  cents bigint;
  total bigint := 0;
  code text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if p_expires_at <= now() or p_signed_on > (now() at time zone 'Europe/Paris')::date then
    raise exception 'Dates à vérifier';
  end if;
  -- Le devis validé doit indiquer les quatre dates civiles (Paris) et les
  -- montants en centimes. Une référence seule ne permet pas de les comparer.
  if jsonb_typeof(p_approved_plan) is distinct from 'array' or p_cents is null then
    raise exception 'Échéancier requis' using errcode = '23514';
  end if;
  if jsonb_array_length(p_approved_plan) <> 4 then
    raise exception 'Quatre échéances requises' using errcode = '23514';
  end if;
  for item in select value from jsonb_array_elements(p_approved_plan) loop
    if jsonb_typeof(item) is distinct from 'object'
       or jsonb_typeof(item->'purchase_amount') is distinct from 'number'
       or item->>'purchase_amount' !~ '^[1-9][0-9]{0,9}$'
       or jsonb_typeof(item->'due_date') is distinct from 'string'
       or item->>'due_date' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      raise exception 'Échéance incorrecte' using errcode = '23514';
    end if;
    due := (item->>'due_date')::date;
    cents := (item->>'purchase_amount')::bigint;
    if item - 'due_date' - 'purchase_amount' <> '{}'::jsonb
       or (previous_due is not null and due <= previous_due)
       or (previous_due is null and (
         cents * 10 > p_cents::bigint * 3
         or due < (greatest(now(), p_payable_from) at time zone 'Europe/Paris')::date
         or (due::timestamp at time zone 'Europe/Paris') >= p_expires_at
       )) then
      raise exception 'Vérifier le montant et les dates' using errcode = '23514';
    end if;
    total := total + cents;
    previous_due := due;
  end loop;
  if total <> p_cents then
    raise exception 'Total incohérent' using errcode = '23514';
  end if;
  insert into public.alma_authorizations
    (code_hash, registration_id, session_id, contract_ref, signed_on, schedule_ref, approved_plan,
     verified_at, payable_from, expires_at, offer_id, amount_cents, installments_count,
     approved_session_update, approved_registration_update)
    select encode(sha256(convert_to(code, 'UTF8')), 'hex'), r.id, s.id, p_contract, p_signed_on, p_schedule, p_approved_plan,
      now(), p_payable_from, p_expires_at, p_offer, p_cents, 4, s.updated_at, r.updated_at
    from public.pre_registrations r join public.formation_sessions s on s.id=r.session_id
    join public.formations f on f.id=s.formation_id
    where r.id=p_registration and s.id=p_session and r.status='confirmed'
      and s.status in ('upcoming','ongoing')
      and coalesce(s.end_date,s.start_date) >= (now() at time zone 'Europe/Paris')::date
      and p_offer = public.alma_session_offer(f.category::text, s.start_time, s.web_mode::text,
          coalesce(nullif(btrim(s.web_title), ''), f.title))
      and p_cents = coalesce(s.price_override, f.price) * 100;
  if not found then raise exception 'Dossier à vérifier'; end if;
  return code;
end;
$$;
revoke all on function public.issue_alma_authorization(uuid,uuid,text,integer,text,date,text,timestamptz,timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.issue_alma_authorization(uuid,uuid,text,integer,text,date,text,timestamptz,timestamptz,jsonb) to service_role;

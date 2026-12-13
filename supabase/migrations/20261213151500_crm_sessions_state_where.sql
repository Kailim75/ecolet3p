-- Correctif ciblé de la synchronisation des sessions du CRM.
-- Les appels venant de l'API du site refusent toute mise à jour sans condition
-- (« UPDATE requires a WHERE clause ») : la clôture du ticket échouait donc,
-- y compris dans son traitement d'erreur, et la fonction répondait 503.
-- Seules les trois écritures sur la ligne unique d'état reçoivent une condition.
-- Logique, droits et protection à usage unique inchangés.

create or replace function ecole_sync.apply_snapshot(p jsonb) returns void
language plpgsql set search_path = pg_catalog set lock_timeout = '3s'
as $$
declare
  previous_ts timestamptz;
  generation timestamptz;
  item jsonb;
  ids uuid[] := '{}';
  conflict_ids uuid[] := '{}';
  source uuid;
  cat text;
  label text;
  d1 date;
  d2 date;
  t1 time;
  t2 time;
  fee numeric;
  capacity integer;
  booked integer;
  course uuid;
  matches uuid[];
  target uuid;
  manual_id uuid;
  addr constant text := '3 rue Corneille, 92120 Montrouge';
begin
  select generated_at into strict previous_ts from ecole_sync.state for update;

  if (p->'version' = '1'::jsonb and p->'complete' = 'true'::jsonb
      and jsonb_typeof(p->'sessions') = 'array'
      and jsonb_typeof(p->'count') = 'number'
      and p->>'count' ~ '^[0-9]{1,4}$'
      and (p->>'count')::int = jsonb_array_length(p->'sessions')
      and (p->>'count')::int <= 1000
      and p->>'generated_at' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T.*(Z|[+-][0-9]{2}:[0-9]{2})$'
     ) is not true then
    raise exception 'Instantané CRM incomplet ou non conforme';
  end if;
  generation := (p->>'generated_at')::timestamptz;
  if generation < clock_timestamp() - interval '5 minutes'
     or generation > clock_timestamp() + interval '30 seconds'
     or generation <= previous_ts then
    raise exception 'Instantané périmé, en avance ou déjà appliqué';
  end if;

  -- Empêcher une collision avec une saisie manuelle pendant le rapprochement.
  lock table public.formations, public.formation_sessions in share row exclusive mode;
  for item in select value from jsonb_array_elements(p->'sessions') loop
    if (jsonb_typeof(item) = 'object'
        and item->>'source_id' ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        and item->>'category' in ('taxi','vtc','vmdtr','continue-taxi','continue-vtc',
          'continue-vmdtr','passerelle-taxi','passerelle-vtc','passerelle-vmdtr','mobilite-taxi','autre')
        and item->>'mode' in ('sur_place','distance')
        and jsonb_typeof(item->'title') = 'string' and length(btrim(item->>'title')) between 1 and 200
        and jsonb_typeof(item->'schedule') = 'string' and length(btrim(item->>'schedule')) between 1 and 150
        and jsonb_typeof(item->'location') = 'string' and length(btrim(item->>'location')) between 1 and 350
        and item->>'start_date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        and item->>'end_date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
        and item->>'start_time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and item->>'end_time' ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
        and jsonb_typeof(item->'price') = 'number' and item->>'price' ~ '^[0-9]{1,8}([.][0-9]{1,2})?$'
        and jsonb_typeof(item->'max_participants') = 'number' and item->>'max_participants' ~ '^[1-9][0-9]{0,4}$'
        and jsonb_typeof(item->'current_participants') = 'number' and item->>'current_participants' ~ '^[0-9]{1,5}$'
        and jsonb_typeof(item->'duration_hours') in ('number','null')
       ) is not true then
      raise exception 'Session invalide au rang %', cardinality(ids)+1;
    end if;
    source := (item->>'source_id')::uuid;
    cat := item->>'category';
    label := btrim(item->>'title');
    d1 := (item->>'start_date')::date;
    d2 := (item->>'end_date')::date;
    t1 := (item->>'start_time')::time;
    t2 := (item->>'end_time')::time;
    fee := (item->>'price')::numeric;
    capacity := (item->>'max_participants')::integer;
    booked := least(capacity, (item->>'current_participants')::integer);
    if source = any(ids) or d2 < d1 or t2 <= t1
       or d1 < (generation at time zone 'Europe/Paris')::date
       or (item->>'duration_hours')::numeric < 0 then
      raise exception 'Doublon, dates ou durée incorrects pour %', source;
    end if;
    ids := array_append(ids, source);

    -- Une catégorie ne doit jamais être rabattue sur une formation initiale.
    select array_agg(id) into matches from public.formations where category = cat;
    if matches is null then
      insert into public.formations(title,category,duration,price,is_active)
        values (case cat
          when 'taxi' then 'Formation Taxi' when 'vtc' then 'Formation VTC'
          when 'vmdtr' then 'Formation VMDTR'
          when 'continue-taxi' then 'Formation Continue Taxi (FCO)'
          when 'continue-vtc' then 'Formation Continue VTC (FCO)'
          when 'continue-vmdtr' then 'Formation Continue VMDTR (FCO)'
          when 'passerelle-taxi' then 'Passerelle Taxi'
          when 'passerelle-vtc' then 'Passerelle VTC'
          when 'passerelle-vmdtr' then 'Passerelle VMDTR'
          when 'mobilite-taxi' then 'Mobilité Taxi'
          else 'Autres formations' end,
          cat, 'Selon la session', null, true)
        returning id into course;
    elsif cardinality(matches) = 1 and exists (
        select 1 from public.formations where id=matches[1] and is_active) then
      course := matches[1];
    else
      raise exception 'Catégorie du site inactive ou ambiguë : %', cat;
    end if;

    select id into target from public.formation_sessions where source_id = source;
    select site_id into manual_id from ecole_sync.manual_matches where source_id = source;
    if manual_id is not null then
      if target is not null or not exists (
          select 1 from public.formation_sessions
          where id=manual_id and formation_id=course and source_id is null and status='upcoming') then
        -- Association inexploitable : consignée, sans bloquer les autres sessions.
        insert into ecole_sync.conflicts(source_id,category,start_date,site_ids,reason)
          values (source,cat,d1,array[manual_id],'Association manuelle incompatible')
          on conflict (source_id) do update set category=excluded.category,start_date=excluded.start_date,
            site_ids=excluded.site_ids,reason=excluded.reason,last_seen_at=clock_timestamp();
        conflict_ids := array_append(conflict_ids, source);
        if target is null then continue; end if;
      else
        target := manual_id;
        delete from ecole_sync.manual_matches where source_id=source;
      end if;
    end if;

    -- Reprise automatique strictement limitée aux trois FCO publiées en décembre 2026.
    -- Les autres rapprochements nécessitent une validation dans manual_matches.
    select array_agg(s.id) into matches
      from public.formation_sessions s
      where s.source_id is null and s.id is distinct from target
        and item->>'mode'='sur_place'
        and s.formation_id=course and s.status='upcoming' and s.start_date=d1
        and (s.start_time>=time '17:00')=(t1>=time '17:00');
    if matches is not null then
      if target is null and cardinality(matches)=1
         and (cat,d1,d2,fee) in (('continue-vtc',date '2026-12-17',date '2026-12-18',170),
                               ('continue-vtc',date '2026-12-21',date '2026-12-22',170),
                               ('continue-taxi',date '2027-01-21',date '2027-01-22',250))
         and t1=time '09:30' and t2=time '17:30' and capacity=10
         and item->>'mode'='sur_place' and lower(btrim(item->>'location'))=lower(addr)
         and (select count(*) from jsonb_array_elements(p->'sessions') x
              where x->>'category'=cat and x->>'mode'='sur_place' and (x->>'start_date')::date=d1
                and (x->>'start_time')::time<time '17:00')=1
         and not exists (select 1 from ecole_sync.manual_matches where site_id=matches[1])
         and exists (select 1 from public.formation_sessions s join public.formations f on f.id=s.formation_id
            where s.id=matches[1] and s.end_date=d2 and s.start_time=t1 and s.end_time=t2
              and s.max_participants=capacity and coalesce(s.price_override,f.price)=fee
              and lower(btrim(s.location))=lower(addr)) then
        target := matches[1];
      else
        -- Correspondance ambiguë : la ligne manuelle est conservée telle quelle,
        -- aucune session n'est créée en double et le conflit est consigné.
        insert into ecole_sync.conflicts(source_id,category,start_date,site_ids,reason)
          values (source,cat,d1,matches,'Rapprochement manuel requis')
          on conflict (source_id) do update set category=excluded.category,start_date=excluded.start_date,
            site_ids=excluded.site_ids,reason=excluded.reason,last_seen_at=clock_timestamp();
        if not (source = any(conflict_ids)) then conflict_ids := array_append(conflict_ids, source); end if;
        if target is null then continue; end if;
      end if;
    end if;

    if target is null then
      insert into public.formation_sessions(
        source_id,formation_id,start_date,end_date,start_time,end_time,location,
        max_participants,current_participants,price_override,status,web_title,web_mode,web_schedule)
      values (source,course,d1,d2,t1,t2,item->>'location',capacity,booked,fee,'upcoming',
              label,item->>'mode',item->>'schedule');
    else
      -- Garder le même id et toutes les préinscriptions, sans modifier notes.
      update public.formation_sessions s
         set source_id=source,formation_id=course,start_date=d1,end_date=d2,start_time=t1,end_time=t2,
             location=item->>'location',max_participants=capacity,current_participants=booked,
             price_override=fee,status='upcoming',web_title=label,web_mode=item->>'mode',
             web_schedule=item->>'schedule',updated_at=clock_timestamp()
       where s.id=target and
         (s.source_id,s.formation_id,s.start_date,s.end_date,s.start_time,s.end_time,s.location,
          s.max_participants,s.current_participants,s.price_override,s.status,s.web_title,s.web_mode,s.web_schedule)
         is distinct from
         (source,course,d1,d2,t1,t2,item->>'location',capacity,booked,fee,'upcoming',
          label,item->>'mode',item->>'schedule');
    end if;
  end loop;

  -- Seuls les retraits confirmés par un instantané complet sont appliqués.
  update public.formation_sessions set status='cancelled', updated_at=clock_timestamp()
    where source_id is not null and not (source_id=any(ids)) and status='upcoming';
  delete from ecole_sync.conflicts where not (source_id=any(conflict_ids));
  update ecole_sync.state set generated_at=generation,last_success_at=clock_timestamp(),
      last_count=cardinality(ids),last_error=null
    where singleton;
end;
$$;

create or replace function public.ecole_finish_sync(p_ticket uuid,p_snapshot jsonb) returns boolean
language plpgsql security definer set search_path=pg_catalog
as $$
begin
  perform 1 from ecole_sync.state where enabled and pending_id=p_ticket and claimed_at is not null
      and requested_at > clock_timestamp()-interval '2 minutes' for update;
  if not found then return false; end if;
  begin
    if p_snapshot is null then raise exception 'Le flux CRM ne répond pas'; end if;
    perform ecole_sync.apply_snapshot(p_snapshot);
    update ecole_sync.state set pending_id=null,claimed_at=null where singleton;
    return true;
  exception when others then
    update ecole_sync.state set pending_id=null,claimed_at=null,last_error_at=clock_timestamp(),
      last_error=sqlstate || ' ' || left(sqlerrm,500)
      where singleton;
    return false;
  end;
end;
$$;

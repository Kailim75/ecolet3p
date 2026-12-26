-- À exécuter dans une base de recette isolée avec la fonction v0005 et le correctif v1.
-- La session SQL doit identifier explicitement un centre fictif (voir README).
BEGIN;

DO $verification$
DECLARE
  centre uuid := nullif(current_setting('ecolet3p.centre_fictif', true), '')::uuid;
  cas record;
  source_id_fictif uuid;
  courriel text;
  raison text;
  session_visee text;
  dossier text;
  demande jsonb;
  retour jsonb;
  identifiant uuid;
  fiche public.prospects%ROWTYPE;
BEGIN
  IF centre IS NULL OR NOT EXISTS (SELECT 1 FROM public.centres WHERE id = centre) THEN
    RAISE EXCEPTION 'Centre fictif local requis';
  END IF;

  FOR cas IN SELECT * FROM (VALUES
    ('VTC', false, false), ('TAXI', false, false), ('VMDTR', false, false),
    ('VTC', false, true), ('Formation continue Taxi', true, false),
    ('Formation continue VTC', true, false), ('Formation continue VMDTR', true, false),
    ('Mobilité Taxi', true, false)
  ) AS exemples(titre, pro, en_ligne) LOOP
    source_id_fictif := gen_random_uuid();
    courriel := source_id_fictif::text || '@example.com';
    raison := CASE WHEN cas.en_ligne THEN 'Préparer mon inscription en ligne' ELSE 'Demander une place' END;
    session_visee := raison || CASE WHEN cas.en_ligne THEN '' ELSE ' — Session du 21/01/2030 au 22/01/2030, 09:30–17:30' END;
    dossier := concat_ws(E'\n', raison, cas.titre, 'Dossier École T3P · v1',
      'Adresse postale : 3, rue d’Essai', 'Code postal : 01234', 'Ville : Ville fictive',
      CASE WHEN cas.pro THEN 'Numéro de carte professionnelle : 075AB000123' END);
    demande := jsonb_build_object(
      'source_site', 'ecolet3p.fr', 'source_table', 'pre_registrations', 'source_id', source_id_fictif,
      'created_at', now(), 'first_name', 'Camille', 'last_name', 'Fictif', 'email', courriel,
      'phone', NULL, 'formation_title', cas.titre, 'message', dossier, 'session_requested', session_visee
    );

    retour := public.ingest_website_lead(centre, demande);
    IF retour->>'issue' IS DISTINCT FROM 'prospect_cree' THEN
      RAISE EXCEPTION 'Création refusée pour %', cas.titre;
    END IF;
    identifiant := (retour->>'event_id')::uuid;
    retour := public.ingest_website_lead(centre, demande);
    IF retour->>'rejeu' IS DISTINCT FROM 'true' OR (retour->>'event_id')::uuid IS DISTINCT FROM identifiant
       OR (SELECT count(*) FROM public.prospects WHERE centre_id = centre AND email = courriel) <> 1 THEN
      RAISE EXCEPTION 'Échec du rejeu pour %', cas.titre;
    END IF;

    SELECT p.* INTO STRICT fiche FROM public.prospects AS p
      JOIN public.website_lead_events AS e ON e.prospect_id = p.id AND e.centre_id = p.centre_id
     WHERE p.centre_id = centre AND p.email = courriel AND e.id = identifiant
       AND e.source_id = source_id_fictif AND e.session_requested = session_visee;
    IF fiche.formation_souhaitee IS DISTINCT FROM cas.titre OR fiche.rue IS DISTINCT FROM '3, rue d’Essai'
       OR fiche.code_postal IS DISTINCT FROM '01234' OR fiche.ville IS DISTINCT FROM 'Ville fictive'
       OR fiche.numero_carte_professionnelle IS DISTINCT FROM (CASE WHEN cas.pro THEN '075AB000123' ELSE NULL END) THEN
      RAISE EXCEPTION 'Dossier incomplet pour %', cas.titre;
    END IF;

    retour := public.ingest_website_lead(centre, demande || jsonb_build_object(
      'source_id', gen_random_uuid(), 'message', replace(dossier, '3, rue d’Essai', 'Autre adresse')));
    IF retour->>'issue' IS DISTINCT FROM 'rattache_prospect'
       OR (SELECT rue FROM public.prospects WHERE id = fiche.id) IS DISTINCT FROM fiche.rue THEN
      RAISE EXCEPTION 'La demande suivante a écrasé la fiche pour %', cas.titre;
    END IF;
  END LOOP;
END
$verification$;

ROLLBACK;

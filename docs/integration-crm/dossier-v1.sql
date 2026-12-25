-- T3P Campus · correctif à examiner en recette CRM, après l’ingestion v0005.
-- Hors des migrations du site. Ne pas exécuter sur la base de l’école.
BEGIN;

DO $check$
BEGIN
  IF to_regprocedure('public.ingest_website_lead(uuid,jsonb)') IS NULL OR
     to_regclass('public.website_lead_events') IS NULL OR
     to_regclass('public.prospects') IS NULL THEN
    RAISE EXCEPTION 'Schéma CRM absent ou incompatible';
  END IF;
  IF (SELECT count(*) FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'website_lead_events'
        AND column_name IN ('centre_id', 'source_site', 'source_table', 'issue',
                            'prospect_id', 'formation_retenue', 'session_requested', 'message')) <> 8 OR
     (SELECT count(*) FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'prospects'
        AND column_name IN ('id', 'centre_id', 'source', 'formation_souhaitee')) <> 4 OR
     (SELECT count(*) FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'prospects'
        AND column_name IN ('rue', 'code_postal', 'ville', 'numero_carte_professionnelle')
        AND data_type IN ('text', 'character varying')
        AND (character_maximum_length IS NULL OR character_maximum_length >=
           CASE column_name WHEN 'rue' THEN 180 WHEN 'ville' THEN 100 WHEN 'code_postal' THEN 5 ELSE 40 END)) <> 4 THEN
    RAISE EXCEPTION 'Colonnes ou longueurs CRM incompatibles avec le dossier v1';
  END IF;
END
$check$;

CREATE OR REPLACE FUNCTION public.ecolet3p_dossier_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = pg_catalog, public
AS $dossier$
DECLARE
  lignes text[];
  debut integer;
  pro boolean;
  adresse text;
  cp text;
  commune text;
  carte text;
BEGIN
  -- Le récepteur a déjà validé la source, le centre et l’identité avant cet événement.
  IF NEW.formation_retenue IN ('VTC', 'TAXI', 'VMDTR') THEN
    pro := false;
  ELSIF NEW.formation_retenue IN ('Formation continue VTC', 'Formation continue Taxi',
                                 'Formation continue VMDTR', 'Mobilité Taxi') THEN
    pro := true;
  ELSE
    RETURN NEW;
  END IF;

  -- Un bloc incomplet, une autre version ou un ancien message restent lisibles dans les notes.
  lignes := string_to_array(NEW.message, E'\n');
  debut := cardinality(lignes) - CASE WHEN pro THEN 4 ELSE 3 END;
  IF debut < 2 OR lignes[debut] IS DISTINCT FROM 'Dossier École T3P · v1'
     OR lignes[1] IS DISTINCT FROM split_part(NEW.session_requested, ' — ', 1) THEN
    RETURN NEW;
  END IF;
  adresse := substring(lignes[debut+1] FROM '^Adresse postale : ([^[:cntrl:]]{1,180})$');
  cp := substring(lignes[debut+2] FROM '^Code postal : ([0-9]{5})$');
  commune := substring(lignes[debut+3] FROM '^Ville : ([^[:cntrl:]]{1,100})$');
  IF adresse IS NULL OR btrim(adresse) = '' OR cp IS NULL OR commune IS NULL OR btrim(commune) = '' THEN
    RETURN NEW;
  END IF;
  IF pro THEN
    carte := substring(lignes[debut+4] FROM '^Numéro de carte professionnelle : ([[:alnum:] ._/-]{1,40})$');
    IF carte IS NULL OR carte !~ '[0-9]' THEN
      RETURN NEW;
    END IF;
  END IF;

  -- Une seule création dans le centre de l’événement. Aucun rapprochement par nom ou numéro.
  UPDATE public.prospects AS p
     SET rue = adresse, code_postal = cp, ville = commune,
         numero_carte_professionnelle = coalesce(carte, p.numero_carte_professionnelle)
   WHERE p.id = NEW.prospect_id AND p.centre_id = NEW.centre_id AND p.source = 'Site web'
     AND p.formation_souhaitee = NEW.formation_retenue
     AND coalesce(p.rue, '') = '' AND coalesce(p.code_postal, '') = '' AND coalesce(p.ville, '') = ''
     AND coalesce(p.numero_carte_professionnelle, '') = '';
  RETURN NEW;
END
$dossier$;

REVOKE ALL ON FUNCTION public.ecolet3p_dossier_v1() FROM PUBLIC;
DROP TRIGGER IF EXISTS ecolet3p_dossier_v1 ON public.website_lead_events;
CREATE TRIGGER ecolet3p_dossier_v1
AFTER INSERT ON public.website_lead_events
FOR EACH ROW
WHEN (
  NEW.source_site = 'ecolet3p.fr' AND NEW.source_table = 'pre_registrations'
  AND NEW.issue = 'prospect_cree' AND NEW.prospect_id IS NOT NULL AND NEW.message IS NOT NULL
  AND NEW.session_requested ~ '^(Demander une place|Préparer mon inscription en ligne)( — Session |$)'
)
EXECUTE FUNCTION public.ecolet3p_dossier_v1();

COMMIT;

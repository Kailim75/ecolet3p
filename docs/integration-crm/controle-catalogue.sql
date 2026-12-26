-- École T3P · Contrôle du catalogue T3P Campus sur copie CRM isolée uniquement.
-- Ne pas exécuter sur le CRM réel ni sur la base du site. Utiliser une copie
-- anonymisée, sans automatisation ni envoi externe. Ce fichier est indépendant
-- des deux scripts archivés concernant la réception des demandes.
--
-- Depuis la racine du dépôt, sur la copie jetable du CRM uniquement :
-- psql -X -v ON_ERROR_STOP=1 "$URL_COPIE_CRM" -f docs/integration-crm/controle-catalogue.sql
-- Le premier tableau présente les sept offres contrôlées. Le second signale
-- les écarts des seules sessions à venir reliées à ces offres. Les sessions
-- sans référence catalogue nécessitent une vérification manuelle distincte.
-- Aucune session, inscription, convention ou facture n'est mise à jour.
-- Les valeurs simulées du catalogue sont annulées à la fin de la transaction.

BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL lock_timeout = '3s';

-- Les 41 h des initiales du soir représentent la durée totale du parcours.
-- Les horaires de cours en salle et les conditions des offres en ligne
-- ne sont pas modifiés par ce contrôle.
CREATE TEMP TABLE controle_offres ON COMMIT DROP AS
WITH bareme(code, heures_avant, prix_avant, heures_cibles, prix_cible) AS (
  VALUES
    ('INIT-TAXI-NAT-V1-SOIR',  40, 990, 41, 990),
    ('INIT-VTC-NAT-V1-SOIR',   40, 990, 41, 990),
    ('INIT-VMDTR-NAT-v1-SOIR', 40, 990, 41, 990),
    ('VTC-PASS',              14, 665,  7, 665),
    ('PASS-VMDTR',            14, 665,  7, 665),
    ('TAXI-PASS',             14, 665, 14, 665),
    ('FORM-PMR',               7, 350, 14, 290)
)
SELECT b.*, c.id AS centre_id, f.id AS offre_id,
       f.duree_heures AS heures_lues, f.prix_ht AS prix_lu, f.tva_percent, f.remise_percent
FROM bareme b
CROSS JOIN public.centres c
LEFT JOIN public.catalogue_formations f
  ON f.centre_id = c.id AND f.code = b.code AND f.actif IS TRUE AND f.deleted_at IS NULL
WHERE c.siret = '94856480200023';

DO $controle$
DECLARE
  anomalies text;
BEGIN
  IF (SELECT count(*) FROM public.centres WHERE siret = '94856480200023') <> 1 THEN
    RAISE EXCEPTION 'Centre absent ou ambigu. Aucun changement.';
  END IF;

  -- Accepter une ligne déjà conforme sans modifier sa date de mise à jour.
  -- Toute autre combinaison, y compris une valeur manquante, bloque le lot.
  SELECT string_agg(code, ', ' ORDER BY code) INTO anomalies
  FROM (
    SELECT code FROM controle_offres
    GROUP BY code
    HAVING count(offre_id) <> 1 OR bool_or(
      tva_percent IS DISTINCT FROM 0 OR remise_percent IS DISTINCT FROM 0 OR
      ((heures_lues, prix_lu) IS DISTINCT FROM (heures_avant, prix_avant)
       AND (heures_lues, prix_lu) IS DISTINCT FROM (heures_cibles, prix_cible))
    )
  ) ecarts;
  IF anomalies IS NOT NULL THEN
    RAISE EXCEPTION 'Offres absentes, ambiguës ou conditions inattendues pour %', anomalies;
  END IF;

  UPDATE public.catalogue_formations f
     SET duree_heures = b.heures_cibles, prix_ht = b.prix_cible, updated_at = now()
    FROM controle_offres b
   WHERE f.centre_id = b.centre_id AND f.id = b.offre_id AND f.code = b.code
     AND f.actif IS TRUE AND f.deleted_at IS NULL
     AND f.tva_percent = 0 AND f.remise_percent = 0
     AND (f.duree_heures, f.prix_ht) = (b.heures_avant, b.prix_avant)
     AND (b.heures_avant, b.prix_avant) <> (b.heures_cibles, b.prix_cible);

  IF (SELECT count(*) FROM controle_offres b
      JOIN public.catalogue_formations f
        ON f.centre_id = b.centre_id AND f.id = b.offre_id AND f.code = b.code
      WHERE f.actif IS TRUE AND f.deleted_at IS NULL
        AND f.tva_percent = 0 AND f.remise_percent = 0
        AND (f.duree_heures, f.prix_ht) = (b.heures_cibles, b.prix_cible)) <> 7 THEN
    RAISE EXCEPTION 'Le contrôle final des sept offres a échoué.';
  END IF;
END
$controle$;

SELECT code, heures_lues, heures_cibles, prix_lu, prix_cible,
       CASE WHEN (heures_lues, prix_lu) = (heures_cibles, prix_cible)
            THEN 'déjà conforme' ELSE 'correction simulée' END AS bilan
FROM controle_offres
ORDER BY code;

-- Examiner chaque écart avec le centre. Un prix de session particulier
-- peut être volontaire. Les données contractuelles restent inchangées.
SELECT b.code, s.date_debut, s.date_fin, s.duree_heures AS heures_session,
       b.heures_cibles, s.prix AS prix_session, b.prix_cible
FROM public.sessions s
JOIN controle_offres b ON b.centre_id = s.centre_id AND b.offre_id = s.catalogue_formation_id
WHERE s.statut = 'a_venir' AND s.archived IS NOT TRUE AND s.deleted_at IS NULL
  AND (s.duree_heures, s.prix) IS DISTINCT FROM (b.heures_cibles, b.prix_cible)
ORDER BY s.date_debut, b.code;

ROLLBACK;

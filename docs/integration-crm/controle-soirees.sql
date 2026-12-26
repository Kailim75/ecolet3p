-- Uniquement sur une copie CRM anonymisée et isolée, sans envoi externe.
-- Exécuter ce fichier entier avec arrêt sur erreur, indépendamment du contrôle
-- du catalogue. Rapprocher séparément les contrats déjà signés avec le centre.
-- Les 41 h couvrent le parcours total. Les créneaux de cours restent identiques.

BEGIN ISOLATION LEVEL REPEATABLE READ;
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL lock_timeout = '3s';

CREATE TEMP TABLE controle_soirees ON COMMIT DROP AS
WITH attendu(metier, code, debut, fin, nom) AS (
  VALUES
    ('TAXI', 'INIT-TAXI-NAT-V1-SOIR', DATE '2027-01-11', DATE '2027-01-22',
     'Formation Initiale Taxi – Janvier 2027 – (Soir)'),
    ('VTC', 'INIT-VTC-NAT-V1-SOIR', DATE '2027-01-11', DATE '2027-01-22',
     'Formation Initiale VTC – Janvier 2027 – (Soir)'),
    ('VMDTR', 'INIT-VMDTR-NAT-v1-SOIR', DATE '2027-01-11', DATE '2027-01-22',
     'Formation Initiale VMDTR – Janvier 2027 – (Soir)'),
    ('VTC', 'INIT-VTC-NAT-V1-SOIR', DATE '2027-02-08', DATE '2027-02-19',
     'Formation Initiale VTC – Février 2027 – (Soir)')
)
SELECT a.code, a.debut, a.fin, c.id AS centre_id, s.id AS session_id,
       s.duree_heures AS heures_avant, s.prix,
       (s.horaire_type = 'soir' AND s.heure_debut::time = TIME '18:00'
        AND s.heure_fin::time = TIME '21:30' AND s.prix = 990
        AND s.duree_heures IN (40, 41) AND s.statut = 'a_venir') AS conforme
FROM attendu a
CROSS JOIN public.centres c
LEFT JOIN public.catalogue_formations f ON f.centre_id = c.id AND f.code = a.code
  AND f.actif IS TRUE AND f.deleted_at IS NULL
LEFT JOIN public.sessions s ON s.centre_id = c.id AND s.catalogue_formation_id = f.id
  AND s.formation_type::text = a.metier AND s.date_debut = a.debut AND s.date_fin = a.fin
  AND btrim(s.nom) = a.nom AND s.archived IS NOT TRUE AND s.deleted_at IS NULL
WHERE c.siret = '94856480200023';

DO $controle$
BEGIN
  -- Les jointures externes maintiennent une ligne par cible absente.
  -- Une absence, une ambiguïté ou un écart interdit toute correction.
  IF NOT (SELECT count(*) = 4 AND count(DISTINCT session_id) = 4
                 AND bool_and(conforme IS TRUE) FROM controle_soirees) THEN
    RAISE EXCEPTION 'Les quatre sessions du soir ne sont pas identifiées sans ambiguïté aux conditions attendues.';
  END IF;

  UPDATE public.sessions s SET duree_heures = 41
    FROM controle_soirees t
   WHERE s.centre_id = t.centre_id AND s.id = t.session_id AND s.duree_heures = 40;
END
$controle$;

SELECT t.code, t.debut, t.fin, t.heures_avant, s.duree_heures AS heures_simulees, s.prix
FROM controle_soirees t
JOIN public.sessions s ON s.centre_id = t.centre_id AND s.id = t.session_id
ORDER BY t.debut, t.code;

ROLLBACK;

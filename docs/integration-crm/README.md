# Adresse et carte professionnelle dans T3P Campus

**Correctif de recette CRM v1, non déployé.** Les deux scripts SQL de ce dossier concernent uniquement une copie isolée de T3P Campus. Ils ne font partie d’aucune migration du site. La mise en ligne du site seule conserverait les renseignements dans le message et dans les notes du CRM.

## Données envoyées

| Action | Champs demandés |
| --- | --- |
| Être rappelé | Nom, prénom, e-mail, téléphone |
| Première carte, en salle ou en ligne | Coordonnées, rue, code postal, ville |
| Formation continue Taxi, VTC ou VMDTR et mobilité Taxi | Coordonnées, rue, code postal, ville, numéro de carte professionnelle |

Le site garde son circuit habituel. Le formulaire enregistre une demande dans `pre_registrations`. La file `crm_lead_outbox` fournit au serveur l’identifiant de la demande. Le serveur envoie les onze clés du contrat actuel à `receive-website-lead`. La formation et le créneau restent respectivement dans `formation_title` et `session_requested`. Le serveur CRM impose le site et le centre, puis appelle `ingest_website_lead`. La présence d’un message de confirmation sur le site atteste uniquement l’enregistrement de la demande sur le site.

Le récepteur refuse les clés inconnues. Le formulaire ajoute donc en fin de message un bloc de quatre ou cinq lignes produit par `src/lib/registrationDetails.ts`. Un exemple fictif pour un renouvellement est donné ci-dessous.

```text
Dossier École T3P · v1
Adresse postale : 3, rue d’Essai
Code postal : 01234
Ville : Ville fictive
Numéro de carte professionnelle : 075AB000123
```

Le correctif CRM reconnaît uniquement ce format et les demandes de place admissibles. Il complète les colonnes vides de la nouvelle fiche dans le centre indiqué par l’événement. Les zéros initiaux sont conservés. Une nouvelle demande rattachée à une personne existante reste dans son historique. Elle ne modifie pas son adresse ni son numéro de carte. Il en va de même en cas de doublon, d’ambiguïté ou de bloc incomplet. Les anciennes demandes ne sont pas retraitées. Un changement de format nécessite une nouvelle version du bloc.

## Vérification en recette uniquement

Référence vérifiée le 25 décembre 2026 dans le code CRM à la révision `77ecdbc6586c`, avec le validateur de `receive-website-lead`, la table des événements de la migration `0002` et la fonction d’ingestion de la migration `0005`.

1. Utiliser une base CRM locale isolée, sans centre réel, envoi sortant, tâche planifiée ni données personnelles. Confirmer la version du récepteur, de la fonction d’ingestion et des colonnes du prospect. Examiner les autres déclencheurs de mise à jour des prospects. Le script contrôle les colonnes et les longueurs minimales avant installation.
2. Exécuter `dossier-v1.sql` sur cette copie avec un compte habilité. Le déclencheur s’exécute dans la transaction d’ingestion, avec les droits de son appelant. Il n’ouvre aucun droit d’écriture supplémentaire au site.
3. Dans la même connexion locale que le test, exécuter `SELECT set_config('ecolet3p.centre_fictif', '<UUID du centre fictif>', false);` en remplaçant le paramètre. Lancer `verification.sql`. Le test appelle directement la fonction SQL sur les données fictives locales et annule les écritures. Il lève une erreur si le centre manque, si la session ou la fiche diffère, si un rejeu duplique le prospect ou si une nouvelle demande écrase la fiche. En cas d’erreur, annuler la transaction avec `ROLLBACK`.
4. Avant toute activation, contrôler séparément sur une chaîne de recette isolée une demande fictive de bout en bout, le statut de la file, la fiche Campus, le créneau et le traitement des doublons. Les demandes marquées « NE PAS TRAITER » peuvent être écartées sans créer de fiche. Ne jamais retirer cette mention pour tester sur des services réels.

## Résultat et limites

L’essai local avec PostgreSQL en mémoire a reproduit la réception d’un message sans classement de l’adresse avant correctif. Après correctif, les huit parcours de `verification.sql` ont conservé la formation, le créneau et les champs attendus. Un contrôle complémentaire a relié le code d’expédition du site, le validateur CRM et l’ingestion SQL avec un transport simulé. Le rejeu, la fiche existante, les demandes ambiguës, les marqueurs d’essai, les blocs incomplets et la suppression du déclencheur ont été vérifiés.

Les tables annexes étaient réduites aux colonnes nécessaires. La configuration distante, les habilitations de production, le transport réseau, les autres automatisations et l’affichage dans une instance CRM déployée restent à confirmer en recette.

## Retrait du correctif sur la copie

```sql
BEGIN;
DROP TRIGGER IF EXISTS ecolet3p_dossier_v1 ON public.website_lead_events;
DROP FUNCTION IF EXISTS public.ecolet3p_dossier_v1();
COMMIT;
```

Le retrait coupe le classement des prochaines demandes. Il conserve les valeurs déjà inscrites.

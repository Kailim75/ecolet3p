# Liaison entre ecolet3p.fr et T3P Campus

L’état des secrets, des tâches planifiées et des fonctions distantes doit être vérifié sur l’environnement concerné. Le dépôt seul ne permet pas de confirmer l’activation des envois.

## Circuit de transmission

Les déclencheurs après insertion dans `pre_registrations`, `contact_requests`, `appointments` et `simulations` alimentent `crm_lead_outbox`. Le couple table et identifiant d’origine est unique. Les exclusions s’appliquent aux essais identifiés, aux demandes annulées et aux simulations anonymes.

La fonction serveur `push-crm-leads` réserve un lot avec `crm_claim_leads`, relit chaque demande et vérifie les exclusions. Elle transmet les onze champs du contrat à `receive-website-lead` avec l’en-tête `x-website-token`. Elle finalise la ligne avec `crm_complete_lead` après contrôle du jeton de réservation.

- Lors de l’inscription, la base copie les dates et horaires publics de la session dans `crm_session_snapshot`. Les valeurs proposées par le navigateur sont ignorées. La file conserve le créneau demandé même si le planning évolue. Un changement d’identifiant demande une vérification. Pour les anciennes demandes sans copie, la fonction relit le planning. Une session modifiée depuis la demande exige une vérification. Un échec de lecture déclenche une nouvelle tentative. Installer la migration du créneau avant la nouvelle version de la fonction.
- Pour un rendez-vous, le serveur reprend le numéro français dans le champ téléphone si la note respecte exactement le format du formulaire.
- La [procédure de recette CRM](integration-crm/README.md) décrit le classement de l’adresse et du numéro de carte dans Campus et ses tests locaux. Ce classement demande un changement distinct dans le CRM.

Les réponses HTTP en erreur et les réponses inconnues déclenchent une nouvelle tentative. Le mécanisme prévu espace les tentatives de 1 minute à 6 heures, avec un maximum de 8 avant échec. La file reprend les réservations expirées. L’administration permet de consulter les demandes et de relancer celles en échec.

## Contrôles de recette avant activation

1. Vérifier les déclencheurs, les fonctions SQL de la file et le déploiement de la version de `push-crm-leads` contenant les corrections. Le réglage attendu de `CRM_LEADS_ENDPOINT` correspond exactement à `CRM_ENDPOINT` dans `supabase/functions/_shared/crmLeads.ts`. Un autre hôte, un paramètre supplémentaire ou un jeton `CRM_LEADS_TOKEN` absent empêchent l’envoi. Le jeton doit correspondre au site côté Campus et rester côté serveur.
2. Tester en local avec un transport simulé et des données fictives. En l’absence de configuration valide, la fonction répond 503 sans réserver de ligne. Pour la recette de bout en bout, vérifier au préalable que l’instance serveur et le destinataire sont tous deux isolés des services réels. Ne pas assouplir la validation de l’URL. Un envoi manuel depuis l’administration traite un lot entier.
3. Vérifier l’authentification du planificateur existant et sa fréquence avant toute modification. Le scénario initial prévoyait un passage toutes les 5 minutes, avec `CRM_PUSH_CRON_TOKEN` d’au moins 32 caractères dans `x-cron-token`. La fonction accepte aussi le mécanisme de planification de la plateforme. Éviter les tâches en double.
4. La reprise de demandes historiques nécessite une décision explicite et un traitement séparé.

# Adresse et carte professionnelle dans T3P Campus

**Recette v2, sans déploiement.** Le format du message reste en version 1. La migration d’ingestion v2 et son test sont propres à T3P Campus. Les deux scripts SQL de ce dossier sont des archives de la première recette. Ne pas les appliquer. Ils ajoutaient une écriture et ne contrôlaient pas assez l’identité lorsque plusieurs personnes utilisaient le même téléphone.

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

Le CRM reconnaît le bloc complet en fin de message pour les demandes de place admissibles. Les coordonnées sont classées lors de la création de la fiche, sans seconde écriture. Les zéros initiaux sont conservés. Le bloc reste dans l’événement d’origine et n’est pas recopié dans les notes ou l’historique.

Pour une préinscription, le rattachement à une fiche existante exige la concordance du nom, du prénom, du courriel et du téléphone dans le centre concerné. Une divergence ou une ambiguïté place la demande en vérification. Une nouvelle demande de la même personne conserve la fiche existante. Si un rappel a précédé l’inscription, un opérateur doit consulter l’événement pour compléter la fiche. Un bloc incomplet ne remplit aucun des champs du dossier. Les anciennes demandes ne sont pas retraitées.

## Contrôle sur une copie de recette

1. Partir d’une base CRM isolée, sans client réel, tâche planifiée ni connecteur sortant. Comparer le schéma au récepteur de référence `77ecdbc6586c` et à la fonction d’ingestion de la migration `0005`. Garder une copie de référence. Utiliser uniquement la migration v2 du CRM, qui retire le déclencheur du prototype s’il existe.
2. Exécuter le test CRM v2 sur un centre fictif. Vérifier les huit parcours, les rapprochements d’identité et les droits des rôles. Contrôler séparément un apprenant existant, un bloc incomplet et deux centres partageant un téléphone ou une adresse électronique.
3. Vérifier la file depuis le site, notamment après changement du planning, perte de la réponse et rejeu. Les demandes marquées « NE PAS TRAITER » peuvent être écartées sans créer de fiche. Ne jamais retirer cette mention pour tester sur des services réels.
4. Si nécessaire, revenir à la copie de référence. Supprimer le seul déclencheur v1 ne restaure pas l’ancienne fonction.

## Portée de la vérification

Le banc local utilise les formulaires compilés du site, le code d’expédition, le validateur CRM et l’ingestion PostgreSQL avec des transports simulés. Les tables annexes sont réduites aux colonnes nécessaires. La configuration distante, les automatisations annexes et l’affichage dans une instance déployée restent à confirmer avant activation.

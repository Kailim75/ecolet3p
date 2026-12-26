# Contacter l’École T3P

Ce brouillon du 25 décembre 2026 prend la suite de la [présentation de l’école, n° 51](https://github.com/Kailim75/ecolet3p/pull/51). Il concerne `/contact` et les liens qui mènent au devis. Les captures montrent la version d’essai, avec les envois désactivés.

| Parcours | Mobile, 390 × 844 | Ordinateur, 1 440 × 900 |
|---|---|---|
| Page avant modification | [Voir](avant-mobile.jpg) | [Voir](avant-ordinateur.jpg) |
| Premier écran avec accueil et horaires | [Voir](apres-mobile.jpg) | [Voir](apres-ordinateur.jpg) |
| Choix de la formation et coordonnées | [Voir](apres-mobile-formulaire.jpg) | [Voir](apres-ordinateur-formulaire.jpg) |
| Devis de pratique prérempli pour le VTC | [Voir](apres-mobile-devis-detail.jpg) | [Voir](apres-ordinateur-devis.jpg) |
| Champs à corriger | [Voir](apres-mobile-erreurs.jpg) | [Voir](apres-ordinateur-erreurs.jpg) |
| Confirmation d’essai | [Voir](apres-mobile-confirmation.jpg) | [Voir](apres-ordinateur-confirmation.jpg) |
| Demande de rappel | [Voir](apres-mobile-rappel.jpg) | [Voir](apres-ordinateur-rappel.jpg) |
| Demande de visite | [Voir](apres-mobile-visite.jpg) | [Voir](apres-ordinateur-visite.jpg) |

## Ce qui change pour le candidat

Le premier écran regroupe le téléphone, les horaires, WhatsApp et le bouton « Écrire à l’école ». La photo montre le véritable accueil de Montrouge. Le lien d’itinéraire ouvre Google Maps à la demande. Les coordonnées restent lisibles si JavaScript est désactivé.

Le visiteur peut écrire sans avoir choisi sa formation ou sélectionner l’un des huit motifs. Dans le parcours en ligne, la demande de devis indique le métier choisi et concerne la conduite et le véhicule du premier passage. Le message reste modifiable. Changer de demande conserve les coordonnées et le texte rédigé par le visiteur. Une fois la demande confirmée, une nouvelle demande repart de zéro.

Le formulaire signale les erreurs près des champs et place le curseur sur la première correction. La barre mobile reste masquée pendant la saisie et l’appui sur « Envoyer ». Le rappel et la visite utilisent les formulaires communs de l’école. Une visite reste à confirmer par l’équipe.

## Contrôles sur la branche

- Navigation dans Chromium depuis un lien direct et depuis le site, au clavier, à la souris et avec le toucher simulé. Contrôle du menu, des liens, des ancres, du planning et des retours vers les pages de formation.
- Essais de coordonnées incomplètes, téléphone et e-mail invalides, consentement, changement de projet, devis pour chaque métier, choix d’un créneau, abandon et reprise, remise à zéro après confirmation.
- Tests avec réponses simulées pour un délai, une panne, une tentative répétée, un doublon et une notification indisponible. Une reprise à contenu identique réutilise le même identifiant. La mesure de conversion intervient après l’enregistrement réussi, selon les préférences et exclusions existantes. Le clic sur l’adresse e-mail reste distinct d’une demande envoyée.
- Les données de campagne autorisées passent dans les liens internes. Les champs libres de l’URL sont exclus du chemin de page transmis par le site à la mesure d’audience. Aucun nouveau traceur.

Les 2 112 contrôles de parcours et d’affichage passent sur 15 formats de 320 × 568 à 1 920 × 1 080. Les 12 analyses automatisées avec axe ne détectent aucune violation sur les écrans vérifiés. Les 114 requêtes d’écriture et de notification ont toutes été interceptées en local.

La compilation génère 114 pages. Les 931 tests du projet passent, ainsi que TypeScript et ESLint sur les fichiers concernés.

## Performance mobile

Le [journal GitHub Actions](https://github.com/Kailim75/ecolet3p/actions/runs/51802410202) conserve les essais dans leur ordre d’exécution. Le [script de mesure](https://github.com/Kailim75/ecolet3p/blob/b9cd81d634884a4aa67e7889d48d93ed5ddc4b01/.github/mesure/froid.mjs) impose 90/100 à chaque premier chargement, sans écarter de résultat. Il contrôle aussi le titre, la photo, le menu actif, les cinq champs obligatoires, le bouton d’envoi, la visite et le contenu du devis.

| Arrivée | 5 scores consécutifs sur 100 | Affichage du contenu principal (LCP) | Blocage maximal (TBT) | Accessibilité Lighthouse |
|---|---|---|---|---|
| Contact, machine 1 | 100 · 100 · 100 · 100 · 100 | 1,727 à 1,732 s | 0 ms | 100/100 |
| Contact, machine 2 | 100 · 100 · 100 · 100 · 100 | 1,728 à 1,732 s | 0 ms | 100/100 |
| Devis Taxi, machine 3 | 97 · 100 · 100 · 97 · 100 | 1,728 à 2,596 s | 0 ms | 100/100 |

Le poids transféré est de 209,0 ko par ouverture. Le décalage visuel cumulé (CLS) maximal est de 0,041.

Les mesures utilisent le profil mobile par défaut de Lighthouse 13.9.1. Chaque essai ouvre Chrome avec un profil neuf. Les trois machines servent la compilation localement avec compression gzip et des paramètres de connexion fictifs. L’aperçu conserve la consigne `noindex,nofollow`, seul point d’échec du contrôle de référencement local (69/100). La page conserve l’adresse canonique `https://ecolet3p.fr/contact`.

## Limites et mise en ligne

Ces mesures de laboratoire excluent la latence de l’hébergement réel, les balises tierces chargées après consentement et les différences entre appareils. Aucun essai sur iPhone ou Android physique. Les tests interceptent les écritures et les communications extérieures. Ils ne valident pas la réception d’un e-mail, d’un dossier CRM ou d’une conversion réelle.

La correction des prénoms composés et des libellés « Passerelle » et « Mobilité Taxi » est incluse dans le code partagé de transmission au CRM. Sa mise en service demandera de déployer la fonction `push-crm-leads` avec cette version. Aucune modification du schéma de base. Le brouillon et les mesures n’effectuent aucune fusion ni aucun déploiement.

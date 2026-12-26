# L’École T3P à Montrouge

Brouillon du 25 décembre 2026 pour la page `/a-propos`. Il prend la suite de la [demande n° 50](https://github.com/Kailim75/ecolet3p/pull/50). Le site en ligne reste inchangé.

| Écran | Mobile, 390 × 844 | Ordinateur, 1 440 × 900 |
|---|---|---|
| Ancienne présentation | [Voir](avant-mobile.jpg) | [Voir](avant-ordinateur.jpg) |
| Nouvelle présentation | [Voir](apres-mobile.jpg) | [Voir](apres-ordinateur.jpg) |
| Les salles et les promotions | [Voir](apres-mobile-photos.jpg) | [Voir](apres-ordinateur-photos.jpg) |
| Identité et agréments | [Voir](apres-mobile-agrements.jpg) | [Voir](apres-ordinateur-agrements.jpg) |
| Demande de visite | [Voir](apres-mobile-visite.jpg) | [Voir](apres-ordinateur-visite.jpg) |

## Ce qu’un candidat peut vérifier

L’école présente Karim Kati et son rôle dans le choix des horaires et la préparation du dossier d’examen. Des situations de conduite, d’accueil du client et de gestion illustrent le travail des formateurs. Les neuf photos proviennent du centre. Le nom de Drop Academy sur les anciennes photos correspond à la société qui exploite l’école.

L’[Annuaire des Entreprises](https://annuaire-entreprises.data.gouv.fr/etablissement/94856480200023) identifie l’établissement sous le SIRET 948 564 802 00023 au 3 rue Corneille, 92120 Montrouge. Les listes de la préfecture ont été vérifiées le 25 décembre 2026.

| Activité | N° | Fin de validité | Liste préfectorale |
|---|---|---|---|
| VTC | 23/005 | 12 juin 2028 | [7 décembre 2026, page 2](https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20VTC%2007%2012%202026.pdf#page=2) |
| Taxi parisien | 23/005 | 12 juin 2028 | [7 décembre 2026, page 1](https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20parisiens%2007%2012%202026.pdf#page=1) |
| Taxi communal | 23/005 | 12 juin 2028 | [7 décembre 2026, page 1](https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20communaux%2007%2012%202026.pdf#page=1) |
| Moto-taxi (VMDTR) | 23/006 | 17 octobre 2028 | [15 avril 2026, page 1](https://www.hauts-de-seine.gouv.fr/sites/default/files/contenu/telechargement/28610/197607/file/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20VMDTR%2015%2004%202025.pdf) |

Le millésime de la liste VMDTR vient de la date imprimée dans le document. Son adresse contient encore 2025. Les coordonnées de contact actuelles de l’école sont conservées.

La note et le nombre d’avis proviennent du [relevé partagé](../../src/data/avisGoogle.json) du 18 septembre 2026. La date reste visible et le lien donne accès aux avis sur Google. Aucun taux de réussite ni volume de stagiaires sans bilan vérifiable n’a été ajouté.

## Vérification des parcours

- Accès direct et navigation depuis le site, liens de section sous le bandeau fixe, accès aux trois premières cartes et au planning, retour à la présentation. Le menu partagé reste ouvert au premier clic après survol. Échap le ferme et rend le focus au bouton.
- Navigation au clavier dans la galerie, ouverture des neuf photos, retour au lien d’origine. Les vignettes se chargent à l’approche de la section. Seule la photo choisie s’ouvre en grand.
- Demande de visite avec choix du jour et de l’heure, demande de rappel avec ou sans préférence, validation des coordonnées, changement de créneau et confirmation. Le rendez-vous reste à confirmer par l’école.
- Le serveur d’essai intercepte les écritures. Les tests simulent une panne, une reprise, une double validation et un doublon. Aucune inscription, conversion Google Ads, prise de rendez-vous ou communication réelle.
- Les 1 129 vérifications sur 15 formats de 320 × 568 à 1 920 × 1 080 passent dans Chromium, en émulation mobile et sur ordinateur. Dix audits automatisés avec axe sur la page, les formulaires et la galerie ne signalent aucune violation. Contrôle du contenu disponible sans JavaScript, des liens vers les documents, des préférences de cookies, de la présence du téléphone et des destinations WhatsApp et itinéraire. Les essais ne couvrent pas Safari sur iPhone physique.

## Contrôles techniques

La compilation génère 114 pages. Les 926 tests du projet passent. Les 42 contrôles supplémentaires de navigation vers la page de l’école et de retour depuis sept fiches passent également. TypeScript et ESLint passent sur les fichiers concernés. Les tests de navigation sont réalisés en local, avec les cookies analytiques et marketing désactivés pour les captures. Les scénarios de mesure publicitaire utilisent une simulation isolée.

## Performance mobile

Le [journal des mesures sur GitHub Actions](https://github.com/Kailim75/ecolet3p/actions/runs/51800539951) présente les dix chargements de la version testée sur deux machines. Le [script de contrôle](https://github.com/Kailim75/ecolet3p/blob/09658a7c0a76779940429c82cab29fa70d097c37/.github/mesure/froid.mjs) impose un minimum de 90/100 à chaque essai, premier chargement compris. Il vérifie aussi le titre, la photo principale, le menu actif, les deux accès à la visite, les neuf liens de la galerie et les quatre PDF préfectoraux.

| Machine | Performance mobile sur 5 chargements | Affichage du contenu principal | Temps de blocage maximal | Accessibilité automatisée |
|---|---|---|---|---|
| 1 | 100 · 100 · 100 · 100 · 100 | 1,502 à 1,503 s | 0 ms | 100/100 |
| 2 | 100 · 100 · 100 · 100 · 100 | 1,502 à 1,505 s | 0 ms | 100/100 |

Lighthouse 13.9.1 avec son profil mobile par défaut, Chrome et un profil neuf à chaque ouverture. Les fichiers compilés sont servis localement avec compression gzip. Le poids transféré est de 167,7 ko par chargement. Le décalage visuel cumulé (CLS) reste à 0,004.

Le contrôle du référencement donne 69/100. Le seul point bloquant observé en local est la consigne `noindex,nofollow` de l’aperçu, conservée volontairement. L’adresse canonique reste `https://ecolet3p.fr/a-propos`.

Ces scores de laboratoire ne préjugent pas des temps de réponse de l’hébergement, des téléphones physiques ou du réseau des visiteurs. La branche de contrôle est distincte du brouillon et ne déploie rien.

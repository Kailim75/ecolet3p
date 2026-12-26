# Les parcours publics de l’École T3P

**Brouillon du 25 décembre 2026, basé sur le [catalogue nº 54](https://github.com/Kailim75/ecolet3p/pull/54).** Aucune fusion avec la branche de production et aucun déploiement.

La refonte couvre les 100 pages publiques restantes et la page d’erreur. Les 21 fiches et rubriques des précédents brouillons sont également incluses dans les contrôles. Les espaces d’administration, les connexions administrateur et les outils internes de création de logo restent hors périmètre.

## Ce qui change pour les élèves

- Dès l’accueil, le choix du métier, de l’objectif et de l’horaire accompagne l’élève vers les bonnes dates. Les prix en salle et à distance précisent ce qui est inclus pour la conduite.
- Le planning, les cours du soir, les deux parcours de renouvellement et les cinq services complémentaires reprennent les choix et les tarifs du catalogue. Une demande et un paiement sont des actions distinctes.
- L’annuaire, les 33 pages de ville, Montrouge et les 24 pages par métier et département renvoient vers le centre et les formations correspondantes. Le blog donne accès à 17 articles, avec recherche et filtre.
- Le calendrier, les résultats, la préparation de la carte, le paiement et les simulateurs partagent le même menu. Les outils interactifs les plus lourds ne se chargent que lorsqu’ils sont ouverts.
- Les guides web et imprimable utilisent le même programme. Ils distinguent les cinq matières communes et les deux spécialités de chacun des trois métiers. Les documents longs ont un sommaire. L’espace de désinscription et la page d’erreur conservent une issue vers le site.

**Avant publication** — Les pages commerciales indiquent « Conduite et véhicule d’examen inclus » pour la formation initiale en salle. L’article 4 des [CGV](../../src/pages/CGV.tsx) conserve la précision « deux heures de conduite » du contrat antérieur. Confirmer que cette durée est toujours contractuelle. La refonte visuelle ne vaut pas révision des clauses, du calendrier CMA ou des informations réglementaires des articles datés.

## Aperçus

Les captures utilisent un planning d’essai. Les dates, disponibilités et exemples du parcours élève ne constituent pas une offre de place.

| Page | 390 × 844 | 1 440 × 900 |
|---|---|---|
| Accueil | [Mobile](01-accueil-mobile.jpg) | [Ordinateur](01-accueil-ordinateur.jpg) |
| Renouvellement | [Mobile](02-renouvellement-mobile.jpg) | [Ordinateur](02-renouvellement-ordinateur.jpg) |
| Stage de récupération de points | [Mobile](03-points-mobile.jpg) | [Ordinateur](03-points-ordinateur.jpg) |
| Accessibilité PMR | [Mobile](04-pmr-mobile.jpg) | [Ordinateur](04-pmr-ordinateur.jpg) |
| Aide administrative | [Mobile](05-administration-mobile.jpg) | [Ordinateur](05-administration-ordinateur.jpg) |
| Cours du soir | [Mobile](06-soiree-mobile.jpg) | [Ordinateur](06-soiree-ordinateur.jpg) |
| Paiement | [Mobile](07-paiement-mobile.jpg) | [Ordinateur](07-paiement-ordinateur.jpg) |
| Calendrier des examens | [Mobile](08-examens-mobile.jpg) | [Ordinateur](08-examens-ordinateur.jpg) |
| Simulateur de revenus | [Mobile](09-simulateur-mobile.jpg) | [Ordinateur](09-simulateur-ordinateur.jpg) |
| Guide de formation | [Mobile](10-guide-mobile.jpg) | [Ordinateur](10-guide-ordinateur.jpg) |
| Centre de Montrouge | [Mobile](11-montrouge-mobile.jpg) | [Ordinateur](11-montrouge-ordinateur.jpg) |
| Annuaire des villes | [Mobile](12-villes-mobile.jpg) | [Ordinateur](12-villes-ordinateur.jpg) |
| Conflans-Sainte-Honorine | [Mobile](13-ville-mobile.jpg) | [Ordinateur](13-ville-ordinateur.jpg) |
| Taxi dans le 92 | [Mobile](14-departement-mobile.jpg) | [Ordinateur](14-departement-ordinateur.jpg) |
| Blog | [Mobile](15-blog-mobile.jpg) | [Ordinateur](15-blog-ordinateur.jpg) |
| Article sur le T3P | [Mobile](16-article-mobile.jpg) | [Ordinateur](16-article-ordinateur.jpg) |
| Indicateurs de l’école | [Mobile](17-indicateurs-mobile.jpg) | [Ordinateur](17-indicateurs-ordinateur.jpg) |
| Espace examen | [Mobile](18-resultats-mobile.jpg) | [Ordinateur](18-resultats-ordinateur.jpg) |
| Carte professionnelle | [Mobile](19-carte-mobile.jpg) | [Ordinateur](19-carte-ordinateur.jpg) |
| Conditions générales de vente | [Mobile](20-cgv-mobile.jpg) | [Ordinateur](20-cgv-ordinateur.jpg) |

![Accueil de l’école sur ordinateur](01-accueil-ordinateur.jpg)

## Recette des parcours

Les contrôles ont été réalisés sur une compilation de production servie localement, avec Chromium en mode ordinateur ou en émulation tactile. Les appels métier sont interceptés ou simulés. Aucune inscription, désinscription, opération bancaire, conversion publicitaire ou notification réelle.

- **Accès direct** — 132 adresses par format, dont huit anciennes adresses et trois cas d’erreur. Les 100 pages retravaillées contiennent 12 809 liens relevés par format, pour 598 destinations internes distinctes avec leurs ancres. Les deux liens qui ouvrent directement une fenêtre de visite ou de rappel sont testés séparément. La vérification des liens ne confirme pas la disponibilité des sites tiers.
- **Affichage** — 20 pages représentatives sur 15 formats de 320 à 1 920 pixels de large, y compris paysage et tablette. Contrôle du défilement, des titres, des barres fixes et des zones tactiles. 48 analyses automatiques avec axe, dont huit sur les outils ouverts.
- **Navigation et contacts** — Menu au clavier, fermeture par Échap, retour du focus, rappel, visite, avis, retour arrière, impression, paramètres de campagne et préférences de cookies. La refonte conserve les règles de consentement et de prévention du double envoi.
- **Demandes et outils** — Choix de la formation, horaires, formulaires, simulation en quatre fois, recherche de ville, filtres du blog, lettre d’information et calendrier des examens. Vérification du dossier fictif, de l’effacement des champs, de la séparation des listes Taxi et VTC sur l’appareil, des curseurs et des résultats des simulateurs.

Sur la version finale, **6 055 contrôles de parcours et d’affichage** sont réussis. Une passe ciblée de 155 contrôles sur l’accueil, en partie commune à cette série, confirme aussi le retour du focus et les liens du pied de page. La compilation génère 122 pages. Les 1 035 tests du projet et le contrôle TypeScript passent. ESLint ne relève aucune erreur sur les fichiers modifiés et conserve un avertissement de développement lié à Fast Refresh dans SimulatorLevel1.

## Performance mobile

Les 610 chargements satisfont le seuil de 90/100. Chaque ligne inclut les cinq ouvertures successives de la page, y compris la première. La médiane donne une valeur centrale. Le minimum indique la note la plus basse réellement mesurée.

| Périmètre | Minimum / 100 | Médiane / 100 | LCP médian (s) | TBT maximal (ms) | CLS maximal | Transfert maximal (ko) |
|---|---:|---:|---:|---:|---:|---:|
| Accueil | 98 | 98 | 2,48 | 28 | 0,001 | 640 |
| 100 pages traitées et page 404 | 98 | 100 | 1,05 | 37 | 0,014 | 640 |
| 21 pages précédemment validées | 100 | 100 | 1,50 | 30 | 0,004 | 268 |
| Ensemble | 98 | 100 | 1,05 | 37 | 0,014 | 640 |

Le LCP mesure l’apparition du contenu principal. Le TBT mesure la durée de blocage cumulée. Le CLS mesure les décalages de mise en page. Les transferts sont les octets reçus, compression comprise.

Le serveur de test sert les fichiers compilés sur une boucle locale avec compression gzip et six sessions fictives. Chaque ouverture utilise un nouveau Chrome et un profil sans cache. La période de démarrage à vide du navigateur précède toute requête vers le site. Lighthouse 13.9.1 utilise son profil mobile standard. Chaque essai vérifie également l’adresse attendue, le titre principal unique, le contenu, le menu, le pied de page, l’absence d’erreur JavaScript et de débordement horizontal.

Les essais préliminaires ont révélé un refus de la racine par le serveur local de mesure. Le contrôleur a été corrigé pour servir l’accueil. Les résultats ci-dessous concernent la passe complète après correction. Les scripts de mesure restent sur une branche de contrôle distincte du brouillon.

[Journaux des 20 lots](https://github.com/Kailim75/ecolet3p/actions/runs/51810625157) · [Script de la mesure](https://github.com/Kailim75/ecolet3p/blob/3eb93e77e007fc737eddb40598a9be81b3273557/.github/mesure/froid.mjs) · [Détail des 610 ouvertures](mesures.csv)

Le score de laboratoire ne prédit pas la vitesse de l’hébergement, du planning réel ou des services tiers après consentement. Les contrôles portent sur le premier écran et le chargement à froid. Ils n’incluent ni un test sur téléphone physique ni une vérification sous Safari. Les tests fonctionnels des outils ouverts sont distincts des mesures de vitesse.

### Les 100 pages harmonisées et la page d’erreur

| Adresse | 5 notes sur 100 | Mini | LCP max. (ms) | TBT max. (ms) | Poids max. (ko) |
|---|---|---:|---:|---:|---:|
| `/` | 98 · 100 · 98 · 98 · 98 | 98 | 2480 | 28 | 640 |
| `/formations/renouvellement` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 122 |
| `/stage-recuperation-points` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 123 |
| `/renouvellement-carte-professionnelle` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 122 |
| `/formation-accessibilite-pmr` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 123 |
| `/accompagnement-gestion-activite` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 123 |
| `/aide-administrative-creation-entreprise` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 123 |
| `/formations/anglais-professionnel` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 123 |
| `/formations/formule-soiree` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 122 |
| `/paiement` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 183 |
| `/calendrier-examens` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 124 |
| `/audit-rentabilite` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 122 |
| `/audit-rentabilite-chauffeur` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 122 |
| `/guide-formation` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/formations/montrouge` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 154 |
| `/formations/villes` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 125 |
| `/blog` | 99 · 99 · 99 · 99 · 99 | 99 | 2262 | 0 | 317 |
| `/mentions-legales` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 124 |
| `/politique-de-confidentialite` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 125 |
| `/formations/bagneux` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/malakoff` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/vanves` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/chatillon` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/issy-les-moulineaux` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 125 |
| `/formations/clamart` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/antony` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/boulogne-billancourt` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 125 |
| `/formations/paris-14` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 125 |
| `/formations/longjumeau` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/la-courneuve` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/conflans-sainte-honorine` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 126 |
| `/formations/sceaux` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/formations/creteil` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/villejuif` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/gentilly` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 125 |
| `/formations/ivry-sur-seine` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/vitry-sur-seine` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/le-kremlin-bicetre` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/arcueil` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/cachan` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 125 |
| `/formations/fontenay-aux-roses` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/meudon` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/paris-13` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 125 |
| `/formations/paris-15` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/bourg-la-reine` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/le-plessis-robinson` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/nanterre` | 100 · 100 · 100 · 100 · 100 | 100 | 1078 | 0 | 125 |
| `/formations/colombes` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 125 |
| `/formations/vincennes` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/l-hay-les-roses` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 125 |
| `/formations/chevilly-larue` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 125 |
| `/formations/massy` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 125 |
| `/blog/vtc-taxi-vmdtr-2026-quel-metier-choisir` | 99 · 99 · 99 · 99 · 99 | 99 | 1956 | 37 | 168 |
| `/blog/comment-devenir-chauffeur-vtc-2026` | 99 · 99 · 99 · 99 · 99 | 99 | 2036 | 0 | 174 |
| `/blog/comment-devenir-chauffeur-taxi-2026` | 99 · 99 · 99 · 99 · 99 | 99 | 1883 | 13 | 159 |
| `/blog/formation-vmdtr-2026-devenir-conducteur-moto-taxi` | 99 · 99 · 99 · 99 · 99 | 99 | 1962 | 21 | 171 |
| `/blog/qu-est-ce-que-le-t3p` | 100 · 100 · 100 · 100 · 100 | 100 | 1881 | 0 | 176 |
| `/blog/prix-formation-taxi-2026` | 100 · 100 · 100 · 100 · 100 | 100 | 1808 | 0 | 167 |
| `/blog/quel-statut-juridique-chauffeur-vtc-taxi-2026` | 99 · 99 · 99 · 99 · 99 | 99 | 1907 | 0 | 153 |
| `/blog/maitrise-numerique-ia-chauffeur-vtc-taxi` | 99 · 99 · 99 · 99 · 99 | 99 | 1881 | 0 | 158 |
| `/blog/anglais-chauffeur-vtc-taxi-clientele-internationale` | 99 · 99 · 99 · 99 · 99 | 99 | 1879 | 0 | 147 |
| `/blog/renouvellement-carte-professionnelle-vtc-taxi-2026` | 100 · 100 · 100 · 100 · 100 | 100 | 1802 | 0 | 159 |
| `/blog/formation-continue-renouvellement-carte-professionnelle` | 100 · 100 · 100 · 100 · 100 | 100 | 1660 | 0 | 141 |
| `/blog/etapes-obtenir-carte-professionnelle-vtc` | 100 · 100 · 100 · 100 · 100 | 100 | 1655 | 0 | 140 |
| `/blog/facilites-paiement-formation-taxi-vtc` | 100 · 100 · 100 · 100 · 100 | 100 | 1730 | 0 | 193 |
| `/blog/formation-vmdtr-moto-taxi-scooter` | 100 · 100 · 100 · 100 · 100 | 100 | 1658 | 0 | 149 |
| `/blog/vtc-ou-taxi-quelle-formation-choisir` | 100 · 100 · 100 · 100 · 100 | 100 | 1808 | 0 | 156 |
| `/blog/formation-taxi-carte-professionnelle-t3p` | 100 · 100 · 100 · 100 · 100 | 100 | 1655 | 0 | 151 |
| `/blog/devenir-chauffeur-vtc-guide-complet-2025` | 100 · 100 · 100 · 100 · 100 | 100 | 1657 | 0 | 144 |
| `/formations/vtc/75` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 124 |
| `/formations/vtc/77` | 100 · 100 · 100 · 100 · 100 | 100 | 1078 | 0 | 124 |
| `/formations/vtc/78` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/vtc/91` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/vtc/92` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 124 |
| `/formations/vtc/93` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/formations/vtc/94` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/formations/vtc/95` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/taxi/75` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 124 |
| `/formations/taxi/77` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/taxi/78` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/taxi/91` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 124 |
| `/formations/taxi/92` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 124 |
| `/formations/taxi/93` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 124 |
| `/formations/taxi/94` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 124 |
| `/formations/taxi/95` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/formations/vmdtr/75` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 124 |
| `/formations/vmdtr/77` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/vmdtr/78` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/vmdtr/91` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/vmdtr/92` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/formations/vmdtr/93` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/formations/vmdtr/94` | 100 · 100 · 100 · 100 · 100 | 100 | 1055 | 0 | 124 |
| `/formations/vmdtr/95` | 100 · 100 · 100 · 100 · 100 | 100 | 1054 | 0 | 124 |
| `/cgv` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 126 |
| `/reglement-interieur` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/nos-chiffres` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 123 |
| `/guide-formation/pdf` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 124 |
| `/resultats` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 122 |
| `/ma-carte-professionnelle` | 100 · 100 · 100 · 100 · 100 | 100 | 1056 | 0 | 122 |
| `/unsubscribe` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 122 |
| `/404` | 100 · 100 · 100 · 100 · 100 | 100 | 1053 | 0 | 122 |

### Les 21 autres pages vérifiées

| Adresse | 5 notes sur 100 | Mini | LCP max. (ms) | TBT max. (ms) | Poids max. (ko) |
|---|---|---:|---:|---:|---:|
| `/contact` | 100 · 100 · 100 · 100 · 100 | 100 | 1728 | 0 | 211 |
| `/formations` | 100 · 100 · 100 · 100 · 100 | 100 | 903 | 0 | 127 |
| `/a-propos` | 100 · 100 · 100 · 100 · 100 | 100 | 1502 | 0 | 169 |
| `/preparation-examen-en-ligne` | 100 · 100 · 100 · 100 · 100 | 100 | 1052 | 0 | 114 |
| `/passerelle-vtc-taxi` | 100 · 100 · 100 · 100 · 100 | 100 | 1503 | 22 | 263 |
| `/formations/vtc` | 100 · 100 · 100 · 100 · 100 | 100 | 1505 | 26 | 268 |
| `/formations/continue-taxi` | 100 · 100 · 100 · 100 · 100 | 100 | 1503 | 0 | 149 |
| `/formations/continue-vmdtr` | 100 · 100 · 100 · 100 · 100 | 100 | 1503 | 0 | 149 |
| `/formations/continue-vtc` | 100 · 100 · 100 · 100 · 100 | 100 | 1503 | 0 | 149 |
| `/formations/vmdtr` | 100 · 100 · 100 · 100 · 100 | 100 | 1507 | 30 | 268 |
| `/formations/taxi` | 100 · 100 · 100 · 100 · 100 | 100 | 1506 | 10 | 268 |
| `/formations/mobilite` | 100 · 100 · 100 · 100 · 100 | 100 | 1504 | 0 | 144 |
| `/formations/mobilite/92` | 100 · 100 · 100 · 100 · 100 | 100 | 1503 | 0 | 149 |
| `/formations/mobilite/75` | 100 · 100 · 100 · 100 · 100 | 100 | 1504 | 0 | 149 |
| `/services/location-vehicule-examen` | 100 · 100 · 100 · 100 · 100 | 100 | 1504 | 0 | 133 |
| `/services/location-vehicule-examen/vtc` | 100 · 100 · 100 · 100 · 100 | 100 | 1506 | 0 | 135 |
| `/services/location-vehicule-examen/vmdtr` | 100 · 100 · 100 · 100 · 100 | 100 | 1577 | 0 | 140 |
| `/services/location-vehicule-examen/taxi` | 100 · 100 · 100 · 100 · 100 | 100 | 1203 | 0 | 124 |
| `/passerelles/vtc` | 100 · 100 · 100 · 100 · 100 | 100 | 1502 | 0 | 150 |
| `/passerelles/vmdtr` | 100 · 100 · 100 · 100 · 100 | 100 | 1503 | 0 | 151 |
| `/passerelles/taxi` | 100 · 100 · 100 · 100 · 100 | 100 | 1501 | 0 | 150 |

# Mesures mobiles du 24 décembre 2026

Lighthouse 13.9.1 dans Chromium 158, après compilation de production. Serveur local avec compression gzip, navigateur neuf pour chaque essai, profil mobile par défaut (412 × 823 px, ralentissement CPU × 4, latence simulée de 150 ms). Planning simulé localement, sans appel au CRM, à Alma ou aux outils de mesure. Le premier écran et les dates sont vérifiés après chargement.

## Médianes de cinq chargements par fiche

| Formation | Performance mobile | Accessibilité | Affichage principal | Poids transféré |
|---|---:|---:|---:|---:|
| VTC | 93/100 | 100/100 | 1,44 s | 337 ko |
| Taxi | 79/100 | 100/100 | 1,44 s | 337 ko |
| Moto-taxi | 92/100 | 100/100 | 1,44 s | 337 ko |

## Détail des mesures finales

| Série | Essai | Performance | Accessibilité | SEO | Affichage principal (s) | Blocage (ms) | Décalage visuel | Transfert (ko) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| VTC | 1 | 71 | 100 | 69 | 1.44 | 3412 | 0.022 | 337 |
| VTC | 2 | 98 | 100 | 69 | 1.57 | 152 | 0.004 | 337 |
| VTC | 3 | 100 | 100 | 69 | 1.43 | 58 | 0.022 | 337 |
| VTC | 4 | 93 | 100 | 69 | 1.43 | 316 | 0.022 | 337 |
| VTC | 5 | 85 | 100 | 69 | 1.44 | 607 | 0.004 | 337 |
| Taxi | 1 | 74 | 100 | 69 | 1.44 | 1614 | 0.022 | 337 |
| Taxi | 2 | 99 | 100 | 69 | 1.44 | 136 | 0.022 | 337 |
| Taxi | 3 | 100 | 100 | 69 | 1.43 | 40 | 0.022 | 337 |
| Taxi | 4 | 71 | 100 | 69 | 1.45 | 2471 | 0.004 | 337 |
| Taxi | 5 | 79 | 100 | 69 | 1.44 | 899 | 0.018 | 337 |
| Moto-taxi | 1 | 92 | 100 | 69 | 1.45 | 345 | 0.004 | 337 |
| Moto-taxi | 2 | 86 | 100 | 69 | 1.44 | 551 | 0 | 337 |
| Moto-taxi | 3 | 92 | 100 | 69 | 1.44 | 359 | 0.018 | 337 |
| Moto-taxi | 4 | 100 | 100 | 69 | 1.43 | 62 | 0.022 | 337 |
| Moto-taxi | 5 | 88 | 100 | 69 | 1.45 | 486 | 0.004 | 337 |

Le score retenu est la médiane des chargements. Le temps de blocage varie avec la charge de la machine. Un résultat médian supérieur à 90 ne garantit pas chaque visite. L'aperçu privé conserve la directive `noindex`, qui pénalise le score SEO. Refaire les mesures sur un hébergement de recette capable de servir le fichier HTML propre à chaque URL, puis sur téléphone réel avant de décider de publier.

## Variabilité et séries intermédiaires

La mesure du pilote avant et après optimisation est conservée [dans le premier lot](../renouvellement-vtc/performance.md). Les mesures locales ne sont ni des données de visiteurs ni un test PageSpeed du site public. Les mêmes versions ont obtenu des notes très différentes selon la disponibilité du processeur. Il est donc plus utile de suivre le poids transféré et le temps d’affichage avec la note.

| Version de travail | VTC | Taxi | Moto-taxi |
|---|---|---|---|
| Première version commune | 88, 99, 74 | 85, 100, 82 | 69, 79, 81 |
| Chargement du client à la demande | 99, 75, 79 | 79, 90, 85 | 100, 84, 96 |
| Préchargement du client, essai sur deux cœurs | 75, 89, 90 | 72, 76, 99 | 88, 95, 95 |

Le contre-essai du pilote initial sur les deux mêmes cœurs a obtenu 97, 95, 74. Les mesures finales reprennent le profil mobile habituel sans contrainte de processeur supplémentaire. Elles incluent également le chargement parallèle des polices locales.

Les sessions présentées pendant les mesures sont des exemples techniques isolés. Aucune date ni capacité n’est ajoutée au code des fiches. Le contrôle SEO complémentaire reproduit le nom de domaine public localement, sans mise en ligne. L’outil ne parvient pas à récupérer le fichier robots.txt dans cette simulation.

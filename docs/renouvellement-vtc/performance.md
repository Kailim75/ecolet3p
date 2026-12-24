# Mesures mobiles du 24 décembre 2026

Lighthouse 13.9.1 dans Chromium 158, après compilation de production. Serveur local avec compression gzip, navigateur neuf pour chaque essai, profil mobile par défaut (412 × 823 px, ralentissement CPU × 4, latence simulée de 150 ms). Planning simulé localement, sans appel au CRM, à Alma ou aux outils de mesure. Le premier écran et les dates sont vérifiés après chargement.

| Série | Essai | Performance | Accessibilité | SEO | Affichage principal (s) | Blocage (ms) | Décalage visuel | Transfert (ko) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Pilote validé | 1 | 88 | 100 | 69 | 1.58 | 454 | 0.001 | 503 |
| Pilote validé | 2 | 82 | 100 | 69 | 1.58 | 720 | 0.023 | 503 |
| Pilote validé | 3 | 73 | 100 | 69 | 1.6 | 1536 | 0.022 | 508 |
| Pilote optimisé | 1 | 75 | 100 | 69 | 1.52 | 1273 | 0.004 | 335 |
| Pilote optimisé | 2 | 97 | 100 | 69 | 1.51 | 183 | 0.001 | 335 |
| Pilote optimisé | 3 | 100 | 100 | 69 | 1.5 | 75 | 0.023 | 335 |

Le score retenu est la médiane des chargements. Le temps de blocage varie avec la charge de la machine. Un résultat médian supérieur à 90 ne garantit pas chaque visite. L'aperçu privé conserve la directive `noindex`, qui pénalise le score SEO. Refaire les mesures sur un hébergement de recette capable de servir le fichier HTML propre à chaque URL, puis sur téléphone réel avant de décider de publier.

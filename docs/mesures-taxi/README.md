# Formation continue Taxi à Montrouge, 24 décembre 2026

Le critère retenu est un minimum de 90/100 sur **chacun des cinq chargements mobiles consécutifs**, avec les dates, le visuel, le prix et la demande de place présents. Les contrôles portent sur l’entrée directe à l’adresse `/formations/continue-taxi` du site compilé. Aucun appel vers le site en ligne, le CRM, Google ou Alma.

## Ce qui change

- Une arrivée directe affiche le HTML déjà construit et active le planning, le menu et le consentement. Les composants de formulaire et de paiement sont chargés à la demande. Les liens depuis le reste de l’application conservent leur fonctionnement React.
- Les tarifs et l’éligibilité des sessions restent communs aux deux chemins. Les dates et les places ne sont jamais intégrées aux fichiers statiques. La demande est toujours revérifiée par le formulaire avant écriture.
- Les lectures par catégorie utilisent les paramètres publics de compilation du site. En leur absence, le client existant reste disponible, avec un coût de chargement supplémentaire. Les écritures et le suivi des conversions conservent leur circuit habituel.
- Les trois renouvellements partagent le modèle. Le logo en petit format, les jours du planning et la tolérance au blocage des cookies sont également partagés.

## Deux séries sur machines GitHub distinctes

Chrome et Lighthouse mobile en configuration standard, écran 412 × 823, ralentissement CPU × 4 et 4G lente simulée. La branche de contrôle est réservée aux essais. Elle utilise un serveur local gzip et un planning de test intercepté dans le navigateur. Les cinq profils Chrome sont neufs et aucun essai n’est écarté. La seconde série utilise le format de date natif et attend cinq secondes après avoir lancé chaque navigateur à vide, avant toute ouverture du site. Le cache reste vide.

| Version | Essai | Performance | Accessibilité | Contenu principal (s) | Blocage (ms) | Décalage | Transfert (ko) |
|---|---:|---:|---:|---:|---:|---:|---:|
| Premier contrôle | 1 | 87 | 100 | 1.429 | 497 | 0.004 | 144.9 |
| Premier contrôle | 2 | 100 | 100 | 1.428 | 0 | 0.022 | 144.9 |
| Premier contrôle | 3 | 100 | 100 | 1.427 | 0 | 0.022 | 144.9 |
| Premier contrôle | 4 | 100 | 100 | 1.428 | 0 | 0.022 | 144.9 |
| Premier contrôle | 5 | 100 | 100 | 1.428 | 0 | 0.022 | 144.9 |
| Contrôle après allègement | 1 | 94 | 100 | 1.429 | 278 | 0.018 | 137.6 |
| Contrôle après allègement | 2 | 100 | 100 | 1.43 | 0 | 0.022 | 137.6 |
| Contrôle après allègement | 3 | 100 | 100 | 1.427 | 0 | 0.022 | 137.6 |
| Contrôle après allègement | 4 | 100 | 100 | 1.426 | 0 | 0.022 | 137.6 |
| Contrôle après allègement | 5 | 100 | 100 | 1.427 | 0 | 0.022 | 137.6 |

- [Premier contrôle](https://github.com/Kailim75/ecolet3p/actions/runs/51604905792) et [script de contrôle](https://github.com/Kailim75/ecolet3p/blob/cb002dd245ef100ecbdba8893f0b4d5d2ab99789/.github/mesure/taxi.mjs).
- [Contrôle après allègement](https://github.com/Kailim75/ecolet3p/actions/runs/51605352675) et [script de contrôle](https://github.com/Kailim75/ecolet3p/blob/fa58f4f10bca3bc3f806551102ce4b704bea1eec/.github/mesure/taxi.mjs).

## Diagnostic local avant le contrôle sur GitHub

Sur la machine partagée, le temps de blocage varie fortement, y compris pour un même fichier. Les notes ci-dessous sont données dans l’ordre des essais, sans les confondre avec la série de validation GitHub. Les essais locaux en limitation réseau directe ont aussi produit quatre mesures incomplètes, faute de période d’inactivité du processeur. Ils sont exclus du critère de validation.

| Variante | Performances successives | Premier transfert (ko) |
|---|---|---:|
| Avant | 94, 99, 78 | 336.9 |
| Logo et planning allégés | 71, 98, 73, 89, 69 | 247.2 |
| Même code, processus séparés | 87, 73, 73, 97, 73 | 271.2 |
| Formulaires à la demande | 78, 69, 83, 77, 96 | 170.5 |
| Styles limités à la fiche | 71, 75, 96, 76, 73 | 141.0 |

## Vérifications d’usage

- Les captures avant et après emploient le même planning vide pour éviter de présenter des places fictives comme disponibles. La mesure de vitesse utilise une session avec des places.
- Menu, choix des cookies, navigateur sans stockage local, formulaire de rappel, demande de place, alerte de dates, paiement Alma simulé et confirmation, retour à la fiche.
- Planning disponible, complet, vide, en erreur, en attente ou à un tarif incohérent. Contrôle du métier et des paramètres transmis sur les trois renouvellements. Comparaison avec et sans JavaScript.
- Sur la page de test privée, la consigne `noindex` entraîne une note SEO de 69. La même fiche en simulation locale du domaine public obtient 92. L’indexation du véritable site reste inchangée.

## Limites avant une éventuelle publication

La mesure porte sur le build de test. L’hébergeur devra servir le HTML de chaque fiche à son adresse, sans renvoyer systématiquement le fichier de l’accueil. Les performances sur le réseau réel, les délais de la base de données, les scripts externes après consentement et les envois réels restent à contrôler séparément.

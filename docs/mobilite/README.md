# Mobilité Taxi à Montrouge

Brouillon du 25 décembre 2026 basé sur #48. Aucune publication. Les images comparent l’ancien lien du catalogue vers le planning et la nouvelle fiche sur la même session fictive. Les dates, les places et les horaires servent uniquement aux essais.

| Zone d’exercice | Fiche | Programme | Mobile | Ordinateur |
|---|---|---|---|---|
| Taxis parisiens · 75 | /formations/mobilite/75 | 35 h | [Avant](avant-75-mobile.jpg) · [Après](apres-75-mobile.jpg) | [Avant](avant-75-ordinateur.jpg) · [Après](apres-75-ordinateur.jpg) |
| Taxis communaux des Hauts-de-Seine · 92 | /formations/mobilite/92 | 14 h | [Avant](avant-92-mobile.jpg) · [Après](apres-92-mobile.jpg) | [Avant](avant-92-ordinateur.jpg) · [Après](apres-92-ordinateur.jpg) |

## Offre et parcours

L’adresse /formations/mobilite propose le choix de la zone. Un ancien lien avec ?departement=75 ou ?departement=92 conduit à la fiche correspondante. Seuls les paramètres de campagne autorisés sont conservés. Une fiche dédiée garde sa zone même si une campagne indique un autre département. Les liens du catalogue ouvrent le planning de chaque fiche. Le calendrier de l’accueil permet de consulter son programme.

- L’école a confirmé 440 € par zone, le quiz pendant la formation et la possibilité de demander une place jusqu’à la veille selon les disponibilités. Le calcul se fait à l’heure de Paris. Les heures de formation restent dans le programme. Après confirmation, le paiement en quatre fois avec Alma dépend de son acceptation.
- Les deux modules portent sur la connaissance du territoire et la réglementation locale. La carte professionnelle de taxi doit être valide. L’école remet une attestation de suivi. L’autorisation relève de la préfecture compétente. Voir l’[article 2](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000037247792) et les [articles 2 et 4 de l’arrêté du 11 août 2017](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000035484647/2026-07-13).
- Les listes de la préfecture des Hauts-de-Seine du 7 décembre 2026 identifient le centre sous le nom Drop Academy, n° 23/005. Chaque fiche renvoie au document adapté, [taxis parisiens](https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20parisiens%2007%2012%202026.pdf#page=1) ou [taxis communaux](https://www.hauts-de-seine.gouv.fr/sites/default/files/2026-12/Liste%20centres%20de%20formation%20agr%C3%A9%C3%A9s%20taxis%20communaux%2007%2012%202026.pdf#page=1).
- Pour alimenter les fiches, indiquer 75 ou 92 sans ambiguïté dans le titre public de la session de catégorie mobilite-taxi. À défaut de titre public, le titre de la formation est utilisé. Le lieu des cours à Montrouge ne sert jamais à déduire la zone. Un intitulé sans zone reconnue ou avec les deux numéros ne propose aucune inscription sur les fiches dédiées.
- La demande vérifie les huit champs, dont l’adresse et le numéro de carte professionnelle, puis relit la session avant enregistrement. Les identifiants de paiement mobilite-75 et mobilite-92 restent distincts. Aucune modification du transfert CRM ou de la logique de conversion.

## Vérifications

Compilation de 111 pages. TypeScript et ESLint sur les fichiers concernés. 902 tests automatisés réussis dans 69 fichiers. Le navigateur Chromium 158 a servi à la simulation à 320 × 640, 390 × 844 et 1 440 × 900 pixels.

- Mobilité, 450 vérifications réussies. 222 sur les parcours, 168 sur la navigation et l’accessibilité, 48 sur les anciens liens et les modes de navigation, 4 sur la double validation et 8 sur la fermeture à minuit. Les essais incluent le choix de zone, les cookies, la date devenue complète, un changement de zone pendant la saisie, un planning vide ou en erreur, le rappel, l’alerte et la simulation du paiement. Un formulaire ouvert avant minuit est bien bloqué à minuit. Les changements d’heure d’été et d’hiver sont couverts par les tests de date.
- Passerelles, 108 vérifications réussies sur les ancres, les formulaires, la navigation et le retour du focus, y compris avec un planning lent.
- Aucune inscription, demande de rappel, transaction ou conversion réelle. Les calendriers et les réponses aux demandes sont simulés. Le comportement de l’hébergement et les retours du CRM réel restent à contrôler séparément si une mise en ligne est décidée.

## Performance mobile

Le critère exige au moins 90/100 sur les cinq premiers chargements consécutifs de chaque série. Lighthouse 13.9.1, profil mobile standard, nouveau processus Chrome avec profil et cache vides à chaque essai. Les fichiers compilés sont servis localement avec gzip. Le contrôle vérifie la photo, le titre, la date, le nombre de places et le bouton. Le planning fictif contient les deux zones de mobilité et une seule doit apparaître. La série finale vérifie aussi la mention des quiz et du délai d’inscription.

| Contrôle | Constat |
|---|---|
| [Première optimisation des passerelles](https://github.com/Kailim75/ecolet3p/actions/runs/51793866551) | Taxi 99 puis 4 × 100. Moto-taxi 5 × 100. |
| [Première intégration des mobilités](https://github.com/Kailim75/ecolet3p/actions/runs/51794688815) | Taxi 75 puis 4 × 100. Moto-taxi 95 puis 4 × 100. Mobilités 75 et 92, 5 × 100 chacune. |
| [Contrôle intermédiaire](https://github.com/Kailim75/ecolet3p/actions/runs/51795161030) | 30 mesures à 100/100, deux machines distinctes par passerelle et une par mobilité. |
| [Contrôle sur la version finale](https://github.com/Kailim75/ecolet3p/actions/runs/51795288324) | Détail ci-dessous. |

Sur le premier essai Taxi à 75, le blocage a dépassé 1,3 seconde. La version suivante partage un seul calcul de l’heure de Paris et sépare le branchement des commandes de la première lecture du planning. Pour réduire les variations liées aux machines neuves, les deux derniers contrôles lisent les fichiers du navigateur avant son lancement et séparent les ressources processeur du pilote de celles de Chrome. Aucun accès à la fiche ou à ses ressources ne précède la première mesure. Un essai de configuration du pilote a échoué avant toute mesure. Les nouvelles séries permettent de vérifier le seuil dans ces conditions. Elles ne permettent pas d’attribuer toute l’amélioration au code ni de prédire une note sur chaque téléphone.

| Fiche et machine | Scores dans l’ordre | LCP maximal | Blocage maximal | Accessibilité minimale |
|---|---|---:|---:|---:|
| Passerelle Taxi, machine 1 | 100 · 100 · 100 · 100 · 100 | 1,51 s | 0 ms | 100/100 |
| Passerelle Taxi, machine 2 | 100 · 100 · 100 · 100 · 100 | 1,52 s | 0 ms | 100/100 |
| Passerelle moto-Taxi, machine 1 | 100 · 100 · 100 · 100 · 100 | 1,51 s | 0 ms | 100/100 |
| Passerelle moto-Taxi, machine 2 | 100 · 100 · 100 · 100 · 100 | 1,51 s | 0 ms | 100/100 |
| Mobilité 75, machine 1 | 100 · 100 · 100 · 100 · 100 | 1,53 s | 0 ms | 100/100 |
| Mobilité 92, machine 1 | 100 · 100 · 100 · 100 · 100 | 1,51 s | 0 ms | 100/100 |

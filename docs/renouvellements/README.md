# Formations continues de Montrouge

Les trois pages partagent leur présentation et leur fonctionnement. Le métier affiché détermine le calendrier et la demande de place, même si un paramètre de campagne désigne un autre métier.

| Fiche | Adresse | Tarif dans `src/data/tarifs.json` | Agrément dans `src/data/agrements.json` |
|---|---|---|---|
| VTC | `/formations/continue-vtc` | `continueVTC` | `taxiVtc` |
| Taxi | `/formations/continue-taxi` | `continueTaxi` | `taxiVtc` |
| Moto-taxi | `/formations/continue-vmdtr` | `continueVMDTR` | `vmdtr` |

## Modifier les fiches dans le projet

- **Prix et durée.** Modifier le tarif du métier dans le fichier indiqué et la durée commune dans `dureeContinueHeures`. Les fiches, échéances Alma et données de cours utilisent ces valeurs. En cas de changement, vérifier séparément les prix du planning et les montants autorisés par le serveur de paiement.
- **Calendrier.** Gérer les sessions dans T3P Campus. Sur le site, une session à distance ou à un prix différent ne peut pas être demandée depuis ces fiches. Le lien de demande reste disponible jusqu’à la veille, sous réserve de places. La date de clôture est calculée à minuit, heure de Paris. La disponibilité, le métier et le prix sont revérifiés avant l’enregistrement.
- **Textes.** Modifier les intitulés, descriptions et titres de page dans `src/data/seoPages.json`. Les règles et liens propres aux métiers se trouvent dans `src/data/renewals.ts`. Le texte commun, les quatre modules, l’évaluation et la FAQ se trouvent dans `src/components/formations/RenewalContent.tsx`. Le quatrième module est « Gestion et développement commercial ». L’école a confirmé un quiz pour chaque métier et précisé qu’il est écrit et corrigé en VTC.
- **Demandes.** Une demande de place requiert le nom, le prénom, l’e-mail, le téléphone, la rue, le code postal, la ville et le numéro de carte professionnelle. Les trois fiches, le catalogue et le planning appliquent cette règle. Un rappel se limite aux quatre premières coordonnées. Aucun paiement ne se déclenche. Une demande de prochaines dates ne réserve aucune place. Voir le [classement des renseignements dans Campus](../integration-crm/README.md).
- **Mesure.** Garder les contrôles de consentement et les exclusions des essais. Un envoi est mesuré après l’enregistrement réussi. Les coordonnées restent hors des événements de mesure.

## Vérifier une modification

1. Lancer `npm run build`. Chaque adresse dispose de son propre `index.html` dans `dist/formations`. Le composant React fournit aussi le contenu initial. L’hébergement doit servir ce fichier aux visites directes, avec et sans barre oblique finale. Vérifier cette condition avant toute mise en ligne.
2. Comparer les titres, descriptions, prix, programme et données de cours avec et sans JavaScript. Le téléphone reste disponible en HTML seul. Les dates, places et formulaires nécessitent JavaScript.
3. Vérifier la navigation entre les fiches, les liens d’annonce, les appels et le rappel sur petit et grand écran. Contrôler le refus des cookies, l’alerte, le formulaire, le changement de date et la reprise après une erreur du planning.
4. Lancer les tests du dépôt avec `npx vitest run`. Les tests de demande de place couvrent les huit champs, le tarif, la date limite, les données préparées pour le CRM et la mesure simulée. Contrôler aussi les appareils réels, la lecture d’écran et les intégrations en environnement de recette avant de décider d’une publication.

## Sources de la fiche

- [Arrêté du 11 août 2017 pour les conducteurs de taxi et de VTC](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000035484647/2026-07-13)
- [Arrêté du 3 octobre 2018 pour les conducteurs de VMDTR](https://www.legifrance.gouv.fr/loda/id/LEGITEXT000037474277)
- [Listes des centres agréés des Hauts-de-Seine](https://www.hauts-de-seine.gouv.fr/Demarches/Activites-reglementees-police-administrative-et-manifestations/Centres-de-formation-agrees-taxi-VTC-VMDTR)
- [Démarche Taxi](https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-taxi-renouvellement) et [démarche VMDTR](https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-vmdtr-renouvellement)

## Captures et mesures

Les captures avant et après emploient le même scénario local avec un calendrier vide pour comparer l’alerte et la mise en page. Elles ne décrivent pas les places actuellement disponibles. Les contrôles avec sessions utilisent des données de test isolées. Les [mesures de performance](performance.md) détaillent chaque chargement.

## Repère pédagogique pour la première carte

Les rubriques ci-dessous préparent la rédaction des fiches de formation initiale. Elles restent séparées du stage de renouvellement de quatre modules.

Les cinq matières communes de l’écrit sont la réglementation T3P et la prévention des discriminations et des violences sexuelles et sexistes, la gestion, la sécurité routière, le français et l’anglais. Les deux autres épreuves dépendent du métier.

| Métier | Épreuve F | Épreuve G |
|---|---|---|
| Taxi | Connaissance du territoire et réglementation locale | Réglementation nationale du taxi et gestion de l’activité |
| Moto-taxi | Sécurité à moto et règles d’exploitation du transport par VMDTR | Prise en charge du passager et développement commercial |

Les cas pratiques proposés par l’école pour le moto-taxi portent sur la réservation préalable, l’interdiction de la maraude, les obligations du conducteur, les zones et autorisations, les statuts, la fiscalité, les assurances dédiées, la tarification libre et les relations avec les plateformes. Présenter ces thèmes comme des contenus de cours. Pour expliquer le déroulement de l’examen, conserver explicitement la sécurité à moto et l’accueil du passager.

Références françaises pour l’écrit, article 2 de l’[arrêté du 6 avril 2017 pour les taxis](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049335667) et de l’[arrêté du 16 février 2018 pour les VMDTR](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049335664/).

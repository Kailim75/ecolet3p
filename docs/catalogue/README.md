# Catalogue des formations de l’École T3P

**Brouillon du 25 décembre 2026 · Aucun déploiement**

La page `/formations` reprend la présentation de l’école et des fiches de formation. Le catalogue s’appuie sur le [brouillon nº 53](https://github.com/Kailim75/ecolet3p/pull/53) pour la préparation en ligne et sur le [nº 52](https://github.com/Kailim75/ecolet3p/pull/52) pour les devis.

## Avant et après

Les exemples de dates, de disponibilités et de paiements proviennent exclusivement d’une simulation. Les captures de l’ancienne page proviennent du brouillon précédent.

| Écran | 390 × 844 | 1 440 × 900 |
|---|---|---|
| Avant | [Mobile](avant-mobile.jpg) | [Ordinateur](avant-ordinateur.jpg) |
| Entrée du catalogue | [Mobile](apres-mobile.jpg) | [Ordinateur](apres-ordinateur.jpg) |
| Comparaison des tarifs | [Mobile](apres-mobile-tarifs.jpg) | [Ordinateur](apres-ordinateur-tarifs.jpg) |
| Demande et paiement | [Mobile](apres-mobile-choix.jpg) | [Ordinateur](apres-ordinateur-choix.jpg) |
| Renouvellement | [Mobile](apres-mobile-continues.jpg) | [Ordinateur](apres-ordinateur-continues.jpg) |
| Passerelle | [Mobile](apres-mobile-passerelles.jpg) | [Ordinateur](apres-ordinateur-passerelles.jpg) |
| Mobilité Taxi | [Mobile](apres-mobile-mobilite.jpg) | [Ordinateur](apres-ordinateur-mobilite.jpg) |
| Formations et services complémentaires | [Mobile](apres-mobile-complementaires.jpg) | [Ordinateur](apres-ordinateur-complementaires.jpg) |
| Préparation à distance | [Mobile](apres-mobile-en-ligne.jpg) | [Ordinateur](apres-ordinateur-en-ligne.jpg) |
| Calendrier fictif | [Mobile](apres-mobile-sessions-simulees.jpg) | [Ordinateur](apres-ordinateur-sessions-simulees.jpg) |
| Filtre Taxi sur le calendrier fictif | [Mobile](apres-mobile-filtre-simule.jpg) | [Ordinateur](apres-ordinateur-filtre-simule.jpg) |
| Demande de place simulée | [Mobile](apres-mobile-place-simulee.jpg) | [Ordinateur](apres-ordinateur-place-simulee.jpg) |
| Simulation Alma | [Mobile](apres-mobile-paiement-simule.jpg) | [Ordinateur](apres-ordinateur-paiement-simule.jpg) |

![Nouvelle présentation sur ordinateur](apres-ordinateur.jpg)

## Parcours élève

- Quatre objectifs permettent d’atteindre la première carte, la formation continue, la passerelle ou la mobilité Taxi. Les rubriques du permis à points et des formations et services complémentaires restent accessibles depuis les tarifs.
- Les 19 offres et services distinguent les métiers, les cours en journée ou le soir et les secteurs Taxi 75 et 92. L’offre de renouvellement Taxi apparaît une seule fois. L’ancien lien `#packs` mène aux tarifs, les six packs ont été retirés du catalogue et le renvoi historique a été supprimé.
- Le tarif de la première carte et celui de la passerelle en salle comprennent la conduite et le véhicule d’examen. Les deux formules en ligne indiquent la pratique sur devis. Le lien vers Contact ouvre une demande modifiable.
- Deux sélecteurs synchronisés donnent accès aux 18 choix associés au planning. L’accompagnement administratif se demande sans date. Les places ouvertes précèdent les créneaux réservés aux inscrits à l’écrit et les sessions complètes. Un stage de mobilité ambigu ne peut pas être réservé sous un département supposé.
- L’école doit confirmer chaque place. L’ouverture du formulaire ou d’un paiement ne vaut pas inscription. Les coordonnées restent dans le formulaire. L’historique ne conserve pour le filtre que la référence publique de la formation.

## Performance mobile

Trois machines GitHub Actions ont chacune lancé cinq navigateurs successifs avec un profil vierge. Le premier chargement de chaque série fait partie des résultats. Lighthouse 13.9.1 utilise le profil mobile et ses réglages de ralentissement par défaut.

| Entrée | 5 scores consécutifs sur 100 | Affichage du contenu principal (LCP) | Blocage maximal (TBT) | Accessibilité Lighthouse |
|---|---|---|---|---|
| Catalogue | 100 · 100 · 100 · 100 · 100 | 0,902 à 0,906 s | 3 ms | 100/100 |
| Tarifs | 100 · 100 · 100 · 100 · 100 | 0,901 à 0,905 s | 6 ms | 100/100 |
| Calendrier | 100 · 100 · 100 · 100 · 100 | 0,902 à 0,905 s | 0 ms | 100/100 |

Le poids transféré varie de 125,1 à 127,4 ko par ouverture. Le décalage visuel cumulé (CLS) maximal est de 0,004.

La page initiale est prérendue. Le planning charge les sessions publiques quand on s’en approche et les formulaires se chargent à la demande. Les filtres réutilisent la même liste. Une hauteur réservée limite les déplacements du contenu à l’arrivée des dates.

Le test porte sur `/formations`, `/formations#tarifs` et `/formations#sessions`. Chaque essai vérifie également le titre, les quatre objectifs, les 19 offres, les options du filtre, le menu, le rappel et le raccourci mobile. La série du calendrier vérifie en plus que six sessions de test apparaissent. La compilation est servie localement avec compression. Une réponse de planning fictive, retardée de 150 ms, remplace l’accès au serveur de l’école. Ces résultats de laboratoire ne prédisent ni la latence de l’hébergement ni celle des services tiers en production. L’aperçu local utilise volontairement la directive `noindex,nofollow`.

[Exécution et journaux GitHub Actions](https://github.com/Kailim75/ecolet3p/actions/runs/51806969242) · [Script de contrôle distinct de la branche de développement](https://github.com/Kailim75/ecolet3p/blob/b864f72168a92cd63bf3b17273a18a6c6e38715a/.github/mesure/froid.mjs)

## Vérifications

La compilation de production génère 114 pages. TypeScript, la vérification ESLint des fichiers modifiés et les 961 tests du projet passent.

La recette Chromium couvre 15 formats de 320 à 1 920 px. Elle rassemble 3 705 vérifications réussies sur les versions intermédiaires corrigées, dont 18 analyses axe. Sur la compilation finale, les contrôles ciblés ont été rejoués pour la mise en page, les ancres, les filtres, les états du calendrier, les envois simulés, les refus de paiement et la confidentialité.

- **Navigation et affichage** — accès direct ou par navigation interne, clavier, menu mobile, FAQ, pages légales, liens vers les fiches et les devis, sélections après rechargement et retour arrière. Vérification des titres, prix et boutons des 19 offres, repliées et dépliées.
- **Planning et formulaires** — chargement, erreur et nouvelle tentative, liste vide, sessions complètes, clôture CMA, choix du secteur de mobilité, demande de rappel et préinscription. Relecture de la date, de la disponibilité et du prix avant confirmation. En cas de changement, le candidat choisit à nouveau sa date.
- **Paiement et mesure** — contrôle des identifiants des offres Alma et des montants, double clic, refus et réponse incohérente. L’essai utilise des données fictives et des réponses interceptées dans le navigateur. Les tests n’ont déclenché aucun paiement, aucune demande réelle, aucun e-mail et aucune conversion publicitaire.

Les vérifications mobiles utilisent l’émulation Chromium. Aucun essai sur téléphone physique ni sur Safari. Les contrôles automatiques d’accessibilité ne remplacent pas une revue avec des utilisateurs.

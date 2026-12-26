# Préparation à l’examen en ligne

**École T3P · 25 décembre 2026 · Brouillon sans déploiement**

La route `/preparation-examen-en-ligne` s’appuie sur le [brouillon Contact nº 52](https://github.com/Kailim75/ecolet3p/pull/52). Les deux pages partagent leur menu, la barre d’action et le chargement à la demande du formulaire de rappel.

## Aperçu

| Écran | Avant | Après |
|---|---|---|
| Mobile · 390 × 844 | [Ancienne page](avant-mobile.jpg) | [Nouvelle page](apres-mobile.jpg) |
| Ordinateur · 1 440 × 900 | [Ancienne page](avant-ordinateur.jpg) | [Nouvelle page](apres-ordinateur.jpg) |

![Page de préparation sur ordinateur](apres-ordinateur.jpg)

### Parcours à essayer

| Étape | Mobile | Ordinateur |
|---|---|---|
| Choisir une réponse puis la corriger | [Exemple](apres-mobile-correction.jpg) | [Exemple](apres-ordinateur-correction.jpg) |
| Comparer la première carte et la passerelle | [Tarifs](apres-mobile-tarifs.jpg) | [Tarifs](apres-ordinateur-tarifs.jpg) |
| Choisir le métier pour la pratique du premier passage | [Devis](apres-mobile-devis.jpg) | [Devis](apres-ordinateur-devis.jpg) |
| Vérifier le message modifiable avant envoi | [Contact](apres-mobile-contact.jpg) | [Contact](apres-ordinateur-contact.jpg) |
| Distinguer les révisions seules des cours | [Accès seul](apres-mobile-revisions.jpg) | [Accès seul](apres-ordinateur-revisions.jpg) |
| Suivre les étapes de l’inscription | [Inscription](apres-mobile-inscription.jpg) | [Inscription](apres-ordinateur-inscription.jpg) |
| Demander à l’école de rappeler | [Rappel](apres-mobile-rappel.jpg) | [Rappel](apres-ordinateur-rappel.jpg) |

L’exercice de gestion est un exemple créé pour cette page. La réponse reste dans le navigateur, sans enregistrement ni transmission. L’[essai de 10 questions](https://www.t3pcampus.com/essai) est séparé et s’ouvre sur T3P Campus. Le lien élève reste accessible dès le haut de page.

Le [catalogue T3P Campus](../../src/data/t3pCampus.json) et les [tarifs en salle](../../src/data/tarifs.json) alimentent le comparatif. Le règlement en quatre fois de la première carte est distinct du prix total des six mois de révisions seules. La conduite et le véhicule d’examen du premier passage sont sur devis pour la formation en ligne. Le devis reste modifiable et ne présélectionne aucun métier si le visiteur ne l’a pas indiqué.

## Performance mobile

Le contrôle utilise Lighthouse 13.9.1 en profil mobile, avec les paramètres de ralentissement par défaut. Trois machines GitHub Actions ont chacune lancé cinq navigateurs successifs avec un profil vierge. Le premier essai compte dans chaque série. Chaque ouverture vérifie aussi le contenu, le menu, les boutons d’essai, le rappel, le devis et l’absence d’erreur JavaScript. Le seuil demandé est de 90/100 à chaque essai.

| Arrivée | 5 scores consécutifs sur 100 | Affichage du contenu principal (LCP) | Blocage maximal (TBT) | Accessibilité Lighthouse |
|---|---|---|---|---|
| Préparation, machine 1 | 100 · 100 · 100 · 100 · 100 | 1,051 à 1,057 s | 0 ms | 100/100 |
| Préparation, machine 2 | 100 · 100 · 100 · 100 · 100 | 1,052 à 1,055 s | 0 ms | 100/100 |
| Accès direct au devis Taxi, machine 3 | 100 · 100 · 100 · 100 · 100 | 1,051 à 1,054 s | 0 ms | 100/100 |

Le poids transféré est de 113,8 ko par ouverture. Le décalage visuel cumulé (CLS) maximal est de 0,004. Le premier écran est livré en HTML. La fenêtre de rappel se charge quand l’utilisateur la demande.

Les deux premières séries ouvrent la page sans paramètre. La troisième arrive sur la section devis de cette même page avec `?metier=taxi#devis`. Ces chiffres portent sur la compilation du brouillon, servie localement avec compression sur les machines de test, sans service tiers réel. Les temps de réponse de l’hébergeur et le comportement des appareils des visiteurs peuvent varier. L’aperçu local applique volontairement `noindex,nofollow`. Le contrôle SEO local signale uniquement cette consigne, indépendante de la performance.

[Exécution et journaux GitHub Actions](https://github.com/Kailim75/ecolet3p/actions/runs/51804434822) · [Script de mesure sur la branche de contrôle](https://github.com/Kailim75/ecolet3p/blob/5ca325bfb652b1764a3da940638700bcc3caf0df/.github/mesure/froid.mjs)

## Vérifications fonctionnelles

La compilation produit 114 pages. TypeScript, ESLint sur les fichiers modifiés et les 940 tests du projet passent. Dans Chromium 158, 2 482 assertions sur les parcours et la présentation passent, dont 126 sur Contact. La mise en page a été contrôlée sur 15 formats, de 320 × 568 à 1 920 × 1 080, dont le paysage. Les 12 analyses axe sur la page, les questions fréquentes, la correction, le rappel et le devis ne détectent aucune violation. Les 42 requêtes POST des scénarios de succès et d’erreur sont simulées localement.

Les deux fichiers texte destinés aux moteurs de recherche ont aussi été corrigés pour supprimer les anciennes mentions de la formule Premium, de 2014 et du taux de réussite non documenté. Après recompilation, le HTML des pages, les scripts, les images, les polices et les feuilles de style sont identiques aux fichiers testés.

- **Navigation** — accès direct et depuis le site, liens du catalogue, sommaire, menu, clavier, lien d’évitement et retour depuis Contact. « Initiale en ligne » ouvre le haut de page, « Comparer les formules » cible le tableau. Le métier choisi pour le devis et la position restent disponibles au retour.
- **Prix et demandes** — Taxi, VTC, moto-taxi ou métier à préciser. Le choix du devis reste indépendant du rappel. Les liens internes conservent les paramètres de campagne autorisés. Les liens Campus ne reprennent pas le contenu du formulaire ni les paramètres de l’URL interne.
- **Essais simulés** — validation du consentement, double clic, échec, conservation des champs, nouvelle tentative, confirmation et rejet d’un doublon. Les écritures et les notifications sont interceptées. Les contrôles de mesure portent sur les événements locaux avec et sans consentement. Aucun envoi réel au CRM, à Google Analytics ou à Google Ads.
- **Essai externe** — sur le vrai site T3P Campus, les choix Taxi Paris, VTC et moto-taxi ouvrent tous la première question sur les deux largeurs contrôlées (390 et 1 470 px). Arrêt avant toute réponse. Aucun compte créé, aucune inscription, aucun paiement. Les appels et messages externes n’ont pas été envoyés.

Les contrôles mobiles utilisent l’émulation Chromium. Aucun essai sur téléphone physique ni sur Safari. Les analyses automatiques d’accessibilité ne remplacent pas une revue avec des utilisateurs.

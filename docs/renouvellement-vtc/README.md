# Formation continue VTC à Montrouge

La page pilote à l’adresse `/formations/continue-vtc` partage désormais son [modèle avec le Taxi et le moto-taxi](../renouvellements/README.md). Captures du 24 décembre 2026 avec la session publique reproduite en local. Les disponibilités changent en cours de journée.

## Mettre à jour la fiche dans le projet Lovable

- **Prix et durée** — Modifier les valeurs `continueVTC` et `dureeContinueHeures` dans `src/data/tarifs.json`. Le montant total, les quatre échéances, l’offre de paiement côté navigateur et les données de cours utilisent le même tarif. En cas de changement, vérifier également la session et le tarif autorisé côté serveur Alma avant de publier. Conserver cette vérification de sécurité indépendante.
- **Planning** — Publier les sessions de formation continue VTC dans T3P Campus. La fiche lit le planning public déjà utilisé par le site. Aucun nombre de places, identifiant ni date à recopier dans le texte. Si le prix reçu diffère ou si le stage est à distance, la fiche demande de vérifier le planning. La demande ferme le jour du stage à minuit, heure de Paris. L’école confirme ensuite l’inscription.
- **Contenu** — Modifier les paragraphes, le programme et les questions dans `src/components/formations/RenewalContent.tsx`. Pour le titre, le titre principal et la description, chercher `/formations/continue-vtc` dans `src/data/seoPages.json`. La photo vient du centre. Le relevé Google est commun au site. Ne pas modifier le nombre d’avis sans actualiser la date du relevé.
- **Coordonnées du candidat** — Les trois fiches, le planning et le catalogue demandent les mêmes coordonnées pour une place en formation continue. Le candidat indique son nom, son prénom, son e-mail, son téléphone, sa rue, son code postal, sa ville et son numéro de carte professionnelle. Un rappel demande uniquement les quatre premières informations.
- **Mesure** — Conserver les événements, les règles de consentement et l’exclusion des essais. Un clic sur le bouton ne suffit pas pour compter une conversion. L’enregistrement doit avoir abouti. Ne jamais transmettre de coordonnées à la mesure d’audience.

## Contrôler chaque modification

1. Vérifier la bonne fiche sur mobile et ordinateur, y compris les liens de campagne, le rappel, le refus des cookies et le choix d’une autre date.
2. Essayer les cas sans date, complet, indisponibilité, erreur et reprise sans envoi réel. Vérifier les huit champs de la demande de place puis le récapitulatif. Contrôler la présence de la même formation et du même créneau côté CRM en environnement de recette.
3. Vérifier le HTML généré par `npm run build` dans `dist/formations/continue-vtc/index.html`. Le cours est rendu depuis le même composant React. Les dates, les places et les actions interactives demandent JavaScript. Le téléphone reste disponible en son absence.
4. Sur l’hébergement, contrôler le fichier servi à l’adresse exacte, avec et sans barre oblique finale. Une réécriture systématique vers l’accueil annulerait le bénéfice du HTML généré. Conserver l’interdiction d’indexation des aperçus.
5. Contrôler les scores Lighthouse, la navigation au clavier et au lecteur d’écran, les choix de cookies, les événements GA4 et Ads, puis le paiement en environnement d’essai avant toute mise en ligne. Les tests locaux ne remplacent pas ces contrôles.

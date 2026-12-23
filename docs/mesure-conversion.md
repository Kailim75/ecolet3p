# Mesure du parcours de demande

Aucune hausse de conversion n’est constatée ni annoncée : ce document liste ce qui est mesuré et ce qui peut être testé. Aucune expérience n’est lancée, aucun budget publicitaire n’est modifié, aucune balise tierce n’a été ajoutée.

## Événements existants (inchangés)

Tous passent par `trackEvent` (`src/lib/analytics.ts`), uniquement sur le site public, après accord « mesure d’audience ». Les libellés sont des noms de catalogue, sans donnée saisie.

| Moment | Événement | Libellé |
| --- | --- | --- |
| Ouverture d’un formulaire depuis un bouton | `cta_click` | type de demande · objectif · métier – V6 |
| Envoi réussi (après enregistrement) | `form_submit` | type de demande · objectif · métier – V6 |
| Demande de rappel réussie | `form_submit` | libellé commençant par « Être rappelé » |
| Demande d’un élève déjà inscrit | `student_service_request` | V6 |
| Clic téléphone / WhatsApp | `phone_click`, `cta_click` « Ouvrir WhatsApp » | |
| Conversion Google Ads | `conversion` (`trackLeadConversion`) | après enregistrement et accord marketing |

Le clic sur le bouton et l’ouverture du formulaire sont un seul et même événement (`cta_click`) : ils ne sont pas dédoublés pour ne pas fausser les rapports existants.

## Événement ajouté

| Moment | Événement | Libellé |
| --- | --- | --- |
| Choix explicite d’un métier et d’un objectif dans la fenêtre de demande | `course_choice` (catégorie « Parcours ») | objectif · métier |

## Indicateurs à suivre

1. Taux d’ouverture de formulaire par page d’entrée (`cta_click` / pages vues).
2. Taux d’envoi par type de demande (`form_submit` / `cta_click`, même libellé).
3. Part des demandes de dates par rapport aux demandes de place, par métier.
4. Part des visiteurs qui changent d’objectif (`course_choice`) avant l’envoi.
5. Répartition des demandes par métier et objectif (Taxi, VTC, moto-taxi × première carte, renouvellement, passerelle, mobilité).
6. Abandons : ouvertures sans envoi, par largeur d’écran (téléphone / ordinateur).
7. Clics téléphone et WhatsApp par page.
8. Demandes par source de campagne (paramètres UTM conservés sur les liens internes).

## Tests A/B possibles (non lancés)

- Libellé du bouton principal : « Être rappelé » ou « Recevoir les dates » sur les pages de renouvellement.
- Raccourci « Formation continue » de l’accueil : choix du métier dans une fenêtre ou directement sur la page.
- Bloc « Aucune session ouverte » : avec ou sans rappel du tarif configuré.
- Menu mobile : groupes « Première carte » et « Renouvellement » ouverts ou repliés.
- Demande de rappel : avec ou sans créneau facultatif.

Chaque test demande un volume suffisant et une durée fixée à l’avance avant toute conclusion.

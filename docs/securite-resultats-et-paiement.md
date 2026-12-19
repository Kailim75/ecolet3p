# Vérification des sept alertes critiques

Cette branche contient deux migrations, cinq fonctions serveur et les écrans associés. La validation locale utilise des dossiers fictifs et des services simulés. Elle ne modifie aucun dossier de l’école. Le statut des alertes dans Lovable dépend de la version et de la base réellement analysées.

## Contrôles à reproduire sur une copie de test

| Périmètre | Contrôle attendu |
| --- | --- |
| 1. Lancement de l’audit SEO | Un visiteur et un compte sans rôle administrateur sont refusés avant tout appel à un service externe. |
| 2. Destination de l’alerte SEO | Le serveur utilise uniquement l’adresse de Montrouge configurée dans le code. Utiliser un simulateur de messagerie en test. |
| 3. Prix Alma | Chaque fiche transmet une référence. Le serveur fixe le prix, le titre et les adresses de retour. Le bouton refuse de poursuivre si le montant retourné est différent du montant affiché. |
| 4. Réservation de conduite | Une réservation exige une session de consultation valide, associée au résultat admis et à son examen pratique. Vérifier la capacité et le refus d’une deuxième réservation. |
| 5. Consultation du planning | Un jeton manquant, révoqué ou expiré ne donne accès à aucune réservation. |
| 6. Résultats et documents | Le code, le dossier et la naissance doivent correspondre à un seul résultat publié et valide. Vérifier deux résultats du même dossier et un résultat non admis. |
| 7. Ancien accès aux résultats | La fonction historique renvoie HTTP 410 sans données. La page ne la rappelle plus en cas d’erreur. |

## Utilisation par l’école

1. Dans l’administration des résultats, choisir la ligne du candidat et ouvrir **Code d’accès**.
2. Vérifier l’identité avant de cocher la confirmation. Générer le code et le remettre au candidat par un canal confidentiel. Ne pas l’inscrire dans une note libre ou une URL.
3. Le code est affiché une seule fois pendant 60 secondes au maximum. Il appartient à ce résultat et reste valable au plus 30 jours, dans la limite de sa publication. Le renouveler s’il est perdu ou si le candidat doit revenir après son expiration.
4. Sur la page des résultats, le candidat saisit son numéro de dossier, sa date de naissance et le code. Il peut copier les cinq groupes de quatre caractères avec les tirets.
5. Le candidat quitte sa consultation après usage. Le jeton de conduite expire au bout de 10 minutes au maximum. Une nouvelle connexion avec ce code remplace le jeton précédent. La révocation coupe les nouveaux accès serveur. Un lien de document déjà émis peut rester utilisable pendant cinq minutes et une copie téléchargée reste chez son destinataire.

## Avant toute mise en service

- Maintenir la branche isolée tant que les tests n’ont pas été reproduits dans une prévisualisation avec base séparée et services de paiement et de messagerie simulés. Ne pas appliquer les fonctions seules sur la base partagée. Les écrans actuels n’envoient pas les nouveaux paramètres.
- Sur la copie, appliquer les migrations `20261219221500_exam_access.sql` et `20261219225000_checkout_limit.sql`. Vérifier les droits réels des rôles et les règles de lecture des résultats, des réservations et des documents.
- Tester ensemble les écrans et les cinq fonctions `seo-audit`, `create-alma-payment`, `exam-result-lookup`, `exam-results-v2` et `driving-booking`, avec leurs modules partagés. Préparer la remise des codes aux candidats actifs avant la bascule. Aucun code n’est créé lors de la migration.
- Le serveur limite les consultations après huit échecs par source en une heure et les créations de paiement à dix par source en quinze minutes. Vérifier les informations réseau transmises par la passerelle dans l’environnement de test.
- Le site propose le paiement public en 2, 3 ou 4 fois. À chaque changement de tarif, aligner le catalogue serveur `supabase/functions/_shared/almaCatalogue.ts` et les fiches publiques. Vérifier les éventuels clients externes de la fonction et les adresses autorisées. Les anciens paramètres de prix et d’URL sont refusés.
- Exécuter `npm test -- src/test/examAccess.test.tsx src/test/almaCatalogue.test.ts src/components/preview52`. Refaire l’analyse de sécurité de l’environnement testé, puis examiner séparément les avertissements restants.

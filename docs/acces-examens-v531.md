# Accès aux résultats et aux séances de conduite

Ces changements doivent rester sur une branche serveur isolée tant qu’une bascule vers le nouvel accès n’a pas été préparée avec l’école. La migration ne génère et n’envoie aucun code. Activer les nouvelles fonctions seules priverait les utilisateurs du site actuellement publié de leurs résultats et du planning.

## Essai de l’interface

Dans l’aperçu Lovable, ouvrir `/resultats` puis choisir **Utiliser le dossier fictif** et **Voir mon résultat**. Sélectionner l’heure proposée, cocher la confirmation et choisir **Simuler la réservation**. Quitter les résultats pour réinitialiser cet essai. Les données de démonstration restent en mémoire, sans échange de résultat ni de réservation avec le serveur. Le gestionnaire des résultats réels est désactivé dans l’aperçu.

## Validation du serveur sur une copie de test

1. Utiliser une base indépendante contenant le schéma de l’école, des candidats fictifs et une messagerie simulée. Contrôler que le stockage des attestations est privé, que les droits d’administration et les politiques de lecture des résultats, des documents et des réservations sont actifs. Vérifier la source de l’adresse IP transmise par la passerelle.
2. Appliquer `supabase/migrations/20261221090500_exam_access.sql` une seule fois. La migration de la branche expérimentale de décembre 2026 ne doit pas être installée en parallèle.
3. Déployer ensemble sur cette copie les fonctions `exam-result-lookup`, `exam-results-v2` et `driving-booking`. L’ancienne route renvoie 410 sans données. Tester ces fonctions directement dans l’environnement de test, l’aperçu étant une simulation locale.
4. Vérifier le refus des utilisateurs non administrateurs pour la gestion des codes et celui des appels publics aux fonctions SQL internes. Vérifier deux résultats du même dossier, un résultat non admis, un dossier expiré et un dossier masqué. Consulter avec le bon code, le renouveler puis le révoquer. Après huit échecs par source en une heure, la consultation doit être temporairement limitée.
5. Contrôler l’expiration de la session au bout de dix minutes au maximum, sa fermeture et le refus d’une deuxième réservation. La transaction doit vérifier la session, l’éligibilité de l’élève, le créneau, l’examen pratique et la capacité. Aucun créneau hors des quinze jours précédant l’examen ne doit être confirmé.
6. Refaire l’analyse de sécurité de l’environnement testé. Avant le passage en production, prévoir la remise confidentielle des codes aux candidats actifs et une bascule coordonnée du serveur et des écrans élèves. Les tests locaux ne valident pas la configuration du serveur distant.

## Remise des codes par l’école

Sur l’interface d’administration sécurisée, sélectionner le bon résultat publié et choisir **Code d’accès**. Vérifier l’identité avant de valider la génération. Remettre le code en privé, y compris au candidat sans adresse électronique. Ne pas le consigner en clair dans une URL, une note du CRM ou un journal. Le code s’affiche une seule fois pendant une minute au plus. Il est valable jusqu’à trente jours dans la limite de la publication du résultat.

Chaque candidat utilise son numéro de dossier, sa date de naissance et le code associé à son résultat. Un nouveau code remplace le précédent et met fin aux accès serveur de l’ancienne session. Un lien de document déjà signé peut encore fonctionner pendant cinq minutes. Un document déjà téléchargé demeure sur l’appareil du candidat.

# Résultats et conduite, V5.3.2

L’aperçu Lovable propose uniquement le dossier fictif de la page /resultats. Le site en ligne conserve son accès actuel tant que le serveur et les écrans ne sont pas basculés ensemble. Les tests de la copie locale ne prouvent ni le déploiement des corrections ni la disparition des alertes de la base partagée.

## Validation sur une copie séparée

1. Reprendre le schéma et les contrôles du [guide d’accès V5.3.1](acces-examens-v531.md). Vérifier que le compartiment exam-attestations est privé, que les opérations de stockage sont protégées et que les autres compartiments restent accessibles conformément à leur configuration. Les règles sur les objets ne protègent pas une URL publique si le compartiment est public.
2. Appliquer dans l’ordre les migrations 20261221090500_exam_access puis 20261221115500_exam_privacy. La seconde réserve les tables aux administrateurs et aux traitements du serveur. L’ancienne procédure de réservation n’est plus appelable directement par les clients ni par le rôle de service.
3. Exécuter le script transactionnel `supabase/tests/exam_privacy_532.sql` avec le rôle propriétaire de la copie. Lancer `npm test -- src/test/examRequest532.test.ts src/test/examAccess.test.tsx`.
4. Installer ensemble les fonctions exam-result-lookup, exam-results-v2, driving-booking et confirm-appointment avec leurs modules partagés sur la copie isolée. Interdire tout envoi réel. Les deux anciennes routes de consultation et de confirmation restent hors service. Vérifier la réponse 410 de chacune après passage de la passerelle, qui peut refuser l’appel en amont.
5. Contrôler les droits de lecture et les créneaux comme indiqué dans le guide précédent. Vérifier aussi la révocation pendant la préparation des documents et pendant la lecture du planning. Aucune donnée privée ne doit sortir dans ces deux cas. Un code peut être remis en main propre après vérification d’identité, sans adresse électronique.
6. Les requêtes directes de test sans en-tête Origin exigent toujours un code ou un jeton valide. Depuis un navigateur, seuls les deux domaines publics de l’école sont admis par le serveur. Les corps de requête sont limités à 4 096 octets au format JSON.
7. Avant une éventuelle bascule coordonnée, vérifier l’acheminement des adresses réseau par la passerelle, la disponibilité des codes pour les candidats actifs, les versions déployées, puis refaire l’analyse de sécurité de l’environnement testé sans ignorer d’alerte.

# École T3P V5.3.3

Cette branche réunit la vitrine et les correctifs serveur. Elle est destinée à une **base de test indépendante**. La branche de prévisualisation Lovable reste en simulation. La publication du site, le déploiement des fonctions sur le serveur partagé et la migration des données en ligne sont des opérations distinctes.

## Vérifier la copie

1. Confirmer l’isolement du projet, de la base, des comptes, du stockage et de la messagerie. Utiliser uniquement des dossiers fictifs. Laisser les relances et les synchronisations sortantes désactivées.
2. Suivre [le contrôle des accès](acces-examens-v532.md) et [la configuration des rappels](rappels-rendez-vous-v531.md). Tester le parcours sans adresse électronique. Prévoir la remise confidentielle des codes aux candidats actifs avant toute bascule.
3. Vérifier les prix avec `npm test -- src/test/almaServer533.test.ts src/test/almaPages533.test.tsx src/test/alma532.test.tsx`. La simulation locale utilise un faux prestataire. Pour un essai chez Alma, utiliser exclusivement une clé de test et `ALMA_MODE=sandbox` dans le coffre de la copie. Confirmer la compatibilité des modalités et dates du contrat individuel avant tout encaissement. Vérifier les réponses de l’API, les retours, les refus et les annulations. Ne jamais valider un paiement sur la seule foi d’une adresse de retour.
4. Suivre les consignes CRM uniquement sur une copie. Vérifier la réception des dix motifs, puis la conversion d’un prénom composé, avec adresse et carte pro le cas échéant. Le traitement push-crm-leads doit utiliser le nouveau module partagé.
5. Contrôler que les droits SQL, les fonctions privées, les destinataires des notifications et les alertes SEO sont cohérents avec la copie. Relancer l’analyse de sécurité du projet correspondant après synchronisation. Ne masquer aucun constat.

## Avant toute publication ultérieure

Vérifier ensemble les versions du site et du serveur. L’ancien écran de résultats ne permet pas de saisir le code. L’ancienne fonction de paiement ne reconnaît pas les six références Premium. Contrôler la génération complète et prévoir une restauration coordonnée.

Faire confirmer le calendrier contractuel, les coordonnées du médiateur, la couverture géographique Taxi à distance et les clauses du deuxième passage dans le contrat et sur T3P Campus. Conserver des chiffres vérifiables par épreuve et des témoignages autorisés. Suivre séparément les demandes enregistrées et les inscriptions payées, par métier et type d’appareil. Une conversion publicitaire conventionnelle ne prouve aucun encaissement.

## Repères de contrôle du 22 décembre 2026

La version de référence de l’aperçu est `afb71eca`. La base des changements serveur est `12a058b0`. L’interface de test `a926e185` et les fonctions de cette branche doivent être vérifiées ensemble sur la copie indépendante. Les 643 tests Vitest ont réussi en local. Les 111 combinaisons de paiement ont utilisé un prestataire simulé. Le contrôle TypeScript et la génération de 105 pages sont passés. Ces essais ne valident ni la configuration d’une base distante ni un encaissement réel.

Pour la recette manuelle, vérifier le comparatif et l’échéancier à 320 et 390 px, puis sur ordinateur. Contrôler le retour à la formation choisie après actualisation, les six demandes de devis et de location et la sortie du dossier de démonstration. Ne pas utiliser de données personnelles pour ces essais.

## Retour à l’état précédent

- Pour l’aperçu seul, comparer avec `afb71eca`, puis créer un commit de restauration à partir de son contenu. Conserver l’historique et ne pas modifier la branche de production.
- Avant tout essai de migration sur une base isolée, prendre un instantané de la copie de test et relever les versions des fonctions et de l’interface. Laisser les tâches sortantes suspendues.
- En cas d’écart, couper l’accès à la copie, rétablir son instantané et les versions correspondantes des fonctions et de l’interface. Rejouer les tests avant de rouvrir l’accès à la copie. Ne pas réactiver les anciens points d’accès sur le site en ligne pour dépanner l’aperçu.

## Mesure après une éventuelle mise en ligne

Pendant quatre semaines, comptabiliser par métier et appareil les demandes reçues, les demandes qualifiées, les inscriptions réglées et les dépenses Google Ads. Dédupliquer les inscriptions à partir des enregistrements internes. Le coût par inscrit correspond aux dépenses divisées par le nombre d’inscriptions réglées attribuables. Si le nombre est nul, laisser le coût indéterminé. Ne jamais inclure les coordonnées ou les codes élèves dans les liens ou les événements de mesure.

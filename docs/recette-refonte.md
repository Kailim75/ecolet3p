# École T3P · Recette du 26 décembre 2026

**Brouillon de travail. Aucune publication, migration distante ou activation de paiement.** La branche réunit la refonte du brouillon nº 55 et les changements de la branche principale jusqu’à 425d3a1. Conserver les protections d’aperçu.

## Contrôle avant mise en ligne et retour arrière

1. Relever les versions du site effectivement servi, des fonctions et de la base sur l’hébergeur. Garder l’artefact précédent restaurable et vérifier sa remise en service sur copie. Le dernier commit GitHub peut différer de la version servie.
2. Vérifier la convention d’adhésion à un médiateur de la consommation et son référencement en vigueur. Renseigner les coordonnées vérifiées dans `src/data/mediation.json` et dans les deux générateurs Campus. Après compilation, exécuter `node scripts/controle-mediation.mjs`. Un échec interdit de valider la recette de publication. Ce contrôle manuel ne bloque pas la construction des aperçus. Relire les PDF générés et comparer les coordonnées à la convention.
3. Vérifier sur copie le classement des dossiers dans Campus, puis les contrôles de disponibilité et la sauvegarde du créneau côté site avant de remplacer les fonctions. Tester les deux versions de l’application avec les données après migration. Ne passer en production qu’après décision explicite.
4. Vérifier les anciennes adresses d’annonces sur téléphone et ordinateur. Les redirections conservent les paramètres de campagne autorisés et les sections publiques. Les autres paramètres sont écartés. Tester les préférences séparées d’audience et de publicité. Contrôler une seule conversion par demande enregistrée, aucun événement après refus et aucun envoi publicitaire pour les essais.
5. Si les formulaires, les résultats ou les documents régressent, arrêter le déploiement. Revenir aux artefacts compatibles vérifiés à l’étape 1. Conserver les dossiers reçus, les identifiants de demande et la file de transmission. Ne jamais vider ou rejouer toute la file. Vérifier les événements par identifiant avant toute reprise ciblée. Ne pas restaurer une base ancienne sur les inscriptions récentes.

## Parcours à vérifier sur la copie

| Cas | Résultat attendu |
| --- | --- |
| Catalogue → VTC en soirée | Le formulaire garde la date du soir. Quand seul le jour est disponible, une alerte et un lien distinct permettent de changer de rythme. |
| Page Taxi 92 → première carte | Le département préparé vaut 92. L’élève peut le modifier indépendamment de son adresse. |
| Renouvellement ou mobilité | Adresse et carte professionnelle exigées sur les trois points d’entrée. Une demande de rappel ne requiert que quatre coordonnées. |
| Veille, puis minuit à Paris | Fermer la session sur l’accueil, le catalogue et la fiche, y compris si le formulaire est déjà ouvert. Une place perdue ou un tarif différent bloque la demande. |
| Accompagnement individuel | Le formulaire de contact affiche le motif et les 290 €. La personne peut modifier le texte avant l’envoi. |
| Guide | Le lien direct reste disponible. Une erreur de messagerie ne produit aucune annonce de succès. Une nouvelle tentative est possible. |
| Première visite | Vérifier les boutons sans toucher au bandeau, puis le refus, l’acceptation et les préférences en pied de page. Contrôler aussi le clavier ouvert sur iPhone et Android. |

Compiler avec un planning de test et sans secrets du centre. Relancer Vitest, TypeScript, ESLint et le rendu des 122 pages. Les mesures Lighthouse à froid utilisent un serveur local avec compression et des dates simulées. L’aperçu désactive volontairement l’indexation. Ne pas comparer son score SEO avec celui du site public.

## Planning et catalogue de janvier et février 2027

Sur la copie du planning du 26 décembre, vérifier les huit sessions suivantes depuis l’accueil, le catalogue et les fiches. Les places restent à confirmer au moment de la demande.

| Formation | Dates incluses | Prix | Durée |
| --- | --- | --- | --- |
| Formation continue VTC | 11 et 12 janvier | 170 € | 14 h |
| Initiales Taxi, VTC et moto-taxi en soirée | 11 au 22 janvier | 990 € chacune | 41 h |
| Mobilité Taxi 75 | 18 au 22 janvier | 440 € | 35 h |
| Formation continue Taxi | 21 et 22 janvier | 250 € | 14 h |
| Initiale VTC en soirée | 8 au 19 février | 990 € | 41 h |
| Initiale VTC en journée | 15 au 19 février | 990 € | 30 h de cours |

Les trois soirées de janvier sont les seules initiales manuelles admises. Le candidat doit déclarer être déjà inscrit à l’écrit. Le centre doit vérifier cette déclaration. Conserver les dossiers des trois journées de janvier hors du planning proposé. Si une soirée est ensuite sélectionnée dans Campus, contrôler le rapprochement de la date manuelle avant de valider la synchronisation.

Le programme du soir à 990 € comprend 35 h de cours, 2 h de conduite et 4 h d’examen blanc. Les passerelles en salle coûtent 665 € pour 14 h vers Taxi, 7 h vers VTC ou moto-taxi. La formation PMR coûte 290 € pour 14 h. Les offres à distance sont indépendantes.

1. Sur une copie isolée de Campus, exécuter [le contrôle du catalogue](integration-crm/controle-catalogue.sql) puis [le contrôle des quatre sessions du soir](integration-crm/controle-soirees.sql). Le premier simule la correction de six fiches sur sept et liste les écarts des sessions rattachées. Le second simule le passage de 40 à 41 h des quatre soirées proposées en salle. Chacun annule sa transaction. Vérifier séparément les sessions sans référence, les tarifs particuliers et le rattachement de la journée VTC de janvier. Aucune réécriture des conventions existantes.
2. Sur une copie du site, appliquer la migration `20261226100000_crm_session_terms.sql` après celles du 25 décembre. Rejouer un instantané complet pour remplir les durées. Comparer les contrôles de `guard_public_registration` avec `src/data/tarifs.json`. Exécuter également `supabase/tests/crm_sessions.sql`.
3. Vérifier le refus d'une demande si la durée, la date, le prix ou le lien Campus change en cours de saisie. Contrôler aussi les doublons, le dernier soir avant la formation et la fermeture à minuit à Paris.

## Recette des services sur des copies isolées

1. Rejouer les migrations du site en ordre chronologique dans une base de recette sans webhooks. Les fichiers `supabase/tests/alma_authorizations.sql`, `supabase/tests/public_registration_sessions.sql` et `supabase/tests/registration_session_snapshot.sql` reviennent en arrière en fin de test. Vérifier également l’accès aux résultats, les rendez-vous et les changements de session. Le barème de `guard_public_registration` suit les tarifs de formation continue et de mobilité de `src/data/tarifs.json`. Maintenir les deux ensemble.
2. Installer la migration du créneau avant de changer l’expéditeur CRM. Préparer les fonctions `create-alma-payment`, `push-crm-leads`, `exam-results-v2` et `send-lead-magnet-guide` avec leurs dépendances. Utiliser uniquement des destinations fictives en recette. Tester un échec et une nouvelle demande du guide. La réponse du prestataire atteste la prise en charge du message, sans garantie de réception.
3. Sur une copie de T3P Campus, suivre [la procédure de classement des coordonnées](integration-crm/README.md). Le récepteur actuel refuse les nouvelles clés. Sans le correctif CRM, les informations supplémentaires restent dans le message. Vérifier une création, une nouvelle tentative du même événement et une fiche existante sans écrasement.
4. En aperçu Tag Manager isolé, vérifier le déclencheur du numéro de téléphone. Après refus, attendre zéro événement. Après acceptation, attendre un seul événement par clic sur chaque emplacement. Rechercher un éventuel déclencheur supplémentaire sur les liens téléphoniques. Garder les conversions d’essai hors des comptes de production.
5. Avant toute décision de lancement, contrôler les places auprès du centre, la durée de conduite prévue au contrat, les horaires de formation et le calendrier CMA. Les places changent entre deux consultations.

## Règlement à l’initiative du centre

Le catalogue propose une simulation anonyme en 2, 3 ou 4 fois. La création d’un premier paiement pour une formation autofinancée en salle est limitée à quatre échéances. Le serveur vérifie chaque montant et chaque date du plan retourné, l’absence de frais et d’intérêts client, le plafond de la première échéance (30 %) et le montant total. Le centre doit contrôler séparément les dates de prélèvement, leur cohérence avec la progression de la formation, le contrat signé et les délais applicables à la vente, y compris à distance. En cas d’écart, suspendre la demande.

Sur le serveur du centre uniquement, un opérateur habilité vérifie le dossier confirmé, la session et les justificatifs. Le service appelle `public.issue_alma_authorization` avec les identifiants de demande et de session, la référence d’offre, le total en centimes, la référence et la date de signature du contrat, la référence de l’échéancier validé, le premier instant de paiement permis, l’expiration et le tableau JSON obligatoire `p_approved_plan`. Fournir quatre objets contenant exactement `due_date` (jour à Paris au format AAAA-MM-JJ) et `purchase_amount` (entier positif en centimes). Les dates sont strictement croissantes. Seul le jour de la première échéance permet de consommer le code, dans la fenêtre autorisée. Le contrôle automatique impose au minimum minuit à Paris à J+11. Saisir une échéance plus tardive lorsque le dossier l’exige. Ne jamais placer la clé de service dans le site.

Le code de 64 caractères est rendu une fois. Le remettre au seul titulaire par un canal privé. Il se saisit dans `/paiement#dossier`, jamais dans une URL. Seule l’empreinte est conservée. L’autorisation ne s’applique plus après modification du dossier ou de la session, expiration ou révocation. Elle est consommée avant l’appel à Alma. En cas de retour incertain, rapprocher la demande avec Alma avant toute autre intervention. Un retour navigateur ne confirme aucun règlement.

Le mode réel nécessite le réglage serveur explicite `ALMA_MODE=live` et une clé de production. Une clé réelle seule laisse ce mode désactivé. Les domaines de redirection sont contrôlés par environnement. Le mode de test du prestataire accepte des commandes fictives avec une clé de test et n’accède à aucun dossier réel. Pour contrôler le parcours complet avec code, utiliser une base et un transport Alma simulés, comme dans les tests. Les prévisualisations publiques refusent les codes. Vérifier les paramètres marchand et les préfixes des clés avant toute activation. Le code de cette branche ne crée ni contrat, ni échéancier, ni envoi automatique de code.

## Préinscriptions et paiement en local le 26 décembre

Sur des copies isolées, vérifier que le motif de la demande reste en première ligne et que les champs du dossier restent à la fin du message. Le libellé d’essai vient après le motif. Ce libellé ne désactive aucun envoi à lui seul. Couper les transports externes et utiliser exclusivement des données fictives.

À 390 et 1 440 pixels, les formulaires ont produit 20 préinscriptions et deux demandes de rappel. La copie de Campus a classé les 20 adresses et les six numéros de carte professionnelle attendus. Les 22 renvois ont conservé les mêmes fiches. Ces vérifications couvrent la file d’attente, l’expédition et le traitement de la demande. Le déclenchement planifié et les accès distants restent à vérifier sur un environnement dédié.

1. Sur une copie jetable, installer la migration `20261226140000_alma_payment_trace.sql` après les migrations précédentes et avant de changer `create-alma-payment`. Exécuter `supabase/tests/alma_authorizations.sql` et `supabase/tests/alma_payment_trace.sql`. Vérifier les droits du service, l’usage unique du code et l’impossibilité de réutiliser une facture ou un identifiant de paiement.
2. Pour un règlement rattaché à une facture, vérifier dans Campus le centre, le titulaire, le montant, le solde et les règlements en cours. Depuis le service du centre, appeler `issue_alma_authorization_for_invoice` avec les mêmes arguments que `issue_alma_authorization` et l’identifiant UUID `p_facture_id` en dernier. Cet identifiant ne vient jamais du navigateur. Les codes émis sans facture conservent le rapprochement manuel.
3. Vérifier que la création conserve la référence de la facture et que `record_alma_pending_payment` inscrit l’identifiant Alma et la date avant la redirection. Cette trace signale une demande en attente. Un échec de l’écriture ou une réponse contradictoire bloque le lien. Si le code a été consommé, contrôler le dossier auprès du prestataire avant toute nouvelle tentative.
4. Sur les deux formats, simuler les échéanciers en quatre fois à 170 €, 250 €, 440 € et 990 €, un double clic, le retour arrière, un refus et une annulation. Aucun retour navigateur ne doit valider un encaissement. Avant activation, vérifier séparément que les notifications du compte marchand arrivent dans Campus, que le serveur y contrôle le paiement et qu’un second envoi ne crédite pas deux fois la facture. Les simulations locales ne permettent pas de vérifier la configuration du compte ni l’éligibilité.

## Contrôles supplémentaires du 25 décembre

À 390 et 1 440 pixels, les 28 formulaires valides ont produit 28 événements et 28 nouvelles fiches de test. Chaque événement a été rejoué sans nouvelle fiche ni historique supplémentaire. Quatre essais ont vérifié le blocage d’une demande incomplète ou d’une session complète. Les horaires ont été conservés après déplacement du planning. La base locale reproduit la file et le traitement SQL des événements avec des tables annexes simplifiées. Les transports sont simulés.

Le formulaire de règlement à 990 € a été essayé sur les deux formats. Le serveur a été testé avec deux dossiers fictifs à 990 € et 170 €. Le point d’entrée de test `handleSandboxFixture` reçoit le transport et la fonction de vérification en paramètres. Il n’est exposé par aucune route HTTP. Les scénarios couvrent le refus de quatorze réponses incohérentes par dossier et l’absence de seconde utilisation du code. Ces essais ne vérifient ni l’éligibilité du marchand, ni la redirection effective chez Alma, ni le statut financier final. Aucun appel au prestataire.

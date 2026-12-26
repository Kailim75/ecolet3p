# École T3P · Recette du 25 décembre 2026

**Brouillon de travail. Aucune publication, migration distante ou activation de paiement.** La branche réunit la refonte du brouillon nº 55 et les changements de la branche principale jusqu’à 425d3a1. Conserver les protections d’aperçu.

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

## Contrôles supplémentaires du 25 décembre

À 390 et 1 440 pixels, les 28 formulaires valides ont produit 28 événements et 28 nouvelles fiches de test. Chaque événement a été rejoué sans nouvelle fiche ni historique supplémentaire. Quatre essais ont vérifié le blocage d’une demande incomplète ou d’une session complète. Les horaires ont été conservés après déplacement du planning. La base locale reproduit la file et le traitement SQL des événements avec des tables annexes simplifiées. Les transports sont simulés.

Le formulaire de règlement à 990 € a été essayé sur les deux formats. Le serveur a été testé avec deux dossiers fictifs à 990 € et 170 €. Le point d’entrée de test `handleSandboxFixture` reçoit le transport et la fonction de vérification en paramètres. Il n’est exposé par aucune route HTTP. Les scénarios couvrent le refus de quatorze réponses incohérentes par dossier et l’absence de seconde utilisation du code. Ces essais ne vérifient ni l’éligibilité du marchand, ni la redirection effective chez Alma, ni le statut financier final. Aucun appel au prestataire.

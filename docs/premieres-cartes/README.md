# Premières cartes VTC, Taxi et moto-taxi

Les trois adresses restent `/formations/vtc`, `/formations/taxi` et `/formations/vmdtr`. Ce lot reprend la présentation des formations continues. L’accueil reprend la même promesse pour les premières cartes en salle. Les offres de passerelle et la location pour candidat libre restent distinctes.

## Comment mettre les fiches à jour

| Élément | Où le modifier |
|---|---|
| Prix en salle et volume horaire | `src/data/tarifs.json` pour `initiale` et `dureeInitialeHeures` |
| Théorie à distance, quiz et liens vers T3P Campus | `src/data/t3pCampus.json` |
| Matières et objectifs pédagogiques | `src/data/programmesInitiaux.json` |
| Exemples par métier et lectures conseillées | `src/data/initialCourses.ts` |
| Titres et descriptions | `src/data/seoPages.json` |
| Dates des stages et disponibilités | Planning public alimenté par le CRM. Aucune date dans le HTML compilé. |
| Dates limites de l’écrit | `src/components/preview52/schedule.ts`, calendrier CMA à vérifier chaque année |
| Paiement | Avant toute modification du prix, contrôler aussi le catalogue Alma et la validation côté serveur. Un paiement ne réserve pas de place. |

En salle, le tarif de 990 € inclut les cours, le premier examen, la conduite et le véhicule d’examen. Le volume de 35 h provient du catalogue et reste dans le programme. L’école évalue les acquis par quiz. En ligne, les 596 € incluent la théorie et le premier examen. La conduite et le véhicule font l’objet d’un devis séparé.

## Demander une place

La demande est possible jusqu’à la veille du premier cours, heure de Paris, selon disponibilité. Cette règle est aussi appliquée au moment de l’envoi. Si la date CMA est dépassée, la fiche demande si le dossier est validé. Un candidat qui attend un autre examen peut demander les dates à venir. L’alerte et le rappel restent indépendants de la demande d’inscription.

## Contrôles sur la compilation

- Six parcours en Chromium, en 390 × 844 et 1 440 × 900. Cours de jour et du soir, navigation vers les tarifs, le programme et la formule en ligne. Ouverture et fermeture des formulaires de place, d’alerte, de rappel, de devis et du paiement en simulation.
- Sans JavaScript, l’adresse directe sert le titre, le prix, les sept modules, les conditions, l’examen, les questions fréquentes et le téléphone. Les disponibilités sont vérifiées avec JavaScript. Le déploiement devra respecter les fichiers par adresse, sans renvoyer automatiquement la page d’accueil.
- Vérification des scénarios de planning complet, erreur de chargement puis nouvel essai, date CMA dépassée et date ouverte. Vérification du prix et du métier dans la confirmation de paiement simulé.
- Les douze captures comparent le même état sans session dans les deux versions. Les mesures de performance utilisent au contraire une session disponible fictive. Aucun dossier élève, paiement, évènement publicitaire ni demande de rappel réels.

Un essai d’ouverture du paiement moto-taxi sur ordinateur a dépassé le délai de dix secondes après un déplacement dans la page. La reprise isolée du parcours est passée, ainsi que cinq ouvertures successives après stabilisation du défilement. Aucune transaction réelle n’a été effectuée.

## Mesures mobiles

| Fiche | Performance mobile | Accessibilité | Contenu principal |
|---|---:|---:|---:|
| Continue Taxi | 100 · 100 · 100 · 100 · 100 | 100 | 1,43 s |
| Initiale VTC | 100 | 100 | 1,43 s |
| Initiale Taxi | 100 | 100 | 1,43 s |
| Initiale moto-taxi | 100 | 100 | 1,43 s |

[Résultats GitHub](https://github.com/Kailim75/ecolet3p/actions/runs/51606974219). Cinq chargements à froid pour la formation continue Taxi, une mesure par fiche initiale. La durée indiquée est le maximum observé pour le contenu principal.

Le contrôle utilise Chrome avec Lighthouse 13.9.1 mobile, 4G lente simulée et CPU × 4, serveur local gzip et planning fictif. Chaque mesure utilise un navigateur neuf. Le script de mesure reste sur la [branche de contrôle](https://github.com/Kailim75/ecolet3p/blob/c75c1fa43aea7ce696577af0f89ad20db832d241/.github/mesure/taxi.mjs).

La note SEO de l’aperçu est limitée à 69 par la directive de non-indexation. La simulation hors réseau du domaine public donne 92 sur chacune des trois fiches. Ces essais ne mesurent ni un téléphone physique ni les délais des services de production. Vérifier le routage, les conditions commerciales et les performances réelles avant une éventuelle mise en ligne.

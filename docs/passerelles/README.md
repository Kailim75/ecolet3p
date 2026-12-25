# Passerelles VTC, Taxi et moto-taxi à Montrouge

Ce lot s’appuie sur le brouillon #46. La page /passerelle-vtc-taxi reste accessible et propose les trois métiers. Ses liens avec ?metier=vtc, ?metier=taxi ou ?metier=vmdtr continuent de fonctionner avec JavaScript. Sans JavaScript, l’ancienne adresse affiche le choix du métier. Les trois nouvelles adresses servent directement les fiches complètes.

| Métier visé | Accès direct | Durée en salle | Captures mobiles | Captures ordinateur |
|---|---|---:|---|---|
| VTC | /passerelles/vtc | 7 h | [Avant](avant-vtc-mobile.jpg) · [Après](apres-vtc-mobile.jpg) | [Avant](avant-vtc-ordinateur.jpg) · [Après](apres-vtc-ordinateur.jpg) |
| Taxi | /passerelles/taxi | 14 h | [Avant](avant-taxi-mobile.jpg) · [Après](apres-taxi-mobile.jpg) | [Avant](avant-taxi-ordinateur.jpg) · [Après](apres-taxi-ordinateur.jpg) |
| Moto-taxi | /passerelles/vmdtr | 7 h | [Avant](avant-vmdtr-mobile.jpg) · [Après](apres-vmdtr-mobile.jpg) | [Avant](avant-vmdtr-ordinateur.jpg) · [Après](apres-vmdtr-ordinateur.jpg) |

Les captures montrent un planning vide de test pour comparer les deux versions dans les mêmes conditions. Elles ne renseignent pas sur les disponibilités réelles.

## Points de contrôle pour l’école

- Le candidat choisit le métier qu’il souhaite exercer. Il prépare les deux matières spécifiques puis la pratique. Conditions et délais d’admissibilité selon le [règlement de la CMA Île-de-France, article III.4](https://www.cma-idf.fr/sites/default/files/2024-12/R%C3%A8glement%20taxiVTCVMDTR_decembre2024.pdf#page=5). Les liens vers les épreuves officielles sont aussi dans les programmes.
- La demande de place à l’école reste ouverte jusqu’à la veille, heure de Paris, sous réserve de disponibilité. La date de clôture de la CMA se vérifie séparément. Si elle est passée, le formulaire demande confirmation du dossier. En cas de doute sur l’admissibilité, il propose de demander conseil.
- En salle, les 665 € comprennent les cours, le premier examen, la conduite et le véhicule d’examen. En ligne, les 396 € comprennent la théorie et le premier examen. Pour ce premier passage, conduite et véhicule sont sur devis. Les deux formules prévoient le retour en cours après un premier échec à l’écrit et le véhicule au deuxième passage après un premier échec à la conduite. Les nouveaux frais CMA restent à la charge de l’élève.
- Les durées et le prix en salle proviennent de src/data/tarifs.json. Le tarif en ligne et les liens vers le quiz proviennent de src/data/t3pCampus.json. Les matières sont partagées avec les premières cartes dans src/data/programmesInitiaux.json. Les prix de paiement sont également contrôlés dans le catalogue Alma.
- Les places sont lues dans le planning public, puis revérifiées avant l’envoi. Les identifiants de formation restent passerelle-vtc, passerelle-taxi et passerelle-vmdtr. Le libellé complet et le format du devis sont conservés dans le message destiné à l’école. La transmission CRM, le suivi des conversions et les choix de cookies gardent les mécanismes existants.

## Mesures mobiles du 24 décembre 2026

Lighthouse 13.9.1 en profil mobile standard sur les trois accès directs. Chaque mesure utilise un navigateur Chrome neuf et un cache vide. Le serveur local sert les fichiers compilés avec gzip. Le planning fictif contient huit places libres. Chaque essai vérifie le métier, la photo, la date, les places et l’action de demande. Les séries ci-dessous incluent tous les scores dans l’ordre.

| Métier | Première version, 5 essais | Même code, 7 essais | Version allégée, 7 essais | Ajustement petits écrans, 5 essais | Version finale, 7 essais | LCP maximal final | Transfert final |
|---|---|---|---|---|---|---:|---:|
| VTC | 80 · 100 · 100 · 100 · 100 | 98 · 100 · 100 · 100 · 100 · 100 · 100 | 75 · 100 · 100 · 100 · 100 · 100 · 100 | 99 · 100 · 100 · 100 · 100 | 100 · 100 · 100 · 100 · 100 · 100 · 100 | 1,43 s | 143,2 ko |
| Taxi | 100 · 100 · 100 · 100 · 100 | 72 · 100 · 100 · 100 · 100 · 100 · 100 | 100 · 100 · 100 · 100 · 100 · 100 · 100 | 89 · 100 · 100 · 100 · 100 | 83 · 100 · 100 · 100 · 100 · 100 · 100 | 1,50 s | 143,3 ko |
| Moto-taxi | 72 · 100 · 100 · 100 · 100 | 81 · 100 · 100 · 100 · 100 · 100 · 100 | 92 · 100 · 100 · 100 · 100 · 100 · 100 | 93 · 100 · 100 · 100 · 100 | 87 · 100 · 100 · 100 · 100 · 100 · 100 | 1,50 s | 143,4 ko |

[Série 1](https://github.com/Kailim75/ecolet3p/actions/runs/51611803651) · [Série 2](https://github.com/Kailim75/ecolet3p/actions/runs/51612242582) · [Version allégée](https://github.com/Kailim75/ecolet3p/actions/runs/51613016819) · [Petits écrans](https://github.com/Kailim75/ecolet3p/actions/runs/51613643593) · [Version finale](https://github.com/Kailim75/ecolet3p/actions/runs/51614081800)

Le premier essai a parfois ralenti sur les machines de contrôle. Le calcul du rendu et l’exécution des scripts ont contribué au temps de blocage. L’origine exacte de ces variations de durée reste incertaine. La version allégée réutilise le HTML généré au moment de la compilation et charge React à l’ouverture d’un formulaire. Sur Taxi, les scripts et styles initiaux compressés sont passés de 141 à 29 ko. Les photos et les polices sont comptées dans le transfert total du tableau.

Un [contrôle supplémentaire VTC](https://github.com/Kailim75/ecolet3p/actions/runs/51613461601) sur une autre machine a donné 90 · 100 · 100 · 100 · 100. Ce contrôle et les deux dernières séries laissent vingt secondes de repos à la machine après les installations, avant d’ouvrir Chrome. Aucun chargement de la page ne précède les mesures. La version finale corrige également la position du programme après l’arrivée des polices et des places. Le critère de validation est de cinq notes consécutives à 90/100 au minimum pour chaque métier. Les sept résultats de la dernière série sont conservés, y compris les premières ouvertures.

Sur les 21 chargements finaux, 19 ont atteint au moins 90/100 en performance. Les six derniers chargements de chaque métier ont obtenu 100/100. Le premier essai Taxi a donné 83 et le premier essai moto-taxi 87. Il reste donc une variabilité au démarrage.

L’accessibilité Lighthouse est de 100/100 sur les 21 mesures. Cela ne vaut pas certification de conformité. Sur le serveur local, la consigne de non-indexation de l’aperçu limite la note SEO à 69/100. En configuration de domaine simulée, les trois pages obtiennent 92/100. La récupération de robots.txt a échoué pendant cette simulation.

La vérification porte sur des appareils simulés et des données de démonstration. L’audit SEO séparé utilise une copie locale avec le nom de domaine simulé et toutes les requêtes interceptées. Les résultats ne prédisent ni la latence du serveur de production, ni celle du planning réel.

## Vérification des parcours

- Compilation de 108 pages. Vérification TypeScript, ESLint et 289 tests automatisés sur 19 fichiers.
- Chromium en 390 × 844 et 1 440 × 900. Deux choix de session par métier, programmes, tarifs, accès, FAQ, menu, rappel, alerte, devis et simulation de paiement. Vérifications complémentaires à 320 pixels et contrôle des liens de contact à 768 pixels.
- Planning complet, vide ou indisponible, nouvelle tentative, clôture CMA, disparition de la dernière place, refus des cookies, échec d’enregistrement puis reprise et double clic. Les réponses aux demandes sont simulées en mémoire. Aucun contact extérieur, aucun paiement, aucune inscription réelle.
- Sans JavaScript, la fiche dédiée affiche le métier, les prix, le programme, l’examen et le téléphone. Les dates, les formulaires et les places nécessitent JavaScript. Les dimensions 320, 360, 390, 412, 768 et 1 440 pixels sont couvertes par le contrôle des liens vers le programme.
- Avant une mise en ligne future, vérifier que l’hébergeur sert bien le HTML propre à chaque adresse, que la configuration du planning public est présente et que les liens utilisent les adresses dédiées. Aucune mise en ligne ne fait partie de ce lot.

## Premier chargement mobile du 25 décembre 2026

Sur la base de #47, les fiches reportent la mise en page des sections hors écran en conservant la position des ancres. Les formats de dates et de prix sont créés à la demande. Quand le planning répond vite, il remplace la carte de contact en une seule fois. Une actualisation invalide tout ancien choix avant de proposer une nouvelle date.

| Passerelle | Premier essai #47 | Cinq essais consécutifs, dans l’ordre | Blocage au premier essai | Affichage principal maximal |
|---|---:|---|---:|---:|
| Taxi | 83 | 99 · 100 · 100 · 100 · 100 | 99 ms | 1,51 s |
| Moto-taxi | 87 | 100 · 100 · 100 · 100 · 100 | 9 ms | 1,43 s |

[Journal des dix mesures](https://github.com/Kailim75/ecolet3p/actions/runs/51793866551). Lighthouse 13.9.1 mobile, sur fichiers compilés servis localement avec compression gzip. Un ordinateur virtuel par fiche. Chaque essai ouvre un nouveau Chrome, profil et cache vierges. La première navigation est comptée, sans visite préalable. Le contrôle automatique exige la photo, le titre, le planning de démonstration avec huit places et le bouton de demande. Accessibilité Lighthouse 100/100 sur les dix ouvertures. Les conditions réseau du site public et du planning réel ne sont pas mesurées.

108 contrôles Chromium sur les liens directs, la navigation, le formulaire, le focus et l’historique à 320, 390 et 1 440 pixels. Contrôle du planning lent, vide, complet et de la reprise après erreur. L’audit des liens vérifie désormais les articles issus des catalogues des formations initiales et passerelles, en plus des liens écrits dans les composants.

Brouillon uniquement. Aucune fusion ni publication.

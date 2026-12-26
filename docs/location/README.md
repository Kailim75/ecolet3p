# Location d’un véhicule d’examen

Brouillon du 25 décembre 2026 à la suite de #49. Captures sur la compilation locale, à 390 × 844 et 1 440 × 900. Aucun changement de production.

L’[ancienne page commune sur mobile](avant-mobile.jpg) et [sur ordinateur](avant-ordinateur.jpg) proposait trois demandes sur la même page. L’adresse `/services/location-vehicule-examen` permet désormais de choisir le métier ou de faire directement une demande si la convocation est disponible.

| Candidat libre | Prix | Fiche | Aperçu mobile | Aperçu ordinateur |
|---|---:|---|---|---|
| VTC | 189 € | `/services/location-vehicule-examen/vtc` | [VTC mobile](apres-vtc-mobile.jpg) | [VTC ordinateur](apres-vtc-ordinateur.jpg) |
| Taxi | 249 € | `/services/location-vehicule-examen/taxi` | [Taxi mobile](apres-taxi-mobile.jpg) | [Taxi ordinateur](apres-taxi-ordinateur.jpg) |
| Moto-taxi | 299 € | `/services/location-vehicule-examen/vmdtr` | [Moto-taxi mobile](apres-vmdtr-mobile.jpg) | [Moto-taxi ordinateur](apres-vmdtr-ordinateur.jpg) |

## Parcours vérifiés

- Chaque offre reprend les prestations de l’ancienne page, dont les 2 h de conduite préparatoire, le véhicule et l’accompagnement à l’épreuve. Les visuels du dépôt ont été convertis en WebP et portent la mention « Photo d’illustration ». Ils ne désignent aucun modèle garanti.
- Les élèves en salle sont invités à vérifier leur prise en charge. Les élèves en ligne disposent d’un lien distinct vers le devis de pratique du premier passage. Le métier reste modifiable dans le message.
- Le guide, le menu et l’ancienne adresse avec `?metier=` permettent de rejoindre la bonne fiche. Un métier inconnu renvoie au choix. Le métier de la fiche l’emporte sur une campagne contradictoire. Les liens ne recopient que les paramètres de campagne autorisés.
- La demande vérifie les quatre coordonnées et les trois informations de la convocation. Au moment de l’envoi, la date et l’heure de Paris doivent toujours être à venir. L’école confirme ensuite la disponibilité. Aucune réservation ni aucun paiement immédiat.
- Échec simulé, reprise avec le même identifiant et refus du doublon sans seconde confirmation. Les 27 requêtes d’écriture des scénarios réseau sont interceptées localement. Pas de contact réel, de transaction ni de conversion publicitaire envoyée.
- 1 007 vérifications réussies sur Chromium 158. Les parcours complets couvrent 320 × 640, 390 × 844 et 1 440 × 900. La largeur et l’accès au bouton sont vérifiés sur 12 formats au total, avec contrôle du menu, de la navigation clavier, du rappel, des cookies, des devis et du rendu sans JavaScript.
- 70 vérifications complémentaires sur les formations continues, passerelles et mobilités après mutualisation de la barre mobile et des contacts. Compilation de 114 pages, 920 tests automatisés réussis dans 71 fichiers, vérification TypeScript et ESLint des fichiers concernés.

## Premier chargement mobile

[Mesures GitHub Actions](https://github.com/Kailim75/ecolet3p/actions/runs/51797510251) · [Script de contrôle](https://github.com/Kailim75/ecolet3p/blob/4d89e64752424a9a9bde07e691e3bb399b9793dd/.github/mesure/froid.mjs)

Lighthouse 13.9.1, profil mobile standard, deux machines distinctes par métier, cinq processus Chrome successifs sur chaque machine. Profil neuf et cache vide pour chaque visite. Aucun accès préalable au site. Le contrôle vérifie le titre, le tarif, la durée de conduite, le bon véhicule sur le bouton de demande, l’image et le menu actif. Seuil minimal exigé pour chaque visite de la série, 90/100. Tous les essais sont inclus.

| Fiche | Performance dans l’ordre | LCP maximal¹ | Blocage maximal | CLS maximal | Accessibilité minimale |
|---|---|---:|---:|---:|---:|
| Taxi · machine 1 | 100 · 100 · 100 · 100 · 100 | 1,21 s | 0 ms | 0,004 | 100/100 |
| Taxi · machine 2 | 100 · 100 · 100 · 100 · 100 | 1,21 s | 0 ms | 0,004 | 100/100 |
| Moto-taxi · machine 1 | 100 · 100 · 100 · 100 · 100 | 1,59 s | 0 ms | 0,004 | 100/100 |
| Moto-taxi · machine 2 | 100 · 100 · 100 · 100 · 100 | 1,59 s | 0 ms | 0,004 | 100/100 |
| VTC · machine 1 | 100 · 100 · 100 · 100 · 100 | 1,51 s | 0 ms | 0,004 | 100/100 |
| VTC · machine 2 | 100 · 100 · 100 · 100 · 100 | 1,51 s | 0 ms | 0,004 | 100/100 |

¹ Temps d’affichage de l’élément principal, arrondi au centième supérieur. Le CLS mesure les décalages de mise en page.

Le test utilise les fichiers compilés servis localement avec compression gzip. Le navigateur et le pilote de test utilisent des cœurs distincts quand la machine le permet. Seuls les binaires de Chrome sont lus avant le premier essai. Les résultats décrivent ce contexte de laboratoire. L’hébergement public, les téléphones physiques et la réception des demandes par le CRM réel restent en dehors de ce contrôle.

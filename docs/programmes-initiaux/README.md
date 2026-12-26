# Première carte Taxi et moto-taxi

Les pages `/formations/taxi` et `/formations/vmdtr` présentent le programme des cours puis le déroulement des épreuves de la Chambre de métiers et de l’artisanat (CMA). Ce lot porte sur les programmes et les explications liées à l’examen. Il ne modifie ni les dates de session, ni le montant dû, ni le fonctionnement des demandes. Le modèle complet des premières cartes reste à reprendre.

## Mettre à jour les cours

Dans `src/data/programmesInitiaux.json`, les cinq matières de la partie `common` sont partagées. Les parties `taxi.modules` et `vmdtr.modules` donnent les deux modules propres à chaque métier. Les intitulés et les sujets de cours sont repris à la fois dans la page affichée et dans le HTML généré. Conserver l’ordre A à G.

Pour le moto-taxi, l’école aborde les statuts, la fiscalité, les assurances, les tarifs et les plateformes dans les cours. Les libellés des épreuves F et G couvrent aussi la sécurité à moto et la prise en charge du passager. Les règles de l’examen et les barèmes sont présentés séparément dans `src/components/formations/ExamProgramSection.tsx`. Pour une évolution du référentiel, vérifier aussi les réponses aux questions fréquentes des deux fiches.

Les stages de renouvellement gardent leur [programme en quatre modules](../renouvellements/README.md).

## Sources consultées en France le 24 décembre 2026

- [Examen Taxi, arrêté du 6 avril 2017, article 2](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049335667) et [article 3](https://www.legifrance.gouv.fr/loda/id/JORFTEXT000034379046).
- [Examen VMDTR, arrêté du 16 février 2018, article 2](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000049335664/) et [article 3](https://www.legifrance.gouv.fr/loda/article_lc/LEGIARTI000036834380).
- [Service Public, devenir chauffeur de taxi](https://entreprendre.service-public.gouv.fr/vosdroits/F21907), [autorisations de stationnement](https://mesads.beta.gouv.fr/reglementation) et [conditions selon le mode d’exploitation](https://www.val-de-marne.gouv.fr/Vos-demarches/Professions-et-activites-reglementees/Taxis-transport-motorise-a-2-ou-3-roues/Taxis-et-vehicules-Motorises-deux-et-trois-roues).
- [Permis pour les deux ou trois roues](https://www.legifrance.gouv.fr/codes/section_lc/LEGITEXT000023086525/LEGISCTA000039677766/), [aptitude professionnelle](https://www.legifrance.gouv.fr/codes/id/LEGISCTA000030048385) et [condamnations incompatibles avec la profession](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000034389382).
- [Demander la carte professionnelle VMDTR après réussite à l’examen](https://entreprendre.service-public.gouv.fr/vosdroits/R73494).

## Contrôles à reproduire

1. Compiler le projet avec `npm run build` et servir le répertoire `dist` en local. Vérifier les URL directes des fiches et leur titre principal.
2. Cliquer sur Programme. Vérifier les cinq matières communes et les deux matières spécifiques. Sur mobile, ouvrir chaque module, puis contrôler le tableau des épreuves et la question sur l’examen CMA. Les captures avant et après montrent le même point de navigation, à 390 et 1 440 pixels de large.
3. Désactiver JavaScript. Le titre principal, le prix et les sept modules doivent rester accessibles. Le reste de la page actuelle, dont les dates et les formulaires, nécessite JavaScript.
4. Relancer les tests du dépôt avec `npx vitest run`. Les vérifications des deux groupes de modules se trouvent dans `src/test/courseActionsV6.test.tsx`.

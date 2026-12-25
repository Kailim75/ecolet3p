import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import { pageInfo } from "@/publicSite/meta";
import { Document } from "@/publicSite/Document";

export default function ReglementInterieur() {
  const title = useDynamicH1("/reglement-interieur", pageInfo("/reglement-interieur").h1);
  return <Document title={title} intro="Applicable à l'ensemble des stagiaires — Version en vigueur au 16 avril 2026"
    titles={[
      "Préambule",
      "Article 1 — Hygiène et sécurité",
      "Article 2 — Discipline générale",
      "Article 3 — Utilisation du matériel",
      "Article 4 — Sanctions disciplinaires",
      "Article 5 — Procédure disciplinaire",
      "Article 6 — Représentation des stagiaires",
      "Article 7 — Accessibilité et adaptation aux situations de handicap",
      "Article 8 — Publicité et entrée en vigueur",
      "Pages connexes"
    ]}>
      <div>
        <h2 id="rubrique-1">Préambule</h2>
        <p>
          Le présent règlement intérieur est établi conformément aux dispositions des articles L.6352-3 à L.6352-5 et R.6352-1 à R.6352-15 du Code du travail. Il s'applique à tous les stagiaires d'ECOLE T3P, quel que soit le dispositif de financement (individuel, employeur, OPCO, France Travail, Région) et le lieu de formation (présentiel ou distanciel).
        </p>
      </div>

      <div>
        <h2 id="rubrique-2">Article 1 — Hygiène et sécurité</h2>
        <p>
          Chaque stagiaire doit veiller à sa sécurité personnelle et à celle des autres en respectant les consignes générales et particulières de sécurité et d'hygiène applicables sur les lieux de formation.
        </p>
        <ul>
          <li>Interdiction de fumer ou de vapoter dans les locaux (article L.3512-8 du Code de la santé publique)</li>
          <li>Interdiction d'introduire des boissons alcoolisées ou des substances illicites</li>
          <li>Respect des consignes d'évacuation affichées et du plan d'évacuation</li>
          <li>Signalement immédiat de tout incident, accident ou comportement dangereux au référent pédagogique</li>
        </ul>
        <p>
          En cas d'accident, survenu à l'occasion ou en cours de formation, le stagiaire ou les témoins doivent immédiatement prévenir le responsable de formation.
        </p>
      </div>

      <div>
        <h2 id="rubrique-3">Article 2 — Discipline générale</h2>
        <ul>
          <li><strong>Horaires :</strong> les stagiaires doivent respecter strictement les horaires de formation. Tout retard doit être justifié au formateur.</li>
          <li><strong>Présence et assiduité :</strong> la présence à toutes les séances est obligatoire ; elle est attestée par la signature de la feuille d'émargement (demi-journée par demi-journée, ou via un système équivalent en distanciel).</li>
          <li><strong>Absences :</strong> toute absence doit être signalée et justifiée dans les plus brefs délais (certificat médical, convocation officielle, cas de force majeure). Les absences non justifiées peuvent entraîner l'impossibilité de valider la formation.</li>
          <li><strong>Tenue :</strong> une tenue correcte et adaptée au cadre professionnel est requise.</li>
          <li><strong>Comportement :</strong> respect du formateur, des autres stagiaires, du personnel et du matériel. Toute violence verbale, physique, tout harcèlement, toute discrimination entraînera l'exclusion immédiate.</li>
          <li><strong>Téléphones portables :</strong> en mode silencieux pendant les séances ; leur usage est réservé aux pauses.</li>
        </ul>
      </div>

      <div>
        <h2 id="rubrique-4">Article 3 — Utilisation du matériel</h2>
        <p>
          Les stagiaires utilisent le matériel pédagogique (supports, ordinateurs, véhicules d'examen, etc.) exclusivement dans le cadre de la formation, avec soin et selon les consignes du formateur. Toute dégradation volontaire ou résultant d'un usage non conforme engagera la responsabilité financière du stagiaire.
        </p>
      </div>

      <div>
        <h2 id="rubrique-5">Article 4 — Sanctions disciplinaires</h2>
        <p>
          Conformément à l'article R.6352-3 du Code du travail, constitue une sanction toute mesure, autre que les observations verbales, prise par le responsable de l'organisme à la suite d'un agissement considéré par lui comme fautif, que cette mesure soit de nature à affecter immédiatement ou non la présence du stagiaire dans la formation ou à mettre en cause la continuité de la formation qu'il reçoit.
        </p>
        <p>Les sanctions pouvant être prises sont, par ordre croissant :</p>
        <ul>
          <li>Avertissement écrit</li>
          <li>Blâme</li>
          <li>Exclusion temporaire de la formation</li>
          <li>Exclusion définitive de la formation</li>
        </ul>
      </div>

      <div>
        <h2 id="rubrique-6">Article 5 — Procédure disciplinaire</h2>
        <p>
          Aucune sanction ne peut être infligée au stagiaire sans que celui-ci ait été informé au préalable des griefs retenus contre lui (article R.6352-4 du Code du travail). Lorsque le responsable envisage une sanction ayant une incidence immédiate ou non sur la présence du stagiaire dans la formation, il est procédé ainsi :
        </p>
        <ul>
          <li>Convocation du stagiaire par lettre recommandée ou remise en main propre contre décharge, précisant l'objet, la date, l'heure et le lieu de l'entretien ;</li>
          <li>Entretien au cours duquel sont indiqués les motifs de la sanction envisagée et au cours duquel le stagiaire peut se faire assister par la personne de son choix (stagiaire ou salarié de l'organisme) ;</li>
          <li>La sanction ne peut intervenir moins d'un jour franc ni plus de quinze jours après l'entretien ;</li>
          <li>Notification écrite et motivée de la sanction au stagiaire.</li>
        </ul>
        <p>
          Lorsque l'agissement a rendu indispensable une mesure conservatoire d'exclusion temporaire à effet immédiat, aucune sanction définitive ne peut être prise sans que la procédure ci-dessus ait été observée.
        </p>
      </div>

      <div>
        <h2 id="rubrique-7">Article 6 — Représentation des stagiaires</h2>
        <p>
          Conformément aux articles R.6352-9 à R.6352-12 du Code du travail, pour chaque formation d'une durée supérieure à 500 heures, il est procédé à l'élection simultanée d'un délégué titulaire et d'un délégué suppléant au scrutin uninominal à deux tours. Les délégués représentent les stagiaires auprès du centre, formulent toute suggestion et présentent toute réclamation individuelle ou collective relative au déroulement de la formation, aux conditions de vie et à l'hygiène et à la sécurité.
        </p>
      </div>

      <div>
        <h2 id="rubrique-8">Article 7 — Accessibilité et adaptation aux situations de handicap</h2>
        <p>
          ECOLE T3P s'engage à rendre ses formations accessibles aux personnes en situation de handicap. Toute demande d'adaptation (aménagement de poste, supports adaptés, aménagement du temps, accompagnement humain) peut être adressée au référent handicap avant ou au début de la formation. Chaque demande est étudiée au cas par cas dans un délai de 7 jours ouvrés, en lien avec les partenaires compétents (Agefiph, Cap Emploi, MDPH). Le locaux sont <em>en cours de mise en conformité accessibilité PMR — se renseigner auprès du secrétariat pour les aménagements disponibles à date</em>.
        </p>
      </div>

      <div>
        <h2 id="rubrique-9">Article 8 — Publicité et entrée en vigueur</h2>
        <p>
          Le présent règlement intérieur est affiché dans les locaux du centre, remis à chaque stagiaire préalablement au démarrage de la formation et publié sur le site ecolet3p.fr. Il entre en vigueur le 16 avril 2026 et peut être modifié à tout moment, la version la plus récente faisant foi.
        </p>
      </div>

      <div>
        <h2 id="rubrique-10">Pages connexes</h2>
        <div>
          <a href="/mentions-legales">→ Mentions légales</a>
          <a href="/cgv">→ CGV</a>
          <a href="/politique-de-confidentialite">→ Politique de confidentialité</a>
          <a href="/nos-chiffres">→ Nos chiffres</a>
          <a href="/contact">→ Nous contacter</a>
          <a href="/formations">→ Nos formations</a>
        </div>
      </div>
  </Document>;
}

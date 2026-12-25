import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import { pageInfo } from "@/publicSite/meta";
import { Document } from "@/publicSite/Document";

export default function PrivacyPolicy() {
  const title = useDynamicH1("/politique-de-confidentialite", pageInfo("/politique-de-confidentialite").h1);
  return <Document title={title} intro="Comment ECOLE T3P protège vos données personnelles conformément au RGPD"
    titles={[
      "1. Responsable du traitement",
      "2. Données collectées",
      "3. Finalités du traitement",
      "4. Base légale du traitement",
      "5. Destinataires des données",
      "6. Durée de conservation",
      "7. Vos droits",
      "8. Cookies",
      "9. Sécurité des données",
      "10. Réclamation auprès de la CNIL",
      "11. Mise à jour de cette politique",
      "Pages connexes"
    ]}>
      <div>
        <h2 id="rubrique-1">1. Responsable du traitement</h2>
        <p>
          DROP ACADEMY, qui exerce sous le nom commercial École T3P, centre de formation aux métiers du transport de personnes
          (Taxi, VTC, VMDTR), est responsable du traitement de vos données personnelles collectées sur le site
          ecolet3p.fr. Notre centre est situé au 3 rue Corneille, 92120 Montrouge, dans les Hauts-de-Seine.
          Nous sommes agréés par la Préfecture des Hauts-de-Seine pour la délivrance de formations menant à
          l'obtention de la carte professionnelle de conducteur de transport public particulier de personnes.
        </p>
        <p>
          <strong>Contact du responsable :</strong> montrouge@ecolet3p.fr<br />
          <strong>Téléphone :</strong> 01 88 75 05 55<br />
          <strong>Adresse postale :</strong> ECOLE T3P, 3 rue Corneille, 92120 Montrouge
        </p>
      </div>

      <div>
        <h2 id="rubrique-2">2. Données collectées</h2>
        <p>
          Dans le cadre de nos activités de formation professionnelle et de gestion de notre site internet,
          nous collectons les catégories de données suivantes :
        </p>
        <ul>
          <li><strong>Données d'identification :</strong> nom, prénom, civilité</li>
          <li><strong>Données de contact :</strong> adresse email, numéro de téléphone</li>
          <li><strong>Données relatives à votre projet professionnel :</strong> formation souhaitée (Taxi, VTC, VMDTR), message, statut professionnel</li>
          <li><strong>Données de pré-inscription :</strong> adresse postale pour une préinscription, numéro de carte professionnelle pour la formation continue et la mobilité, métier et session choisis</li>
          <li><strong>Données de navigation :</strong> cookies techniques, cookies de préférences, cookies analytiques (si consentement)</li>
          <li><strong>Données de rendez-vous :</strong> dates et horaires choisis, notes éventuelles</li>
        </ul>
      </div>

      <div>
        <h2 id="rubrique-3">3. Finalités du traitement</h2>
        <p>
          Vos données personnelles sont collectées et traitées pour les finalités suivantes :
        </p>
        <ul>
          <li>Traitement de vos demandes d'information sur nos formations Taxi, VTC et VMDTR</li>
          <li>Gestion des pré-inscriptions et constitution des dossiers de formation</li>
          <li>Prise de rendez-vous et suivi de vos demandes de contact</li>
          <li>Envoi de la newsletter si vous y êtes inscrit (avec possibilité de désinscription à tout moment)</li>
          <li>Amélioration continue de nos services pédagogiques et de notre site internet</li>
          <li>Respect de nos obligations légales en tant qu'organisme de formation agréé</li>
        </ul>
      </div>

      <div>
        <h2 id="rubrique-4">4. Base légale du traitement</h2>
        <p>
          Le traitement de vos données est fondé sur les bases légales suivantes :
        </p>
        <ul>
          <li><strong>Votre consentement</strong> lors de la soumission des formulaires de contact, de pré-inscription ou d'inscription à la newsletter</li>
          <li><strong>L'exécution d'un contrat</strong> ou de mesures précontractuelles dans le cadre de votre inscription à une formation</li>
          <li><strong>Notre intérêt légitime</strong> à améliorer nos services de formation et à assurer le bon fonctionnement de notre site</li>
          <li><strong>Le respect d'obligations légales</strong> auxquelles nous sommes soumis en tant qu'organisme de formation déclaré</li>
        </ul>
      </div>

      <div>
        <h2 id="rubrique-5">5. Destinataires des données</h2>
        <p>
          Vos données personnelles sont destinées exclusivement à l'équipe pédagogique et administrative d'ECOLE T3P.
          Elles ne sont jamais vendues, louées ou cédées à des tiers à des fins commerciales. Elles peuvent être
          transmises, dans le cadre strict de leurs missions et dans le respect du RGPD, à nos sous-traitants
          techniques : hébergement du site, envoi d'emails transactionnels, et outils de gestion de la relation client.
        </p>
      </div>

      <div>
        <h2 id="rubrique-6">6. Durée de conservation</h2>
        <p>
          Vos données sont conservées pendant une durée de 3 ans à compter de votre dernière interaction avec ECOLE T3P,
          sauf obligation légale de conservation plus longue. Les données relatives aux pré-inscriptions et aux dossiers
          de formation sont conservées pendant 5 ans conformément aux obligations des organismes de formation. Les données
          de la newsletter sont conservées jusqu'à votre désinscription.
        </p>
      </div>

      <div>
        <h2 id="rubrique-7">7. Vos droits</h2>
        <p>
          Conformément au Règlement Général sur la Protection des Données (RGPD) et à la loi Informatique et Libertés,
          vous disposez des droits suivants sur vos données personnelles :
        </p>
        <ul>
          <li><strong>Droit d'accès :</strong> obtenir une copie de l'ensemble des données que nous détenons sur vous</li>
          <li><strong>Droit de rectification :</strong> corriger des données inexactes ou incomplètes</li>
          <li><strong>Droit à l'effacement :</strong> demander la suppression de vos données dans les conditions prévues par le RGPD</li>
          <li><strong>Droit à la limitation :</strong> limiter temporairement le traitement de vos données</li>
          <li><strong>Droit à la portabilité :</strong> recevoir vos données dans un format structuré, couramment utilisé et lisible par machine</li>
          <li><strong>Droit d'opposition :</strong> vous opposer au traitement de vos données pour des motifs légitimes</li>
          <li><strong>Droit de retirer votre consentement :</strong> retirer à tout moment un consentement préalablement donné</li>
        </ul>
        <p>
          Pour exercer l'un de ces droits, adressez votre demande par email à : <a href="mailto:montrouge@ecolet3p.fr">montrouge@ecolet3p.fr</a>
          ou par courrier à : ECOLE T3P, 3 rue Corneille, 92120 Montrouge. Nous nous engageons à répondre à votre demande dans un délai d'un mois.
        </p>
      </div>

      <div>
        <h2 id="rubrique-8">8. Cookies</h2>
        <p>
          Le site ecolet3p.fr utilise des cookies pour assurer son bon fonctionnement et améliorer votre expérience :
        </p>
        <ul>
          <li><strong>Cookies essentiels :</strong> nécessaires au fonctionnement technique du site (navigation, sécurité)</li>
          <li><strong>Cookies de préférences :</strong> mémorisation de vos choix (consentement cookies, langue)</li>
          <li><strong>Cookies analytiques :</strong> mesure d'audience anonymisée du site (si vous les avez acceptés)</li>
          <li><strong>Cookies marketing Google Ads :</strong> après votre acceptation, Google reçoit des données techniques de navigation et l'événement de demande enregistrée (pré-inscription, contact, devis ou simulation de revenus), pour mesurer les conversions et optimiser les annonces. Le suivi de conversion ne transmet pas les noms, emails, téléphones ou messages saisis. La valeur conventionnelle de 1 EUR n'est pas un montant payé.</li>
        </ul>
        <p>
          Vous pouvez gérer vos préférences de cookies à tout moment via le lien « Gérer les cookies », en bas de chaque page, qui rouvre le bandeau de consentement.
          Vous pouvez également configurer votre navigateur pour refuser les cookies.
          Votre choix et sa date sont enregistrés dans votre navigateur. Vous pouvez retirer votre acceptation des cookies marketing dans ces réglages ; les nouvelles conversions ne seront alors plus envoyées.
        </p>
      </div>

      <div>
        <h2 id="rubrique-9">9. Sécurité des données</h2>
        <p>
          ECOLE T3P met en œuvre des mesures techniques et organisationnelles appropriées pour protéger vos données personnelles
          contre tout accès non autorisé, modification, divulgation ou destruction. Notre site utilise le protocole HTTPS
          (certificat SSL) pour chiffrer toutes les communications entre votre navigateur et nos serveurs. Les données
          sont hébergées sur des serveurs sécurisés et l'accès est strictement limité aux personnes habilitées.
        </p>
      </div>

      <div>
        <h2 id="rubrique-10">10. Réclamation auprès de la CNIL</h2>
        <p>
          Si vous estimez que le traitement de vos données personnelles ne respecte pas vos droits, vous avez la possibilité
          d'introduire une réclamation auprès de la Commission Nationale de l'Informatique et des Libertés (CNIL),
          autorité de contrôle française compétente en matière de protection des données : <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">www.cnil.fr</a>
        </p>
      </div>

      <div>
        <h2 id="rubrique-11">11. Mise à jour de cette politique</h2>
        <p>
          Cette politique de confidentialité peut être mise à jour pour refléter les évolutions de nos pratiques ou
          les modifications de la réglementation applicable. Nous vous invitons à la consulter régulièrement.
        </p>
        <p>
          <strong>Dernière mise à jour :</strong> 22 décembre 2026
        </p>
      </div>

      {/* Liens internes */}
      <div>
        <h2 id="rubrique-12">Pages connexes</h2>
        <div>
          <a href="/mentions-legales">
            → Mentions légales
          </a>
          <a href="/contact">
            → Nous contacter
          </a>
          <a href="/">
            → Accueil ECOLE T3P
          </a>
          <a href="/formations">
            → Nos formations
          </a>
          <a href="/blog">
            → Blog et actualités
          </a>
        </div>
      </div>
  </Document>;
}

import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import { pageInfo } from "@/publicSite/meta";
import { Document } from "@/publicSite/Document";
import Mediation from "@/publicSite/Mediation";

export default function LegalMentions() {
  const title = useDynamicH1("/mentions-legales", pageInfo("/mentions-legales").h1);
  return <Document title={title} intro="Informations légales concernant le site ECOLE T3P"
    titles={[
      "1. Éditeur du site",
      "1 bis. Organisme de formation",
      "1 ter. Référents",
      "2. Hébergeur",
      "3. Propriété intellectuelle",
      "4. Données personnelles",
      "5. Cookies",
      "6. Responsabilité",
      "7. Liens hypertextes",
      "8. Droit applicable",
      "Pages connexes"
    ]}>
      <div>
        <h2 id="rubrique-1">1. Éditeur du site</h2>
        <p>
          <strong>Raison sociale :</strong> DROP ACADEMY<br />
          <strong>Nom commercial :</strong> École T3P<br />
          <strong>RCS :</strong> Nanterre 948 564 802<br />
          <strong>Forme juridique :</strong> EURL<br />
          <strong>Capital social :</strong> 2 000 €<br />
          <strong>Siège social :</strong> 3 rue Corneille, 92120 Montrouge<br />
          <strong>SIRET :</strong> 948 564 802 00023<br />
          <strong>Téléphone :</strong> 01 88 75 05 55<br />
          <strong>Email :</strong> montrouge@ecolet3p.fr
        </p>
        <p>
          <strong>Directeur de la publication :</strong> Karim KATI
        </p>
      </div>

      <div>
        <h2 id="rubrique-2">1 bis. Organisme de formation</h2>
        <p>
          <strong>Agréments préfectoraux :</strong> n° 23/005 (taxi et VTC, valable jusqu’au 12/06/2028) et n° 23/006 (VMDTR, valable jusqu’au 17/10/2028) — Préfecture des Hauts-de-Seine<br />
          <strong>Financement :</strong> personnel. Nous ne proposons pas de financement CPF, OPCO, France Travail ou Région.<br />
          Pour toute demande concernant le statut administratif du centre, contactez le secrétariat avant votre inscription.
        </p>
        <p>
          Les agréments préfectoraux concernent la formation des conducteurs. Consultez le programme de votre métier et les conditions de règlement avant de signer.
        </p>
      </div>

      <div>
        <h2 id="rubrique-3">1 ter. Référents</h2>
        <p>
          <strong>Référent pédagogique :</strong> Karim KATI — <a href="mailto:montrouge@ecolet3p.fr">montrouge@ecolet3p.fr</a>
        </p>
        <p>
          <strong>Référent handicap :</strong> <em>en cours de désignation</em> — en attendant, toute demande d'adaptation peut être adressée au référent pédagogique. Nous nous engageons à étudier chaque demande dans un délai de 7 jours ouvrés et à mettre en place les aménagements raisonnables en lien avec l'Agefiph et Cap Emploi.
        </p>
        <p>
          <strong>Médiateur de la consommation</strong> — Après une réclamation écrite restée sans solution, vous pouvez recourir gratuitement à la médiation de la consommation. <Mediation />
        </p>
      </div>

      <div>
        <h2 id="rubrique-4">2. Hébergeur</h2>
        <p>
          Ce site est hébergé par :<br />
          <strong>Lovable</strong><br />
          Site web : <a href="https://lovable.dev" target="_blank" rel="noopener noreferrer">https://lovable.dev</a>
        </p>
      </div>

      <div>
        <h2 id="rubrique-5">3. Propriété intellectuelle</h2>
        <p>
          L'ensemble du contenu de ce site (textes, images, logos, icônes, sons, logiciels, etc.) est la propriété exclusive d'ECOLE T3P ou de ses partenaires et est protégé par les lois françaises et internationales relatives à la propriété intellectuelle.
        </p>
        <p>
          Toute reproduction, représentation, modification, publication ou adaptation de tout ou partie des éléments du site, quel que soit le moyen ou le procédé utilisé, est interdite sans autorisation écrite préalable d'ECOLE T3P.
        </p>
      </div>

      <div>
        <h2 id="rubrique-6">4. Données personnelles</h2>
        <p>
          Les informations collectées via les formulaires de ce site sont destinées à ECOLE T3P pour le traitement de vos demandes. Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez d'un droit d'accès, de rectification et de suppression de vos données.
        </p>
        <p>
          Pour plus d'informations, consultez notre <a href="/politique-de-confidentialite">Politique de Confidentialité</a>.
        </p>
      </div>

      <div>
        <h2 id="rubrique-7">5. Cookies</h2>
        <p>
          Les cookies nécessaires permettent le fonctionnement du site. Les traceurs facultatifs de mesure d’audience (Google Analytics) et de publicité (Google Ads) restent désactivés tant que vous n’avez pas accepté la catégorie correspondante. Poursuivre votre navigation ne vaut pas accord. Vous pouvez modifier vos choix à tout moment via « Gérer les cookies » en bas de page.
        </p>
      </div>

      <div>
        <h2 id="rubrique-8">6. Responsabilité</h2>
        <p>
          ECOLE T3P s'efforce d'assurer l'exactitude des informations diffusées sur ce site. Toutefois, ECOLE T3P ne peut garantir l'exactitude, la complétude ou l'actualité des informations publiées.
        </p>
        <p>
          ECOLE T3P ne saurait être tenu responsable des dommages directs ou indirects résultant de l'accès ou de l'utilisation du site.
        </p>
      </div>

      <div>
        <h2 id="rubrique-9">7. Liens hypertextes</h2>
        <p>
          Ce site peut contenir des liens vers d'autres sites web. ECOLE T3P n'exerce aucun contrôle sur le contenu de ces sites et décline toute responsabilité quant à leur contenu.
        </p>
      </div>

      <div>
        <h2 id="rubrique-10">8. Droit applicable</h2>
        <p>
          Les présentes mentions légales sont régies par le droit français. En cas de litige, les tribunaux français seront seuls compétents.
        </p>
      </div>

      {/* Liens internes */}
      <div>
        <h2 id="rubrique-11">Pages connexes</h2>
        <div>
          <a href="/politique-de-confidentialite">
            → Politique de confidentialité
          </a>
          <a href="/cgv">
            → CGV
          </a>
          <a href="/reglement-interieur">
            → Règlement intérieur
          </a>
          <a href="/nos-chiffres">
            → Nos chiffres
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

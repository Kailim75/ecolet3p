import { motion } from "framer-motion";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import SeoH1Text from "@/components/seo/SeoH1Text";
import Layout from "@/components/layout/Layout";
import { Link } from "react-router-dom";
import { Home } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

const fadeUpVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } }
};

const LegalMentions = () => {
  return (
    <Layout>
      <DynamicSEOHead
        pageUrl="/mentions-legales"
        defaultTitle="Mentions Légales | ECOLE T3P Montrouge"
        defaultDescription="Mentions légales du site ecolet3p.fr. ECOLE T3P, centre de formation Taxi VTC VMDTR, 3 rue Corneille, 92120 Montrouge."
      >
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://ecolet3p.fr/" },
            { "@type": "ListItem", "position": 2, "name": "Mentions légales", "item": "https://ecolet3p.fr/mentions-legales" }
          ]
        })}</script>
      </DynamicSEOHead>

      {/* Breadcrumb — décalé de la hauteur de l'en-tête fixe */}
      <div className="bg-muted/30 py-3 border-b mt-[72px] lg:mt-20">
        <div className="container mx-auto px-4">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link to="/" className="flex items-center gap-1">
                    <Home className="h-4 w-4" />
                    Accueil
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Mentions légales</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      {/* Hero */}
      <section className="bg-cream py-16 md:py-20">
        <div className="container-custom text-center">
          <motion.h1 
            className="section-title mb-4"
            initial="hidden"
            animate="visible"
            variants={fadeUpVariants}
          >
            <SeoH1Text path="/mentions-legales" />
          </motion.h1>
          <motion.p 
            className="section-subtitle mx-auto"
            initial="hidden"
            animate="visible"
            variants={fadeUpVariants}
          >
            Informations légales concernant le site ECOLE T3P
          </motion.p>
        </div>
      </section>

      {/* Content */}
      <section className="section-padding bg-background">
        <div className="container-custom max-w-4xl">
          <motion.div 
            className="prose prose-lg max-w-none"
            initial="hidden"
            animate="visible"
            variants={fadeUpVariants}
          >
            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">1. Éditeur du site</h2>
              <p className="text-muted-foreground mb-2">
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
              <p className="text-muted-foreground">
                <strong>Directeur de la publication :</strong> Karim KATI
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">1 bis. Organisme de formation</h2>
              <p className="text-muted-foreground mb-3">
                <strong>Agréments préfectoraux :</strong> n° 23/005 (taxi et VTC, valable jusqu’au 12/06/2028) et n° 23/006 (VMDTR, valable jusqu’au 17/10/2028) — Préfecture des Hauts-de-Seine<br />
                <strong>Financement :</strong> personnel. Nous ne proposons pas de financement CPF, OPCO, France Travail ou Région.<br />
                Pour toute demande concernant le statut administratif du centre, contactez le secrétariat avant votre inscription.
              </p>
              <p className="text-muted-foreground text-sm italic">
                Les agréments préfectoraux concernent la formation des conducteurs. Consultez le programme de votre métier et les conditions de règlement avant de signer.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">1 ter. Référents</h2>
              <p className="text-muted-foreground mb-2">
                <strong>Référent pédagogique :</strong> Karim KATI — <a href="mailto:montrouge@ecolet3p.fr" className="text-forest hover:text-gold">montrouge@ecolet3p.fr</a>
              </p>
              <p className="text-muted-foreground mb-2">
                <strong>Référent handicap :</strong> <em>en cours de désignation</em> — en attendant, toute demande d'adaptation peut être adressée au référent pédagogique. Nous nous engageons à étudier chaque demande dans un délai de 7 jours ouvrés et à mettre en place les aménagements raisonnables en lien avec l'Agefiph et Cap Emploi.
              </p>
              <p className="text-muted-foreground">
                <strong>Médiateur de la consommation :</strong> après une réclamation écrite restée sans solution, vous pouvez recourir gratuitement à la médiation de la consommation. Consultez les modalités figurant dans votre contrat.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">2. Hébergeur</h2>
              <p className="text-muted-foreground">
                Ce site est hébergé par :<br />
                <strong>Lovable</strong><br />
                Site web : <a href="https://lovable.dev" target="_blank" rel="noopener noreferrer" className="text-forest hover:text-gold">https://lovable.dev</a>
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">3. Propriété intellectuelle</h2>
              <p className="text-muted-foreground mb-4">
                L'ensemble du contenu de ce site (textes, images, logos, icônes, sons, logiciels, etc.) est la propriété exclusive d'ECOLE T3P ou de ses partenaires et est protégé par les lois françaises et internationales relatives à la propriété intellectuelle.
              </p>
              <p className="text-muted-foreground">
                Toute reproduction, représentation, modification, publication ou adaptation de tout ou partie des éléments du site, quel que soit le moyen ou le procédé utilisé, est interdite sans autorisation écrite préalable d'ECOLE T3P.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">4. Données personnelles</h2>
              <p className="text-muted-foreground mb-4">
                Les informations collectées via les formulaires de ce site sont destinées à ECOLE T3P pour le traitement de vos demandes. Conformément au Règlement Général sur la Protection des Données (RGPD), vous disposez d'un droit d'accès, de rectification et de suppression de vos données.
              </p>
              <p className="text-muted-foreground">
                Pour plus d'informations, consultez notre <Link to="/politique-de-confidentialite" className="text-forest hover:text-gold font-semibold">Politique de Confidentialité</Link>.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">5. Cookies</h2>
              <p className="text-muted-foreground">
                Ce site utilise des cookies pour améliorer votre expérience de navigation. En continuant à naviguer sur ce site, vous acceptez notre utilisation des cookies. Vous pouvez à tout moment modifier vos préférences via le bandeau de cookies ou les paramètres de votre navigateur.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">6. Responsabilité</h2>
              <p className="text-muted-foreground mb-4">
                ECOLE T3P s'efforce d'assurer l'exactitude des informations diffusées sur ce site. Toutefois, ECOLE T3P ne peut garantir l'exactitude, la complétude ou l'actualité des informations publiées.
              </p>
              <p className="text-muted-foreground">
                ECOLE T3P ne saurait être tenu responsable des dommages directs ou indirects résultant de l'accès ou de l'utilisation du site.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">7. Liens hypertextes</h2>
              <p className="text-muted-foreground">
                Ce site peut contenir des liens vers d'autres sites web. ECOLE T3P n'exerce aucun contrôle sur le contenu de ces sites et décline toute responsabilité quant à leur contenu.
              </p>
            </div>

            <div className="card-livementor mb-8">
              <h2 className="text-xl font-bold text-forest mb-4">8. Droit applicable</h2>
              <p className="text-muted-foreground">
                Les présentes mentions légales sont régies par le droit français. En cas de litige, les tribunaux français seront seuls compétents.
              </p>
            </div>

            {/* Liens internes */}
            <div className="mt-12 p-6 bg-muted/30 rounded-xl">
              <h2 className="text-lg font-bold text-forest mb-4">Pages connexes</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <Link to="/politique-de-confidentialite" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Politique de confidentialité
                </Link>
                <Link to="/cgv" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → CGV
                </Link>
                <Link to="/reglement-interieur" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Règlement intérieur
                </Link>
                <Link to="/nos-chiffres" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Nos chiffres
                </Link>
                <Link to="/contact" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Nous contacter
                </Link>
                <Link to="/" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Accueil ECOLE T3P
                </Link>
                <Link to="/formations" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Nos formations
                </Link>
                <Link to="/blog" className="text-forest hover:text-gold font-semibold flex items-center gap-2">
                  → Blog et actualités
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
};

export default LegalMentions;

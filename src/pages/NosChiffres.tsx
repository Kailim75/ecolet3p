import type { ElementType } from "react";
import { motion } from "framer-motion";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import Layout from "@/components/layout/Layout";
import { noteGoogle, libelleAvisGoogle, avisGoogle, urlAvisGoogle } from "@/lib/avis";
import { Link } from "react-router-dom";
import { Home, Star, Users, TrendingUp, CheckCircle2, Clock, Accessibility } from "lucide-react";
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
  visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
};

type Indicator = {
  icon: ElementType;
  title: string;
  value: string;
  status: "published" | "pending";
  description: string;
  source?: string;
  sourceUrl?: string;
};

const indicators: Indicator[] = [
  {
    icon: Star,
    title: "Note du centre sur Google",
    value: `${noteGoogle} / 5`,
    status: "published",
    description: `Note relevée le ${new Date(avisGoogle.releveLe + "T12:00Z").toLocaleDateString("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" })} sur la fiche du centre de Montrouge.`,
    source: libelleAvisGoogle,
    sourceUrl: urlAvisGoogle,
  },
  {
    icon: Clock,
    title: "Délai médian d’accès à la formation",
    value: "< 15 jours ouvrés",
    status: "published",
    description: "Délai médian entre la première prise de contact et l'entrée effective en formation, hors contraintes de financement externe (OPCO).",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: Users,
    title: "Stagiaires formés (depuis 2014)",
    value: "Données en cours de consolidation",
    status: "pending",
    description: "Nombre de stagiaires ayant suivi une formation Taxi, VTC ou VMDTR au sein du centre.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: CheckCircle2,
    title: "Réussite à l’écrit",
    value: "Taux en cours de vérification",
    status: "pending",
    description: "Le relevé du 16 avril 2026 ne distingue pas les candidats reçus à l’écrit. Pour calculer ce taux, nous devons connaître la période, le nombre de présents à l’écrit et le nombre d’admissibles.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: CheckCircle2,
    title: "Réussite à la conduite",
    value: "Taux en cours de vérification",
    status: "pending",
    description: "Pour cette épreuve, il faut préciser la période, le nombre de candidats présents à la pratique et le nombre de reçus. Ces données ne figurent pas dans le relevé du 16 avril 2026.",
    source: "Données internes ECOLE T3P",
  },
  {
    icon: TrendingUp,
    title: "Taux d'insertion / prise de poste",
    value: "Données en cours de consolidation",
    status: "pending",
    description: "Proportion de stagiaires ayant démarré leur activité professionnelle (salarié ou indépendant) dans les 6 mois suivant l'obtention de la carte.",
    source: "Enquête post-formation — publication Qualiopi 2026",
  },
  {
    icon: Clock,
    title: "Taux d'abandon en cours de formation",
    value: "Données en cours de consolidation",
    status: "pending",
    description: "Part des stagiaires n'ayant pas terminé le parcours pour lequel ils étaient inscrits (hors cas de force majeure et reports validés).",
    source: "Publication Qualiopi 2026",
  },
  {
    icon: Accessibility,
    title: "Accessibilité aux personnes en situation de handicap",
    value: "Sur demande — étude individualisée",
    status: "pending",
    description: "Accueil et adaptation des formations aux personnes en situation de handicap. Référent handicap en cours de désignation. Les aménagements sont étudiés au cas par cas, en lien avec l'Agefiph et Cap Emploi.",
    source: "Voir notre Règlement Intérieur — Article 7",
  },
];

const NosChiffres = () => {
  return (
    <Layout>
      <DynamicSEOHead
        pageUrl="/nos-chiffres"
        defaultTitle="Les chiffres de l’école | ECOLE T3P Montrouge"
        defaultDescription="Consultez les avis Google datés, les indicateurs disponibles et la méthode de calcul des résultats de l’école à Montrouge."
      >
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Accueil", item: "https://ecolet3p.fr/" },
            { "@type": "ListItem", position: 2, name: "Nos chiffres", item: "https://ecolet3p.fr/nos-chiffres" },
          ],
        })}</script>
      </DynamicSEOHead>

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
                <BreadcrumbPage>Nos chiffres</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>
      </div>

      <section className="bg-cream py-16 md:py-20">
        <div className="container-custom text-center max-w-3xl mx-auto">
          <motion.h1 className="section-title mb-4" initial="hidden" animate="visible" variants={fadeUpVariants}>
            Les chiffres de l’école
          </motion.h1>
          <motion.p className="section-subtitle" initial="hidden" animate="visible" variants={fadeUpVariants}>
            Consultez les dates, les sources et les limites de chaque indicateur.
          </motion.p>
          <motion.p
            className="text-sm text-muted-foreground mt-6 p-4 bg-white/60 rounded-lg border border-gold/30"
            initial="hidden"
            animate="visible"
            variants={fadeUpVariants}
          >
            <strong>Vous cherchez votre résultat personnel ou votre créneau de conduite ?</strong>
            <br /><Link className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4" to="/resultats">Accéder à mon espace examen</Link>
          </motion.p>
          <p className="mt-4 text-sm text-muted-foreground">
            <strong>Relevé de l’école du 16 avril 2026</strong>
            <br />La certification Qualiopi était en cours d’obtention à cette date.
            Les indicateurs en cours de vérification sont signalés ci-dessous.
          </p>
        </div>
      </section>

      <section className="section-padding bg-background">
        <div className="container-custom max-w-5xl">
          <div className="grid md:grid-cols-2 gap-6">
            {indicators.map((ind, i) => {
              const Icon = ind.icon;
              const isPending = ind.status === "pending";
              return (
                <motion.div
                  key={ind.title}
                  className={`card-livementor ${isPending ? "border-gold/40 bg-gold/5" : ""}`}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-50px" }}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.05 } },
                  }}
                >
                  <div className="flex items-start gap-4">
                    <div className={`shrink-0 w-12 h-12 rounded-lg flex items-center justify-center ${isPending ? "bg-gold/20 text-gold-dark" : "bg-forest/10 text-forest"}`}>
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="text-base font-bold text-forest mb-1">{ind.title}</h2>
                      <p className={`font-bold mb-2 ${isPending ? "text-base text-forest" : "text-2xl text-forest-dark"}`}>
                        {ind.value}
                      </p>
                      <p className="text-sm text-muted-foreground mb-2 leading-relaxed">{ind.description}</p>
                      {ind.source && (
                        <p className="text-sm text-muted-foreground">
                          {ind.sourceUrl ? (
                            <a className="font-semibold text-forest underline underline-offset-4" href={ind.sourceUrl} target="_blank" rel="noopener noreferrer">
                              Lire les {ind.source}
                            </a>
                          ) : ind.source}
                        </p>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-12 p-6 bg-muted/30 rounded-xl">
            <h2 className="text-lg font-bold text-forest mb-3">Méthodologie</h2>
            <p className="text-sm text-muted-foreground mb-3">
              Un taux de réussite s’interprète pour une épreuve, une période et un groupe précis.
              La validation de l’écrit et la réussite à l’épreuve pratique correspondent à deux étapes différentes.
            </p>
            <p className="text-sm text-muted-foreground">
              Toute demande de précision méthodologique peut être adressée à <a href="mailto:montrouge@ecolet3p.fr" className="text-forest hover:text-gold font-semibold">montrouge@ecolet3p.fr</a>.
            </p>
          </div>

          <div className="mt-8 p-6 bg-muted/30 rounded-xl">
            <h2 className="text-lg font-bold text-forest mb-4">Pages connexes</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              <Link to="/mentions-legales" className="text-forest hover:text-gold font-semibold flex items-center gap-2">→ Mentions légales</Link>
              <Link to="/cgv" className="text-forest hover:text-gold font-semibold flex items-center gap-2">→ CGV</Link>
              <Link to="/reglement-interieur" className="text-forest hover:text-gold font-semibold flex items-center gap-2">→ Règlement intérieur</Link>
              <Link to="/formations" className="text-forest hover:text-gold font-semibold flex items-center gap-2">→ Nos formations</Link>
              <Link to="/a-propos" className="text-forest hover:text-gold font-semibold flex items-center gap-2">→ À propos d'ECOLE T3P</Link>
              <Link to="/contact" className="text-forest hover:text-gold font-semibold flex items-center gap-2">→ Nous contacter</Link>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default NosChiffres;

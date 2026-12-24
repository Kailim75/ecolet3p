import { courseLabel } from "./courseLinks";
import { requestLabel, suggestDates, type CourseAvailability } from "./catalogueOffer";
import CourseActions from "@/components/formations/CourseActions";
import type { PublicSession } from "@/lib/publicSessions";
import type { Project } from "@/components/preview52/types";
import { GoogleReviews, ExamSupport } from "@/components/formations/SchoolCommitments";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import DynamicSEOHead, { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import { getPageSeo } from "@/lib/seoPages";
import {
  Check, ArrowRight, Phone, Star,
  Home, ChevronRight, Users,
  Calendar, Trophy
} from "lucide-react";
import FormationsSessionsSection from "./FormationsSessionsSection";
import type { LucideIcon } from "lucide-react";
import Layout from "@/components/layout/Layout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import PricingPaymentBlock from "@/components/formations/PricingPaymentBlock";
import programmes from "@/data/programmesInitiaux.json";
import ExamProgramSection from "@/components/formations/ExamProgramSection";
import CourseDetails from "./CourseDetails";
import { CourseArticles, CourseNavigation } from "./CourseSections";
import { useIsMobile } from "@/hooks/use-mobile";
import NextCMASessionBanner from "@/components/formations/NextCMASessionBanner";
import AlmaLogo from "@/components/logo/AlmaLogo";
import AlmaPaymentButton from "@/components/formations/AlmaPaymentButton";
import tarifs from "@/data/tarifs.json";
import DepartementLinksBlock from "@/components/formations/DepartementLinksBlock";
import BlocT3PCampus from "@/components/formations/BlocT3PCampus";
import t3pCampus from "@/data/t3pCampus.json";
import { nbAvisGoogle, noteGoogle } from "@/lib/avis";

interface ProgramModule {
  title: string;
  /** Absente tant que la répartition horaire réelle des modules n'est pas fournie */
  duration?: string;
  topics: string[];
}

interface FAQ {
  question: string;
  answer: string;
}

interface Prerequisite {
  icon: LucideIcon;
  text: string;
}

interface RelatedLink {
  title: string;
  desc: string;
  path: string;
}

interface FormationPageProps {
  // SEO
  title: string;
  description: string;
  canonical: string;

  // Hero
  heroImage: string;
  heroImageWebp?: string;
  badge: string;
  badgeIcon: LucideIcon;
  heading: string;
  subheading: string;
  duration: string;
  price: number;
  thirdTag: { icon: LucideIcon; label: string };

  // Content
  category: string;
  profession: "taxi" | "vtc" | "vmdtr";
  commonProgramModules?: ProgramModule[];
  programModules: ProgramModule[];
  prerequisites: Prerequisite[];
  faqs: FAQ[];
  relatedLinks: RelatedLink[];
  seoContent: { title: string; text: string }[];
  /** Durée totale affichée au-dessus des modules, ex. « 35 heures de formation » */
  programTotal?: string;
  includes?: string[];
  crossSellLinks?: { title: string; desc: string; path: string }[];
  blogLinks?: { title: string; desc: string; path: string }[];
  ctaTitle?: string;

  // Pricing
  premiumPrice?: number;
  premiumLabel?: string;
  premiumFeatures?: string[];
  essentielFeatures?: string[];
}

const FormationPageTemplate = ({
  title, description, canonical,
  heroImage, heroImageWebp, badge, badgeIcon: BadgeIcon, heading, subheading,
  price,
  category, profession, commonProgramModules, programModules, prerequisites,
  faqs, relatedLinks, seoContent, programTotal,
  includes, crossSellLinks, blogLinks, ctaTitle,
  premiumPrice, premiumLabel, premiumFeatures, essentielFeatures,
}: FormationPageProps) => {
  const isMobile = useIsMobile();
  const programGroups = commonProgramModules ? [
    { label: `${commonProgramModules.length} modules communs`, modules: commonProgramModules, columns: "lg:grid-cols-3 xl:grid-cols-5", codes: "ABCDE" },
    { label: `${programModules.length} modules spécifiques ${profession === "taxi" ? "Taxi" : "moto-taxi (VMDTR)"}`, modules: programModules, columns: "", codes: "FG" },
  ] : [{ label: "", modules: programModules, columns: "lg:grid-cols-3", codes: "" }];
  const pageUrl = new URL(canonical).pathname;
  const dynamicH1 = useDynamicH1(pageUrl, heading);
  const [registration, setRegistration] = useState<"essentiel" | "premium" | "quote" | null>(null);
  const [search] = useSearchParams();
  const rhythmParam = search.get("rythme");
  const rhythm = rhythmParam === "journee" || rhythmParam === "soiree" ? rhythmParam : undefined;
  const premiumTotal = premiumPrice ?? tarifs.initialePremium;
  const instalment = (price / 4).toFixed(2).replace(".", ",") + " €";
  const room = {
    where: "En salle à Montrouge", price, practice: "2 h de conduite et véhicule inclus", online: false,
  };
  const formats = [
    { ...room, name: "Journée", duration: "5 jours", hours: "9 h 30 – 16 h 30", audience: "Disponible en journée" },
    { ...room, name: "Soir", duration: "10 soirées", hours: "18 h – 21 h 30", audience: "Après le travail" },
    {
      name: "En ligne", where: "Sur T3P Campus", duration: "À votre rythme", hours: "Libres",
      audience: "À distance", price: t3pCampus.prixFormationEnLigne,
      practice: "Conduite et véhicule en supplément, sur devis", online: true,
    },
  ];
  const comparisonRows = [
    ["where", "Lieu"], ["duration", "Durée"], ["hours", "Horaires"],
    ["audience", "Idéal pour"], ["practice", "Premier passage pratique"],
  ] as const;

  // Cross-links between formations (maillage interne croisé)
  const crossFormationLinks: Record<string, { label: string; path: string; desc: string }[]> = {
    vtc: [
      { label: "Formation Taxi", path: "/formations/taxi", desc: "Maraude, borne taxi — même tarif 990€" },
      { label: "Formation Moto-taxi", path: "/formations/vmdtr", desc: "Moto-taxi — mobilité maximale" },
      { label: "Passerelle VTC → Taxi", path: "/passerelle-vtc-taxi?metier=taxi", desc: "Double carte en 14h — 665€" },
    ],
    taxi: [
      { label: "Formation VTC", path: "/formations/vtc", desc: "Uber, Bolt, Heetch — même tarif 990€" },
      { label: "Formation Moto-taxi", path: "/formations/vmdtr", desc: "Moto-taxi — diversifiez votre activité" },
      { label: "Passerelle Taxi → VTC", path: "/passerelle-vtc-taxi?metier=vtc", desc: "Double carte en 7h — 665€" },
    ],
    vmdtr: [
      { label: "Formation VTC", path: "/formations/vtc", desc: "Complémentaire avec le moto-taxi" },
      { label: "Formation Taxi", path: "/formations/taxi", desc: "Élargi à toutes courses — 990€" },
      { label: "Renouvellement Moto-taxi", path: "/formations/continue-vmdtr", desc: "Formation continue obligatoire" },
    ],
  };
  const relatedFormations = crossFormationLinks[profession] || [];

  const courseSchema = {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": dynamicH1,
    "description": getPageSeo(pageUrl)?.description ?? description,
    "provider": {
      "@type": "EducationalOrganization",
      "name": "ECOLE T3P",
      "url": "https://ecolet3p.fr",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "3 rue Corneille",
        "addressLocality": "Montrouge",
        "postalCode": "92120",
        "addressRegion": "Hauts-de-Seine",
        "addressCountry": "FR"
      }
    },
    "offers": { "@type": "Offer", "price": price, "priceCurrency": "EUR" },
    "hasCourseInstance": {
      "@type": "CourseInstance",
      "courseMode": "Onsite",
      "location": {
        "@type": "Place",
        "name": "ECOLE T3P - Campus Montrouge",
        "address": { "@type": "PostalAddress", "addressLocality": "Montrouge", "postalCode": "92120" }
      }
    }
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(f => ({
      "@type": "Question", "name": f.question,
      "acceptedAnswer": { "@type": "Answer", "text": f.answer }
    }))
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Accueil", "item": "https://ecolet3p.fr/" },
      { "@type": "ListItem", "position": 2, "name": "Formations", "item": "https://ecolet3p.fr/formations" },
      { "@type": "ListItem", "position": 3, "name": badge, "item": canonical },
    ]
  };

  const [next, setNext] = useState<PublicSession>();
  const [availability, setAvailability] = useState<CourseAvailability>("loading");
  const project: Project = {
    kind: "initial", job: profession,
    format: rhythm === "soiree" ? "night" : rhythm === "journee" ? "day" : undefined,
  };

  return (
    <Layout pilot={!!commonProgramModules}>
      <DynamicSEOHead
        pageUrl={new URL(canonical).pathname}
        defaultTitle={title}
        defaultDescription={description}
        canonicalUrl={canonical}
        ogImage="https://ecolet3p.fr/og-image.jpg"
      >
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:locale" content="fr_FR" />
        <meta property="og:site_name" content="ECOLE T3P" />
        <script type="application/ld+json">{JSON.stringify(courseSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
      </DynamicSEOHead>

      {/* Breadcrumb */}
      <div className="bg-muted py-3 border-b border-border mt-[72px] lg:mt-20">
        <div className="container-custom">
          <nav className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link to="/" className="hover:text-primary transition-colors flex items-center gap-1">
              <Home className="w-4 h-4" /> Accueil
            </Link>
            <ChevronRight className="w-4 h-4" />
            <Link to="/formations" className="hover:text-primary transition-colors">Formations</Link>
            <ChevronRight className="w-4 h-4" />
            <span className="text-foreground font-medium">{courseLabel(badge)}</span>
          </nav>
        </div>
      </div>

      {/* Hero */}
      <section className="relative py-6 md:py-8 lg:py-14 bg-primary overflow-hidden">
        <div className="absolute inset-0">
          <picture>
            {heroImageWebp && <source type="image/webp" srcSet={heroImageWebp} />}
            <img
              src={heroImage}
              alt={courseLabel(badge)}
              className="w-full h-full object-cover"
              style={{ filter: "blur(2px) brightness(0.35)" }}
              loading="eager"
              decoding="async"
              width={1920}
              height={600}
            />
          </picture>
        </div>
        <div className="absolute inset-0 bg-primary/65" />
        <div className="container-custom relative z-10">
          <div className="max-w-3xl">
            <span className="hidden items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full bg-white/15 text-white mb-5 md:inline-flex">
              <BadgeIcon className="w-4 h-4" /> {courseLabel(badge)}
            </span>
            <h1 className="text-[26px] md:text-[36px] lg:text-[46px] font-bold text-white leading-tight mb-3 md:mb-5">
              {dynamicH1}
            </h1>
            <p className="text-white/80 text-base md:text-lg mb-3 md:mb-6 max-w-2xl">{subheading}</p>

            <p className="mb-5 text-white">
              En salle, <strong className="text-[#e7c173]">4 × {instalment}</strong> sous réserve d’acceptation par Alma.
            </p>
            <CourseActions project={project} next={next} availability={availability} onRequest={() => setRegistration("essentiel")} />
          </div>
        </div>
      </section>

      <CourseNavigation />
      <FormationsSessionsSection category={category} onNext={setNext} preferred={project} onAvailability={setAvailability} onRequestDates={() => setRegistration("essentiel")} />

      {/* Reassurance bar */}
      <section className="bg-muted py-6 border-b border-border">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              commonProgramModules
                ? { icon: Calendar, value: "7 épreuves", label: "5 communes et 2 spécifiques à l’écrit" }
                : { icon: Calendar, value: "Depuis 2014", label: "Expérience des formateurs" },
              { icon: Users, value: "3 métiers", label: "Taxi, VTC, moto-taxi" },
              { icon: Trophy, value: "2 h", label: "De conduite avec la formule en salle" },
              { icon: Star, value: `${noteGoogle}/5`, label: `${nbAvisGoogle} avis` },
            ].map((s) => (
              <div key={s.value} className="flex min-w-0 flex-col items-center gap-2 text-center lg:flex-row lg:gap-3 lg:text-left">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <s.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <span className="stat-number text-base leading-tight whitespace-nowrap sm:text-lg">{s.value}</span>
                  <span className="block text-xs text-muted-foreground">{s.label}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Ce que comprend */}
      {includes && includes.length > 0 && (
        <section className="section-padding max-md:py-8 bg-background">
          <div className="container-custom">
            <h2 className="section-title text-center mb-5 md:mb-10">Votre formation en salle comprend</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
              {["Formation théorique incluse", ...includes].map((item, i) => (
                <div key={i} className="flex items-start gap-3 p-4 bg-card rounded-xl border border-border">
                  <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tableau des formats : en salle (990 €, véhicule fourni) ou en ligne (T3P Campus) */}
      <section id="tarifs" tabIndex={-1} className="scroll-mt-16 section-padding max-md:py-8 bg-muted">
        <div className="container-custom">
          {/* Titre formulé comme les recherches « prix formation taxi » (Search Console, 09/2026) */}
          <h2 className="section-title text-center mb-3">Prix de la {courseLabel(badge).split(" ").map((mot) => (mot === mot.toUpperCase() ? mot : mot.toLowerCase())).join(" ")}</h2>
          <p className="mx-auto mb-6 max-w-2xl text-center text-muted-foreground">
            Les trois formules incluent la formation théorique et les frais du premier examen CMA.
          </p>
          <ul className="grid gap-3 md:hidden" aria-label="Comparatif des trois formules">
            {formats.map((format) => (
              <li key={format.name} className="min-w-0 rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-forest">
                  <h3 className="text-lg font-bold">{format.name}</h3>
                  <span className="whitespace-nowrap text-xl font-black">{format.price} €</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{format.where}</p>
                <p className="mt-1 text-sm">
                  {format.duration}{!format.online && <> · <span className="whitespace-nowrap">{format.hours}</span></>}
                </p>
                <p className="mt-3 border-t border-gold/40 pt-2 text-sm font-semibold text-forest">
                  {format.practice} au premier passage.
                </p>
                {!format.online && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    <span className="whitespace-nowrap">4 × {instalment}</span> sous réserve d’acceptation par Alma.
                  </p>
                )}
              </li>
            ))}
          </ul>
          <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block">
            <table className="w-full table-fixed text-sm lg:text-base" aria-label="Comparatif des trois formules">
              <thead>
                <tr className="bg-primary text-primary-foreground">
                  <th scope="col" className="p-3 text-left">Formule</th>
                  {formats.map(({ name }) => <th key={name} scope="col" className="p-3">{name}</th>)}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map(([key, label]) => (
                  <tr className="border-b border-border" key={key}>
                    <th scope="row" className="p-3 text-left font-semibold">{label}</th>
                    {formats.map((format) => (
                      <td className="p-3 text-center text-muted-foreground" key={format.name}>{format[key]}</td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className="p-3 text-left font-semibold">Prix</th>
                  {formats.map((format) => (
                    <td key={format.name} className="p-3 text-center align-top">
                      <strong className="whitespace-nowrap text-lg text-forest">{format.price} €</strong>
                      {!format.online && (
                        <span className="block text-sm text-muted-foreground">
                          <span className="whitespace-nowrap">4 × {instalment}</span> sous réserve d’acceptation par Alma
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <div className="my-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-center">
            <Link to="/preparation-examen-en-ligne" className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4">
              Découvrir la formation en ligne
            </Link>
            <button type="button" aria-haspopup="dialog" onClick={() => setRegistration("quote")}
              className="min-h-11 rounded-xl bg-forest px-5 py-3 font-semibold text-white hover:bg-forest/90">
              Demander un devis pour la pratique
            </button>
          </div>
          <ExamSupport />
        </div>
      </section>

      {/* Programme */}
      <section id="programme" tabIndex={-1} className={`scroll-mt-16 section-padding bg-background ${commonProgramModules ? "max-md:pt-4 max-md:pb-8" : "max-md:py-8"}`}>
        <div className="container-custom">
          <div className={commonProgramModules ? "text-center md:mb-10" : "text-center mb-5 md:mb-10"}>
            <h2 className={commonProgramModules ? "section-title mb-1 md:mb-3" : "section-title mb-3"}>Programme de la formation</h2>
            <p className="section-subtitle mx-auto">{commonProgramModules ? programTotal : programTotal ? `${programTotal} — tous les modules pour réussir votre examen` : "Tous les modules pour réussir votre examen"}</p>
          </div>
          {programGroups.map(group => (
            <div key={group.label} className={group.label ? "mt-4 md:mt-8" : undefined}>
              {group.label && <p className="mb-2 text-base font-bold md:mb-5 md:text-lg">{group.label}</p>}
              <div className={`grid ${group.label ? "gap-1" : "gap-2"} md:grid-cols-2 md:gap-6 ${group.columns}`} role={group.label ? "group" : undefined} aria-label={group.label || undefined}>
                {group.modules.map((mod, i) => (
                  <div key={mod.title} className={isMobile ? undefined : "card-t3p"}>
                    <CourseDetails
                      compact={isMobile}
                      desktopTitleClass="flex items-center gap-2 mb-3 text-base font-semibold text-primary"
                      title={<>
                        {group.codes && <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">{group.codes[i]}</span>}
                        <span>{mod.title}</span>
                        {mod.duration && (
                          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-secondary text-primary">{mod.duration}</span>
                        )}
                      </>}
                    >
                      <ul className="space-y-2">
                        {mod.topics.map((topic, j) => (
                          <li key={j} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Check className="w-4 h-4 text-primary shrink-0 mt-0.5" /> {topic}
                          </li>
                        ))}
                      </ul>
                    </CourseDetails>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* Pricing */}
          {premiumFeatures && essentielFeatures && (
            <>
              <h3 className="text-xl md:text-2xl font-bold text-center mt-14 mb-3">Choisissez votre formule</h3>
              <p className="text-center text-muted-foreground mb-8">Les deux formules sont proposées en journée et le soir, selon les dates disponibles.</p>
              <div className="grid md:grid-cols-2 gap-6 max-w-[900px] mx-auto">
                <div className="md:order-2">
                  <PricingPaymentBlock
                    formationTitle={badge}
                    initial={{ job: profession, tier: "premium", rhythm }}
                    price={premiumTotal}
                    registerLabel={requestLabel(availability)}
                    onRegister={() => setRegistration("premium")}
                    tier="premium"
                    tierLabel={premiumLabel || "PREMIUM"}
                    subtitle="Cours, conduite, examen et coaching"
                    features={["Formation théorique incluse", ...premiumFeatures]}
                  />
                </div>
                <div className="md:order-1">
                  <PricingPaymentBlock
                    formationTitle={badge}
                    initial={{ job: profession, tier: "essentiel", rhythm }}
                    price={price}
                    registerLabel={requestLabel(availability)}
                    onRegister={() => setRegistration("essentiel")}
                    tier="essentiel"
                    tierLabel="ESSENTIEL"
                    subtitle="Cours, conduite et examen"
                    features={["Formation théorique incluse", ...essentielFeatures]}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <ExamProgramSection profession={profession} compact={isMobile} />
      <NextCMASessionBanner />

      {/* Prérequis */}
      <section className="section-padding max-md:py-8 bg-muted">
        <div className="container-custom">
          <h2 className="section-title text-center mb-5 md:mb-10">Conditions d'accès</h2>
          <div className="grid sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
            {prerequisites.map((p, i) => {
              const PIcon = p.icon;
              return (
                <div key={i} className="flex items-center gap-4 p-4 bg-card rounded-xl border border-border">
                  <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                    <PIcon className="w-5 h-5 text-primary" />
                  </div>
                  <span className="text-sm font-medium text-foreground">{p.text}</span>
                </div>
              );
            })}
          </div>
          {commonProgramModules && profession !== "vtc" && (
            <p className="mx-auto mt-5 max-w-3xl text-sm leading-6">
              <a className="text-primary underline underline-offset-4" href={programmes[profession].conditions}>
                Vérifier les conditions pour exercer {profession === "taxi" ? "comme taxi" : "à moto"}
              </a>
              {" · "}
              <a className="text-primary underline underline-offset-4" href={programmes.casier}>
                Consulter la liste des condamnations incompatibles
              </a>
            </p>
          )}
        </div>
      </section>

      {/* L'entraînement en ligne : T3P Campus, l'autre site de l'école */}
      <BlocT3PCampus />

      <GoogleReviews />

      {/* FAQ */}
      <section className="section-padding max-md:py-8 bg-muted">
        <div className="container-custom">
          <h2 className="section-title text-center mb-5 md:mb-10">Questions fréquentes</h2>
          <div className="max-w-3xl mx-auto">
            <Accordion type="single" collapsible className="space-y-3">
              {faqs.map((faq, i) => (
                <AccordionItem key={i} value={`faq-${i}`} className="bg-card rounded-xl border border-border px-5">
                  <AccordionTrigger className="text-left text-sm font-medium">{faq.question}</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">{faq.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* Financement Alma */}
      <section className="py-14 bg-[hsl(var(--cta)/0.1)]">
        <div className="container-custom">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="section-title mb-4">Financement accessible</h2>
            <p className="text-3xl md:text-4xl font-bold text-accent mb-2">{price}€</p>
            <p className="text-base text-muted-foreground mb-2">
              {premiumFeatures ? "Essentiel en " : "Paiement en "}<span className="whitespace-nowrap font-bold text-foreground">4 × {instalment}</span> sous réserve d’acceptation par Alma.
            </p>
            <div className="flex items-center justify-center gap-1.5 mb-6">
              <span className="text-xs text-muted-foreground">Propulsé par</span>
              <AlmaLogo className="h-4" />
            </div>
            <div className="max-w-xs mx-auto">
              <AlmaPaymentButton formationTitle={badge} price={price} initial={{ job: profession, tier: "essentiel", rhythm }} />
            </div>
          </div>
        </div>
      </section>

      {/* Cross-sell / Related Links */}
      <section className="section-padding max-md:py-8 bg-muted">
        <div className="container-custom">
          <h2 className="section-title text-center mb-8">{crossSellLinks ? "Complétez votre parcours" : "Découvrez aussi"}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {(crossSellLinks || relatedLinks).map((link, i) => (
              <Link key={i} to={link.path} className="card-t3p group">
                <h3 className="text-sm font-semibold text-primary mb-1 group-hover:text-accent transition-colors">{link.title}</h3>
                <p className="text-xs text-muted-foreground">{link.desc}</p>
                {crossSellLinks && (
                  <span className="text-xs font-semibold text-accent mt-2 inline-flex items-center gap-1">
                    Découvrir <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Maillage interne croisé Taxi ↔ VTC ↔ VMDTR ── */}
      {relatedFormations.length > 0 && (
        <section className="section-padding max-md:py-8 bg-muted/50 border-t border-border">
          <div className="container-custom">
            <h2 className="section-title text-center mb-2">Vous hésitez entre plusieurs métiers ?</h2>
            <p className="text-center text-muted-foreground text-sm mb-8 max-w-xl mx-auto">
              Découvrez nos autres formations au même tarif — ou combinez-les pour maximiser vos revenus.
            </p>
            <div className="grid sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {relatedFormations.map((link, i) => (
                <Link
                  key={i}
                  to={link.path}
                  className="card-t3p group border-2 border-transparent hover:border-primary/20 transition-all"
                >
                  <span className="text-xs font-bold uppercase tracking-wider text-accent mb-1 block">Formation</span>
                  <h3 className="text-base font-bold text-primary mb-1 group-hover:text-accent transition-colors">{link.label}</h3>
                  <p className="text-xs text-muted-foreground mb-2">{link.desc}</p>
                  <span className="text-xs font-semibold text-primary inline-flex items-center gap-1">
                    Voir la formation <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Maillage SEO : pages par département ── */}
      <DepartementLinksBlock metier={profession} />

      {/* SEO Content */}
      {seoContent.length > 0 && (
        <section className="section-padding max-md:py-8 bg-background">
          <div className="container-custom max-w-4xl space-y-2 md:space-y-8">
            {seoContent.map(block => (
              <div key={block.title}>
                <CourseDetails
                  compact={isMobile}
                  heading="h2"
                  title={block.title}
                  desktopTitleClass="text-xl font-bold text-primary mb-4"
                >
                  <p className="text-muted-foreground leading-relaxed">{block.text}</p>
                </CourseDetails>
              </div>
            ))}
          </div>
        </section>
      )}

      <CourseArticles links={blogLinks} />

      <section className="py-16 bg-primary">

        <div className="container-custom text-center">
          <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">{suggestDates(availability) ? "Quand commencer votre formation ?" : ctaTitle || "Prêt à vous lancer ?"}</h2>
          <p className="text-white/75 mb-3 max-w-xl mx-auto">
            {price} € en salle · <span className="whitespace-nowrap">4 × {instalment}</span> sous réserve d’acceptation par Alma.
          </p>
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {["Formation théorique incluse", "Premier examen CMA inclus", "2 h de conduite", "Véhicule fourni"].map(tag => (
              <span key={tag} className="text-xs font-medium text-white/70 bg-white/10 px-3 py-1.5 rounded-full">{tag}</span>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={() => setRegistration("essentiel")}
              className="btn-cta-orange px-8 py-4 font-bold rounded-lg inline-flex items-center gap-2"
            >
              {requestLabel(availability)} <ArrowRight className="w-5 h-5" />
            </button>
            <a href="tel:+33188750555" className="text-white/80 hover:text-white font-semibold inline-flex items-center gap-2">
              <Phone className="w-5 h-5" /> 01 88 75 05 55
            </a>
          </div>
        </div>
      </section>

      <StepPreRegistrationForm
        initialAlert={suggestDates(availability)}
        isOpen={registration !== null}
        service={registration === "quote" ? { type: "quote", job: profession } : undefined}
        onClose={() => setRegistration(null)}
        defaultFormation={badge}
        offerId={rhythm ? `initiale-${profession}-${rhythm}` : `initiale-${profession}`}
        premium={registration === "premium"}
        formationSummary={registration === "premium" ? `Premium · ${premiumTotal} €` : undefined}
      />
    </Layout>
  );
};

export default FormationPageTemplate;

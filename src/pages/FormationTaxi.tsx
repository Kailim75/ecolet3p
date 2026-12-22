import { CarTaxiFront, FileText, CheckCircle, Target, Award } from "lucide-react";
import FormationPageTemplate from "@/components/formations/FormationPageTemplate";
import heroImageTaxi from "@/assets/formations/hero-taxi.jpg";
import heroImageTaxiWebp from "@/assets/formations/hero-taxi.jpg?w=640;1024;1920&format=webp&as=srcset";
import tarifs from "@/data/tarifs.json";
import t3pCampus from "@/data/t3pCampus.json";

const FormationTaxi = () => (
  <FormationPageTemplate
    title="Formation Taxi à Montrouge 990 € ou en ligne 596 €"
    description="Formation Taxi agréée Préfecture à Montrouge (92). En salle à 990 € ou théorie en ligne à 596 €. Premier examen CMA inclus, pratique sur devis en ligne."
    canonical="https://ecolet3p.fr/formations/taxi"
    heroImage={heroImageTaxi}
    heroImageWebp={heroImageTaxiWebp}
    badge="Formation Taxi"
    badgeIcon={CarTaxiFront}
    heading="Formation Taxi à Montrouge (990 €) ou en ligne (596 €)"
    subheading={`En salle à ${tarifs.initiale} €, 5 journées ou 10 soirées avec 2 h de conduite et le véhicule d’examen. En ligne à ${t3pCampus.prixFormationEnLigne} €, la pratique est sur devis. La théorie et le premier examen sont inclus dans les deux formules.`}
    duration="Journée ou soir, en salle"
    price={tarifs.initiale}
    thirdTag={{ icon: Award, label: "Premier examen inclus" }}
    category="taxi"
    profession="taxi"
    includes={[
      "Frais du premier examen CMA inclus",
      "2 heures de conduite incluses",
      "Véhicule mis à disposition le jour de l'examen",
      "Accompagnement personnalisé",
      "Accès aux ressources pédagogiques",
      "Aide à la création d’entreprise dès la formule Essentiel",
    ]}
    ctaTitle="Prêt à devenir chauffeur Taxi ? Demandez une place"
    crossSellLinks={[
      { title: "Location véhicule examen Taxi", desc: "Candidats libres uniquement. Pour 249 €, vous bénéficiez de 2 h de conduite et d’un taxi équipé pour l’examen. Élèves en ligne, demandez un devis à l’école.", path: "/services/location-vehicule-examen" },
      { title: "Accompagnement gestion d'activité Taxi", desc: "Apprenez à gérer et optimiser votre entreprise de taxi", path: "/accompagnement-gestion-activite" },
      { title: "Passerelle Taxi → VTC", desc: "7 h de préparation à l’examen VTC pour 665 €", path: "/passerelle-vtc-taxi?metier=vtc" },
    ]}
    blogLinks={[
      { title: "Comment devenir chauffeur de taxi en 2026 : guide complet", desc: "Prérequis, formation, examen et démarches administratives", path: "/blog/comment-devenir-chauffeur-taxi-2026" },
      { title: "VTC, Taxi ou VMDTR : quel métier choisir en 2026 ?", desc: "Comparaison complète des 3 professions T3P", path: "/blog/vtc-taxi-vmdtr-2026-quel-metier-choisir" },
      { title: "Financement formation Taxi et VTC sans CPF", desc: "Solutions de paiement et aides disponibles", path: "/blog/facilites-paiement-formation-taxi-vtc" },
    ]}
    premiumPrice={tarifs.initialePremium}
    premiumLabel="PREMIUM"
    premiumFeatures={[
      "Toutes les prestations de la formule Essentiel",
      "Coaching individuel",
      "Suivi pendant 3 mois après la formation",
    ]}
    essentielFeatures={[
      "Cours en salle et révisions sur T3P Campus",
      "Frais du premier examen CMA",
      "2 h de conduite et véhicule pour l’examen",
      "Aide à la création d’entreprise",
    ]}
    programTotal="5 journées ou 10 soirées selon la session"
    programModules={[
      { title: "Réglementation du transport public", topics: ["Code des transports", "Statut du taxi", "Obligations professionnelles", "Sanctions et contrôles"] },
      { title: "Gestion d'entreprise", topics: ["Création d'entreprise", "Comptabilité", "Fiscalité", "Charges sociales"] },
      { title: "Sécurité routière", topics: ["Conduite préventive", "Gestion des risques", "Premiers secours", "Éco-conduite"] },
      { title: "Relation client", topics: ["Accueil client", "Gestion des conflits", "Communication", "Qualité de service"] },
      { title: "Développement commercial", topics: ["Fidélisation", "Applications", "Partenariats", "Stratégie tarifaire"] },
      { title: "Connaissance du territoire", topics: ["Géographie locale", "Points d'intérêt", "Itinéraires optimisés", "Réglementation locale"] },
    ]}
    prerequisites={[
      { icon: FileText, text: "Permis B valide depuis au moins 3 ans (2 ans en conduite accompagnée)" },
      { icon: CheckCircle, text: "Casier judiciaire vierge (bulletin n°2)" },
      { icon: Target, text: "Aptitude médicale (visite médicale préfectorale)" },
    ]}
    faqs={[
      { question: "Quels sont les prérequis pour devenir chauffeur de taxi en 2026 ?", answer: "Pour devenir chauffeur de taxi, vous devez être titulaire du permis B depuis au moins 3 ans (2 ans en conduite accompagnée), disposer d'un casier judiciaire vierge (bulletin n°2) et obtenir un certificat d'aptitude médicale délivré par un médecin agréé par la Préfecture. Ces conditions sont fixées par le Code des transports (article L3121-1)." },
      { question: "Combien de temps dure la formation taxi à ECOLE T3P ?", answer: `En salle à Montrouge, vous choisissez entre deux rythmes au même tarif de ${tarifs.initiale}€ : en journée (1 semaine intensive, du lundi au vendredi 9h30-16h30) ou en soirée (2 semaines, du lundi au vendredi 18h-21h30) pour ceux qui travaillent en parallèle. Elle existe aussi en ligne, sur T3P Campus : vous avancez à votre rythme, avec un suivi pédagogique à distance, pour ${t3pCampus.prixFormationEnLigne} € pour la théorie et le premier examen. La conduite et le véhicule du premier passage sont en supplément, sur devis.` },
      { question: "Quel est le taux de réussite à l'examen taxi chez ECOLE T3P ?", answer: "L’indicateur de l’école ne détaille pas les résultats par métier. Pour connaître les résultats de la formation Taxi, demandez à l’équipe les effectifs et les résultats de la session qui vous intéresse." },
      { question: "Comment financer ma formation taxi sans CPF ?", answer: `La formation taxi n'est pas éligible au CPF. ECOLE T3P propose le paiement en 4 fois sans frais via Alma (${tarifs.almaInitiale4x}€/mois) et des facilités de paiement personnalisées. Le tarif de ${tarifs.initiale}€ est tout compris : frais d'examen CMA inclus.` },
      { question: "Comment se déroule l'examen taxi à la CMA ?", answer: "L'examen T3P Taxi se compose de 7 épreuves QCM : réglementation T3P (coefficient 3), gestion d'entreprise (coefficient 2), sécurité routière (coefficient 3), français (coefficient 2), anglais (coefficient 1), développement commercial (coefficient 2), et réglementation locale + connaissance du territoire (coefficient 3). Il faut obtenir 10/20 de moyenne générale sans note éliminatoire inférieure à 6/20." },
      { question: "Combien gagne un chauffeur de taxi en Île-de-France ?", answer: "Un chauffeur de taxi en Île-de-France peut générer entre 3 500€ et 6 500€ de chiffre d'affaires mensuel. En tant qu'artisan taxi (le statut le plus courant), le revenu net mensuel moyen est d'environ 2 500€ à 3 500€ après charges. Les revenus varient selon les horaires pratiqués, la zone d'activité et la gestion du véhicule." },
      { question: "Quelle est la différence entre artisan taxi et locataire de licence ?", answer: "L'artisan taxi est propriétaire de sa licence (ADS - Autorisation de Stationnement) et exerce en indépendant. Le locataire loue une licence à un propriétaire moyennant un loyer mensuel (1 200€-1 800€). Depuis la loi Grandguillaume, les nouvelles ADS sont gratuites et incessibles, attribuées par les communes sur liste d'attente." },
      { question: "Puis-je exercer comme taxi et VTC en même temps ?", answer: `Non, un chauffeur ne peut pas exercer simultanément les deux activités. En revanche, grâce à la Passerelle T3P, vous pouvez obtenir votre carte VTC en seulement ${tarifs.dureePasserelleHeures}h de formation complémentaire (${tarifs.passerelle}€ chez ECOLE T3P) si vous avez réussi l'examen T3P depuis moins de 3 ans.` },
      { question: "Quels sont les avantages du taxi par rapport au VTC ?", answer: "Le taxi bénéficie de la maraude (prise de clients dans la rue), de l'accès aux bornes taxi (aéroports, gares, hôpitaux), de tarifs réglementés par le préfet, et d'un statut protégé. Contrairement au VTC, le taxi n'est pas dépendant des plateformes numériques et bénéficie d'une clientèle diversifiée incluant les courses conventionnées (CPAM, mutuelles)." },
    ]}
    seoContent={[
      { title: "Devenir chauffeur de taxi en 2026 : un métier stable et réglementé", text: "Le métier de chauffeur de taxi reste l'un des plus stables du secteur du transport de personnes en France. Contrairement aux idées reçues, la profession de taxi n'a pas été affaiblie par l'essor des VTC : la demande reste forte, particulièrement en Île-de-France où les taxis bénéficient d'avantages exclusifs comme la maraude, l'accès aux couloirs de bus et aux bornes taxi dans les gares et aéroports. ECOLE T3P, centre de formation taxi agréé par la Préfecture des Hauts-de-Seine, prépare les futurs chauffeurs de taxi depuis 2014. Notre formation taxi est accessible depuis le 92 (Hauts-de-Seine) et le 94 (Val-de-Marne)." },
      { title: "Le cadre réglementaire du taxi en France", text: "L'activité de chauffeur de taxi est encadrée par le Code des transports (articles L3121-1 et suivants), la loi Thévenoud de 2014 et la loi Grandguillaume de 2016. Pour exercer, le chauffeur doit détenir une carte professionnelle taxi délivrée par la Préfecture après réussite à l'examen T3P, ainsi qu'une Autorisation de Stationnement (ADS, anciennement appelée « licence »). Depuis 2014, les nouvelles ADS sont délivrées gratuitement par les communes et sont incessibles, mettant fin au marché secondaire des licences. La carte professionnelle taxi est valable 5 ans et son renouvellement nécessite une formation continue obligatoire de 14 heures." },
      { title: "L'examen T3P Taxi : préparation intensive en Île-de-France", text: "L'examen T3P (Transport Public Particulier de Personnes) est organisé par la Chambre de Métiers et de l'Artisanat (CMA). Il comporte un tronc commun de 5 épreuves (réglementation T3P, gestion, sécurité routière, français, anglais) et 2 épreuves spécifiques au taxi (développement commercial et connaissance du territoire). Notre préparation examen taxi est complète : des centaines de QCM d'entraînement actualisés, des examens blancs dans les conditions réelles et un suivi personnalisé." },
      { title: "Revenus et statuts du chauffeur de taxi", text: "Le chauffeur de taxi peut exercer sous plusieurs statuts : artisan taxi (indépendant propriétaire de l'ADS), locataire (location de l'ADS à un propriétaire), ou salarié d'une société de taxi. En Île-de-France, le chiffre d'affaires mensuel moyen d'un artisan taxi se situe entre 4 000€ et 6 500€. Les taxis bénéficient également des courses conventionnées (CPAM, mutuelles, hôpitaux) qui représentent un complément de revenu régulier. Le tarif est fixé par arrêté préfectoral et comprend une prise en charge, un tarif kilométrique et un tarif horaire." },
      { title: "Formation taxi pas chère : 990€ en salle, 596€ en ligne", text: `ECOLE T3P accueille les candidats des Hauts-de-Seine (92) et du Val-de-Marne (94) pour sa formation taxi en salle, à partir de 990€ (formule Essentiel) ou 1 190€ (formule Premium avec coaching et suivi post-formation). Elle existe aussi en ligne sur T3P Campus, à ${t3pCampus.prixFormationEnLigne} € pour la théorie et les frais du premier examen. La conduite et le véhicule du premier passage sont sur devis. Le tarif Essentiel inclut l'ensemble de la formation théorique, les frais d'inscription à l'examen CMA, 2 heures de conduite avec un moniteur diplômé d'État et la mise à disposition d'un véhicule taxi équipé (lumineux, taximètre) le jour de l'examen. Le paiement en 4 fois sans frais est soumis à l’accord d’Alma.` },
      { title: "Centre de formation taxi agréé Préfecture à Montrouge", text: "ECOLE T3P est un centre de formation taxi agréé par la Préfecture des Hauts-de-Seine sous le numéro 23/005. Cet agrément garantit la conformité de notre programme avec les exigences réglementaires et la validité de notre attestation de formation pour le dépôt de dossier de carte professionnelle taxi. Situé au 3 rue Corneille à Montrouge (92120), à 8 minutes à pied du métro Mairie de Montrouge (ligne 4), notre centre accueille des candidats du 92 et du 94, ainsi que de tout le sud de Paris." },
      { title: "Les étapes pour obtenir votre carte professionnelle Taxi", text: "Le parcours pour devenir chauffeur de taxi se déroule en 6 étapes : 1) Vérifier les prérequis légaux (permis B depuis 3 ans — 2 ans en conduite accompagnée, casier vierge, visite médicale préfectorale). 2) S'inscrire à la formation Taxi chez ECOLE T3P. 3) Suivre la formation, en salle (journée ou soir) ou en ligne sur T3P Campus. 4) Réussir l'examen T3P à la CMA. 5) Déposer le dossier de carte professionnelle à la Préfecture (délai : 2 à 4 semaines). 6) Demander une ADS auprès de votre commune et créer votre entreprise. Notre équipe administrative vous accompagne dans toutes ces démarches." },
      { title: "Formation Taxi accessible depuis Paris sud, le 92 et le 94", text: "Notre centre de formation taxi à Montrouge est idéalement situé à la frontière de Paris sud (porte d'Orléans) et des Hauts-de-Seine. Il est facilement accessible depuis le 92 (Bagneux, Malakoff, Châtillon, Vanves, Issy-les-Moulineaux, Clamart, Boulogne-Billancourt, Nanterre) et le 94 (Créteil, Ivry-sur-Seine, Vitry-sur-Seine, Villejuif, Arcueil, Cachan). Métro ligne 4 (Mairie de Montrouge), bus 68, 128 et N21. Que vous cherchiez une formation taxi dans le 92 ou dans le 94, ECOLE T3P accueille les candidats des deux départements." },
    ]}
    relatedLinks={[
      { title: "Formation VTC initiale à Montrouge", desc: "Obtenez votre carte professionnelle VTC — 990 € en salle, 596 € en ligne hors pratique", path: "/formations/vtc" },
      { title: "Formation VMDTR moto-taxi", desc: "Devenez conducteur moto-taxi professionnel", path: "/formations/vmdtr" },
      { title: "Passerelle Taxi → VTC", desc: "7 h de préparation à l’examen VTC pour 665 €", path: "/passerelle-vtc-taxi?metier=vtc" },
      { title: "Renouvellement carte professionnelle Taxi", desc: "Formation continue obligatoire tous les 5 ans", path: "/renouvellement-carte-professionnelle" },
    ]}
  />
);

export default FormationTaxi;

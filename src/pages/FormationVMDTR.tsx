import { Bike, FileText, CheckCircle, Target, Award } from "lucide-react";
import FormationPageTemplate from "@/components/formations/FormationPageTemplate";
import heroImageVMDTR from "@/assets/formations/hero-vmdtr.jpg";
import heroImageVMDTRWebp from "@/assets/formations/hero-vmdtr.jpg?w=640;1024;1920&format=webp&as=srcset";
import tarifs from "@/data/tarifs.json";
import t3pCampus from "@/data/t3pCampus.json";
import agrements from "@/data/agrements.json";

const FormationVMDTR = () => (
  <FormationPageTemplate
    title="Formation moto-taxi à Montrouge 990 € ou en ligne 596 €"
    description="Formation VMDTR (taxi moto) agréée Préfecture à Montrouge (92). En salle à 990 € ou théorie en ligne à 596 €. Premier examen CMA inclus, pratique sur devis en ligne."
    canonical="https://ecolet3p.fr/formations/vmdtr"
    heroImage={heroImageVMDTR}
    heroImageWebp={heroImageVMDTRWebp}
    badge="Formation VMDTR"
    badgeIcon={Bike}
    heading="Formation moto-taxi à Montrouge (990 €) ou en ligne (596 €)"
    subheading={`En salle à ${tarifs.initiale} €, 5 journées ou 10 soirées avec 2 h de conduite et le véhicule d’examen. En ligne à ${t3pCampus.prixFormationEnLigne} €, la pratique est sur devis. La théorie et le premier examen sont inclus dans les deux formules.`}
    duration="Journée ou soir, en salle"
    price={tarifs.initiale}
    thirdTag={{ icon: Award, label: `Agrément VMDTR n° ${agrements.vmdtr}` }}
    category="vmdtr"
    profession="vmdtr"
    includes={[
      "Frais du premier examen CMA inclus",
      "2 heures de conduite incluses",
      "Moto mise à disposition le jour de l'examen",
      "Accompagnement personnalisé",
      "Accès aux ressources pédagogiques",
      "Équipement passager fourni pour l'examen",
      "Aide à la création d’entreprise dès la formule Essentiel",
    ]}
    ctaTitle="Prêt à devenir moto-taxi ? Demandez une place"
    crossSellLinks={[
      { title: "Location moto pour l'examen VMDTR", desc: "Candidats libres uniquement. Pour 299 €, vous bénéficiez de 2 h de conduite et d’une moto pour l’examen. Élèves en ligne, demandez un devis à l’école.", path: "/services/location-vehicule-examen" },
      { title: "Accompagnement gestion d'activité moto-taxi", desc: "Apprenez à gérer et développer votre activité VMDTR", path: "/accompagnement-gestion-activite" },
      { title: "Formation VTC", desc: "Obtenez aussi votre carte VTC pour diversifier", path: "/formations/vtc" },
    ]}
    blogLinks={[
      { title: "Formation VMDTR 2026 : devenir conducteur moto-taxi", desc: "Guide complet du métier de moto-taxi en France", path: "/blog/formation-vmdtr-2026-devenir-conducteur-moto-taxi" },
      { title: "VMDTR : scooter ou moto pour le transport de passagers ?", desc: "Devenir conducteur de moto-taxi ou de scooter professionnel", path: "/blog/formation-vmdtr-moto-taxi-scooter" },
      { title: "VTC, Taxi ou VMDTR : quel métier choisir en 2026 ?", desc: "Comparaison complète des 3 professions T3P", path: "/blog/vtc-taxi-vmdtr-2026-quel-metier-choisir" },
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
      "2 h de conduite et moto pour l’examen",
      "Aide à la création d’entreprise",
    ]}
    programTotal="5 journées ou 10 soirées selon la session"
    programModules={[
      { title: "Réglementation VMDTR", topics: ["Statut moto-taxi", "Code des transports", "Obligations professionnelles", "Assurances spécifiques"] },
      { title: "Sécurité deux-roues", topics: ["Conduite défensive", "Gestion des risques", "Équipements de sécurité", "Premiers secours"] },
      { title: "Conduite en milieu urbain", topics: ["Circulation inter-files", "Gestion du trafic dense", "Stationnement", "Itinéraires optimisés"] },
      { title: "Relation client", topics: ["Accueil passager", "Gestion du stress", "Communication", "Équipement passager"] },
      { title: "Gestion d'entreprise", topics: ["Création d'entreprise", "Comptabilité", "Fiscalité", "Applications de réservation"] },
      { title: "Examen et mise en situation", topics: ["QCM réglementaire", "Mise en situation pratique", "Correction", "Conseils finaux"] },
    ]}
    prerequisites={[
      { icon: FileText, text: "Permis A depuis au moins 3 ans" },
      { icon: CheckCircle, text: "Casier judiciaire vierge (bulletin n°2)" },
      { icon: Target, text: "Aptitude médicale (visite médicale préfectorale)" },
    ]}
    faqs={[
      { question: "Qu'est-ce que le VMDTR exactement ?", answer: "VMDTR signifie Véhicule Motorisé à Deux ou Trois Roues. C'est le statut officiel des moto-taxis en France, réglementé par le Code des transports (articles L3123-1 et suivants). Le conducteur VMDTR transporte un passager à l'arrière de sa moto, scooter ou trike, exclusivement sur réservation préalable." },
      { question: "Quels sont les prérequis pour devenir moto-taxi VMDTR ?", answer: "Vous devez être titulaire du permis A (moto) depuis au moins 3 ans, présenter un casier judiciaire vierge (bulletin n°2) et obtenir un certificat d'aptitude médicale délivré par un médecin agréé par la Préfecture. Une expérience significative de la conduite moto en milieu urbain est fortement recommandée." },
      { question: "Combien de temps dure la formation VMDTR ?", answer: `En salle à Montrouge, vous choisissez entre deux rythmes au même tarif de ${tarifs.initiale}€ : journée (1 semaine, 9h30-16h30) ou soirée (2 semaines, 18h-21h30). Elle existe aussi en ligne, sur T3P Campus : vous avancez à votre rythme, pour ${t3pCampus.prixFormationEnLigne} € pour la théorie et le premier examen. La conduite et le véhicule du premier passage sont en supplément, sur devis. Tous les formats préparent au même examen T3P à la CMA.` },
      { question: "Quel type de moto ou scooter puis-je utiliser ?", answer: "Le véhicule doit être un deux-roues ou trois-roues motorisé d'une cylindrée minimale de 125cc, homologué pour le transport de passagers (place passager et poignées de maintien). Les modèles les plus utilisés sont les maxi-scooters (Yamaha TMAX, Honda Forza 750) et les motos touring. Le véhicule doit être équipé d'un système de communication pilote-passager." },
      { question: "Quels équipements sont obligatoires pour le moto-taxi ?", answer: "Le conducteur VMDTR doit fournir à chaque passager : un casque homologué à sa taille, des gants certifiés CE, un gilet réfléchissant et une protection dorsale. Le véhicule doit disposer de poignées de maintien, de repose-pieds passager et d'un top-case ou d'un espace pour un bagage. L'investissement initial en équipement représente environ 1 500€ à 2 500€." },
      { question: "Combien gagne un moto-taxi VMDTR en Île-de-France ?", answer: "Un conducteur VMDTR à temps plein en Île-de-France peut générer entre 3 000€ et 5 500€ de chiffre d'affaires mensuel. Le tarif moyen d'une course moto-taxi est supérieur à celui d'un VTC classique (environ 2€/km contre 1,5€/km) grâce au positionnement premium et à la rapidité du service. Les trajets aéroport sont particulièrement lucratifs." },
      { question: "Comment se déroule l'examen VMDTR à la CMA ?", answer: "L'examen T3P VMDTR comporte les mêmes 5 épreuves de tronc commun que le VTC et le taxi (réglementation T3P, gestion, sécurité routière, français, anglais) plus 2 épreuves spécifiques VMDTR axées sur la sécurité deux-roues et la réglementation VMDTR. Format QCM, moyenne de 10/20 requise sans note éliminatoire sous 6/20." },
      { question: "Puis-je obtenir aussi la carte VTC en plus du VMDTR ?", answer: `Oui. Grâce à la Passerelle T3P, si vous avez réussi l'examen T3P depuis moins de 3 ans, vous pouvez obtenir votre carte VTC en seulement ${tarifs.dureePasserelleHeures} heures de formation complémentaire pour ${tarifs.passerelle}€. Cela vous permet de diversifier votre activité en combinant moto-taxi et VTC.` },
    ]}
    seoContent={[
      { title: "Devenir moto-taxi VMDTR en 2026 : un métier premium en plein essor", text: "Le métier de conducteur VMDTR (Véhicule Motorisé à Deux ou Trois Roues) s'impose comme l'alternative premium du transport de personnes en milieu urbain. En Île-de-France, où le trafic routier est une contrainte quotidienne, le moto-taxi offre un service rapide et fiable, particulièrement prisé des cadres, hommes d'affaires et voyageurs pressés vers les aéroports. ECOLE T3P, centre de formation VMDTR agréé par la Préfecture des Hauts-de-Seine, forme les futurs conducteurs moto-taxi depuis 2014. Notre formation VMDTR couvre l'ensemble des épreuves de l'examen T3P." },
      { title: "Le cadre réglementaire du VMDTR en France", text: "L'activité de moto-taxi est strictement réglementée par le Code des transports (articles L3123-1 à L3123-3). Le conducteur VMDTR doit détenir un certificat VMDTR et une carte professionnelle délivrée par la Préfecture après réussite à l'examen T3P organisé par la Chambre de Métiers et de l'Artisanat (CMA). Comme le VTC, le moto-taxi ne peut exercer que sur réservation préalable — la maraude est interdite. Le véhicule doit être assuré spécifiquement pour le transport de personnes à titre onéreux. La carte professionnelle VMDTR est valable 5 ans et son renouvellement nécessite une formation continue de 14 heures." },
      { title: "Sécurité : la priorité absolue de la formation moto-taxi", text: "La sécurité est au cœur de la formation VMDTR chez ECOLE T3P. Notre programme consacre une part importante à la sécurité deux-roues spécifique au transport de passagers : conduite défensive, anticipation des dangers, gestion du passager (communication, positionnement, répartition du poids), premiers secours et procédures d'urgence. Nos formateurs, tous anciens professionnels du transport moto, insistent sur les spécificités de la conduite avec passager : changement du centre de gravité, distances de freinage allongées, communication pilote-passager." },
      { title: "Revenus et modèle économique du moto-taxi", text: "Le moto-taxi bénéficie d'un positionnement tarifaire premium par rapport au VTC classique. Le tarif moyen d'une course est d'environ 2€ à 2,50€/km, contre 1,50€/km pour un VTC. Les transferts aéroport (Paris → Roissy CDG en 35 minutes vs 1h30 en voiture) constituent une source de revenus majeure, avec des courses à 80€-120€. Un conducteur VMDTR à temps plein peut réaliser 4 à 8 courses par jour, pour un CA mensuel de 3 000€ à 5 500€. Les charges sont inférieures à celles d'un VTC : pas de location de véhicule coûteuse, carburant réduit, stationnement facilité." },
      { title: "Centre de formation VMDTR agréé Préfecture à Montrouge (92)", text: `ECOLE T3P propose la formation VMDTR en salle, à partir de 990€ (formule Essentiel) ou 1 190€ (formule Premium), dans les Hauts-de-Seine : frais d'examen CMA inclus, 2 heures de conduite avec moniteur, équipement passager fourni pour l'examen et accompagnement administratif pour la création d'entreprise. Notre centre de formation moto-taxi au 3 rue Corneille, Montrouge (92120) est agréé par la Préfecture (agrément VMDTR n° 23/006) et accessible par le métro ligne 4 (Mairie de Montrouge). Nous accompagnons les futurs professionnels du transport de personnes en Île-de-France depuis 2014.` },
      { title: "Les étapes pour devenir conducteur VMDTR professionnel", text: `Le parcours pour devenir moto-taxi suit 6 étapes : 1) Vérifier les prérequis (permis A 3 ans, casier vierge, visite médicale). 2) S'inscrire à la formation VMDTR chez ECOLE T3P (${tarifs.initiale}€, en journée ou en soirée). 3) Suivre les cours et la préparation pratique. 4) Réussir l'examen T3P à la CMA. 5) Obtenir la carte professionnelle VMDTR à la Préfecture (2 à 4 semaines). 6) Créer votre entreprise, acquérir votre véhicule et vos équipements, et lancer votre activité. Notre équipe vous guide à chaque étape.` },
      { title: "Formation VMDTR accessible depuis Paris sud, le 92 et le 94", text: "Notre centre de formation VMDTR à Montrouge est idéalement situé pour les motards d'Île-de-France. Facilement accessible depuis Paris sud (porte d'Orléans), le 92 (Bagneux, Malakoff, Châtillon, Vanves, Boulogne-Billancourt, Nanterre) et le 94 (Créteil, Ivry-sur-Seine, Vitry-sur-Seine). Métro ligne 4 (Mairie de Montrouge), parking moto gratuit à proximité. Le centre est à 15 minutes de moto depuis le périphérique parisien. Que vous cherchiez une formation moto-taxi en Île-de-France ou un centre de formation transport de personnes dans le sud de Paris, ECOLE T3P vous accueille." },
    ]}
    relatedLinks={[
      { title: "Formation VTC initiale à Montrouge", desc: "Obtenez votre carte professionnelle VTC — 990 € en salle, 596 € en ligne hors pratique", path: "/formations/vtc" },
      { title: "Formation Taxi initiale", desc: "Devenez chauffeur de taxi professionnel", path: "/formations/taxi" },
      { title: "Passerelle VMDTR → VTC", desc: "Double carte professionnelle en 7h — 665€", path: "/passerelle-vtc-taxi" },
      { title: "Renouvellement carte professionnelle VMDTR", desc: "Formation continue obligatoire tous les 5 ans", path: "/renouvellement-carte-professionnelle" },
    ]}
  />
);

export default FormationVMDTR;

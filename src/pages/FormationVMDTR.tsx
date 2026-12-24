import { Bike, FileText, CheckCircle, Target, Award } from "lucide-react";
import FormationPageTemplate from "@/components/formations/FormationPageTemplate";
import heroImageVMDTR from "@/assets/formations/hero-vmdtr.jpg";
import heroImageVMDTRWebp from "@/assets/formations/hero-vmdtr.jpg?w=640;1024;1920&format=webp&as=srcset";
import tarifs from "@/data/tarifs.json";
import programmes from "@/data/programmesInitiaux.json";
import t3pCampus from "@/data/t3pCampus.json";
import agrements from "@/data/agrements.json";

const FormationVMDTR = () => (
  <FormationPageTemplate
    title="Formation moto-taxi à Montrouge 990 € ou en ligne 596 €"
    description="Formation Moto-taxi (VMDTR) agréée Préfecture à Montrouge (92). En salle à 990 € ou théorie en ligne à 596 €. Premier examen CMA inclus, pratique sur devis en ligne."
    canonical="https://ecolet3p.fr/formations/vmdtr"
    heroImage={heroImageVMDTR}
    heroImageWebp={heroImageVMDTRWebp}
    badge="Formation VMDTR"
    badgeIcon={Bike}
    heading="Formation moto-taxi à Montrouge (990 €) ou en ligne (596 €)"
    subheading="VMDTR signifie « véhicule motorisé à deux ou trois roues ». En salle, les 5 journées ou 10 soirées incluent 2 h de conduite et la moto d’examen. En ligne, la pratique est sur devis. La théorie et le premier examen sont inclus dans les deux formules."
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
      "Aide à la création d’entreprise",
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
    programTotal="5 journées ou 10 soirées selon la session"
    commonProgramModules={programmes.common}
    programModules={programmes.vmdtr.modules}
    prerequisites={[
      { icon: FileText, text: "Permis A depuis au moins 3 ans" },
      { icon: CheckCircle, text: "Aucune condamnation incompatible avec le métier au bulletin n° 2 du casier judiciaire" },
      { icon: Target, text: "Aptitude à la conduite professionnelle vérifiée par un médecin agréé" },
    ]}
    faqs={[
      { question: "Qu'est-ce que le VMDTR exactement ?", answer: "VMDTR signifie Véhicule Motorisé à Deux ou Trois Roues. C'est le statut officiel des moto-taxis en France, réglementé par le Code des transports (articles L3123-1 et suivants). Le conducteur VMDTR transporte un passager à l'arrière de sa moto, scooter ou trike, exclusivement sur réservation préalable." },
      { question: "Quels sont les prérequis pour devenir moto-taxi ?", answer: "Pour exercer à moto, vous devez détenir le permis A depuis au moins trois ans. Un médecin agréé vérifie votre aptitude à la conduite professionnelle. Certaines condamnations inscrites au bulletin n° 2 du casier judiciaire empêchent d’exercer." },
      { question: "Combien de temps dure la formation VMDTR ?", answer: `En salle à Montrouge, vous choisissez entre deux rythmes au même tarif de ${tarifs.initiale}€ : journée (1 semaine, 9h30-16h30) ou soirée (2 semaines, 18h-21h30). Elle existe aussi en ligne, sur T3P Campus : vous avancez à votre rythme, pour ${t3pCampus.prixFormationEnLigne} € pour la théorie et le premier examen. La conduite et le véhicule du premier passage sont en supplément, sur devis. Tous les formats préparent au même examen T3P à la CMA.` },
      { question: "Comment choisir mon véhicule ?", answer: "Avant de vous engager, vérifiez que le modèle convient au transport professionnel de passagers. En cours, vous travaillez sur le choix du véhicule, les assurances et les conditions de prise en charge." },
      { question: "Comment préparer la prise en charge du passager ?", answer: "Vous apprenez à vérifier l’équipement du passager, à l’aider à s’installer et à lui expliquer les consignes de sécurité avant le départ. Vous étudiez aussi la prise en charge de ses bagages." },
      { question: "Comment se déroule l'examen VMDTR à la CMA ?", answer: "L’écrit comprend cinq épreuves communes et deux épreuves propres au métier, avec des questions à choix multiples et des réponses courtes. Les deux épreuves VMDTR portent sur la sécurité à moto et les règles d’exploitation, puis sur la prise en charge du passager et le développement commercial. Pour accéder à l’épreuve pratique, vous devez obtenir au moins 10/20 de moyenne pondérée, avec au moins 4/20 en anglais et 6/20 dans chacune des six autres matières." },
      { question: "Comment préparer la passerelle vers le VTC ?", answer: "Apportez votre relevé d’admissibilité VMDTR. L’école vérifiera avec vous les conditions de dispense des matières communes et les épreuves qui restent à passer pour le VTC." },
    ]}
    seoContent={[
      { title: "La réservation en moto-taxi", text: "Vous apprenez à vérifier une réservation avant la course et à expliquer au client les conditions de prise en charge. Vous travaillez aussi sur les obligations du conducteur et l’assurance adaptée au transport de passagers." },
      { title: "Cas pratique moto-taxi sur réservation", text: "Une plateforme vous transmet une demande de trajet vers une gare. Vous vérifiez la réservation et les conditions d’accès au point de rendez-vous. Comment fixer le prix en tenant compte de vos charges et de la commission ? Avant le départ, vous expliquez au passager comment s’équiper et s’installer sur la moto." },
      { title: "Après l’examen moto-taxi", text: "Une fois l’écrit et la pratique réussis, demandez votre carte professionnelle VMDTR. Avant de commencer à exercer, vérifiez les documents du véhicule et les garanties de votre contrat d’assurance." },
      { title: "Formation VMDTR accessible depuis Paris sud, le 92 et le 94", text: "Notre centre de formation VMDTR à Montrouge est idéalement situé pour les motards d'Île-de-France. Facilement accessible depuis Paris sud (porte d'Orléans), le 92 (Bagneux, Malakoff, Châtillon, Vanves, Boulogne-Billancourt, Nanterre) et le 94 (Créteil, Ivry-sur-Seine, Vitry-sur-Seine). Métro ligne 4 (Mairie de Montrouge), parking moto gratuit à proximité. Le centre est à 15 minutes de moto depuis le périphérique parisien. Que vous cherchiez une formation moto-taxi en Île-de-France ou un centre de formation transport de personnes dans le sud de Paris, ECOLE T3P vous accueille." },
    ]}
    relatedLinks={[
      { title: "Formation VTC initiale à Montrouge", desc: "Obtenez votre carte professionnelle VTC — 990 € en salle, 596 € en ligne hors pratique", path: "/formations/vtc" },
      { title: "Formation Taxi initiale", desc: "Devenez chauffeur de taxi professionnel", path: "/formations/taxi" },
      { title: "Passerelle VMDTR → VTC", desc: "Préparez les épreuves spécifiques du VTC", path: "/passerelle-vtc-taxi?metier=vtc" },
      { title: "Renouvellement carte professionnelle VMDTR", desc: "Formation continue obligatoire tous les 5 ans", path: "/formations/continue-vmdtr" },
    ]}
  />
);

export default FormationVMDTR;

import { CarTaxiFront, FileText, CheckCircle, Target, Award } from "lucide-react";
import FormationPageTemplate from "@/components/formations/FormationPageTemplate";
import heroImageTaxi from "@/assets/formations/hero-taxi.jpg";
import heroImageTaxiWebp from "@/assets/formations/hero-taxi.jpg?w=640;1024;1920&format=webp&as=srcset";
import tarifs from "@/data/tarifs.json";
import programmes from "@/data/programmesInitiaux.json";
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
      "Aide à la création d’entreprise",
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
    programTotal="5 journées ou 10 soirées selon la session"
    commonProgramModules={programmes.common}
    programModules={programmes.taxi.modules}
    prerequisites={[
      { icon: FileText, text: "Permis B valide depuis au moins 3 ans (2 ans en conduite accompagnée)" },
      { icon: CheckCircle, text: "Aucune condamnation incompatible avec le métier au bulletin n° 2 du casier judiciaire" },
      { icon: Target, text: "Aptitude à la conduite professionnelle vérifiée par un médecin agréé" },
    ]}
    faqs={[
      { question: "Quels sont les prérequis pour devenir chauffeur de taxi ?", answer: "Il faut un permis B valide depuis au moins trois ans, ou deux ans après la conduite accompagnée. L’aptitude médicale doit être vérifiée par un médecin agréé. Seules certaines condamnations inscrites au bulletin n° 2 empêchent d’exercer. Vérifiez votre situation avant de vous inscrire." },
      { question: "Combien de temps dure la formation taxi à ECOLE T3P ?", answer: `En salle à Montrouge, vous choisissez entre deux rythmes au même tarif de ${tarifs.initiale}€ : en journée (1 semaine intensive, du lundi au vendredi 9h30-16h30) ou en soirée (2 semaines, du lundi au vendredi 18h-21h30) pour ceux qui travaillent en parallèle. Elle existe aussi en ligne, sur T3P Campus : vous avancez à votre rythme, avec un suivi pédagogique à distance, pour ${t3pCampus.prixFormationEnLigne} € pour la théorie et le premier examen. La conduite et le véhicule du premier passage sont en supplément, sur devis.` },
      { question: "Quel est le taux de réussite à l'examen taxi chez ECOLE T3P ?", answer: "L’indicateur de l’école ne détaille pas les résultats par métier. Pour connaître les résultats de la formation Taxi, demandez à l’équipe les effectifs et les résultats de la session qui vous intéresse." },
      { question: "Comment financer ma formation taxi sans CPF ?", answer: `La formation taxi n'est pas éligible au CPF. ECOLE T3P propose le paiement en 4 fois sans frais via Alma (${tarifs.almaInitiale4x}€/mois) et des facilités de paiement personnalisées. Le tarif de ${tarifs.initiale}€ est tout compris : frais d'examen CMA inclus.` },
      { question: "Comment se déroule l'examen taxi à la CMA ?", answer: "L’écrit comprend cinq épreuves communes et deux épreuves propres au métier, avec des questions à choix multiples et des réponses courtes. Les deux épreuves Taxi portent sur le territoire et les règles locales, puis sur la réglementation nationale et la gestion de l’activité de taxi. Pour accéder à l’épreuve pratique, vous devez obtenir au moins 10/20 de moyenne pondérée, avec au moins 4/20 en anglais et 6/20 dans chacune des six autres matières." },
      { question: "Dois-je acheter une licence pour conduire un taxi ?", answer: "Plusieurs solutions existent. Vous pouvez détenir une autorisation de stationnement (ADS) ou travailler pour un exploitant qui en possède une, comme salarié ou locataire-gérant. Les conditions de cession et de location dépendent de la date de délivrance de l’ADS." },
      { question: "Comment préparer la passerelle vers le VTC ?", answer: "Apportez votre relevé d’admissibilité Taxi. L’école vérifiera avec vous les conditions de dispense des matières communes et les épreuves qui restent à passer pour le VTC." },
      { question: "Que vais-je apprendre sur la prise en charge d’un client ?", answer: "Vous étudiez les règles de stationnement et de prise en charge dans votre zone. Vous apprenez aussi à vérifier la réservation pour une course qui commence en dehors de cette zone." },
    ]}
    seoContent={[
      { title: "Carte professionnelle et licence de taxi", text: "La carte professionnelle vous permet de conduire un taxi. La licence, aussi appelée autorisation de stationnement (ADS), concerne l’exploitation du taxi. En cours, vous apprenez à identifier la zone couverte par l’ADS et à appliquer les règles locales." },
      { title: "Cas pratique Taxi en Île-de-France", text: "Un client vous attend à la gare et souhaite rejoindre un aéroport. Où pouvez-vous le prendre en charge ? Quel itinéraire lui proposer ? Vous mobilisez votre connaissance du territoire et des règles locales, puis vous expliquez le tarif applicable et la facturation de la course." },
      { title: "Centre de formation taxi agréé Préfecture à Montrouge", text: "ECOLE T3P est un centre de formation taxi agréé par la Préfecture des Hauts-de-Seine sous le numéro 23/005. Cet agrément garantit la conformité de notre programme avec les exigences réglementaires et la validité de notre attestation de formation pour le dépôt de dossier de carte professionnelle taxi. Situé au 3 rue Corneille à Montrouge (92120), à 8 minutes à pied du métro Mairie de Montrouge (ligne 4), notre centre accueille des candidats du 92 et du 94, ainsi que de tout le sud de Paris." },
      { title: "Après l’examen Taxi", text: "Une fois l’écrit et la pratique réussis, demandez votre carte professionnelle auprès de la préfecture. Les démarches pour commencer à travailler dépendent ensuite de votre projet. Souhaitez-vous exploiter votre propre taxi ou rejoindre une entreprise ?" },
      { title: "Formation Taxi accessible depuis Paris sud, le 92 et le 94", text: "Notre centre de formation taxi à Montrouge est idéalement situé à la frontière de Paris sud (porte d'Orléans) et des Hauts-de-Seine. Il est facilement accessible depuis le 92 (Bagneux, Malakoff, Châtillon, Vanves, Issy-les-Moulineaux, Clamart, Boulogne-Billancourt, Nanterre) et le 94 (Créteil, Ivry-sur-Seine, Vitry-sur-Seine, Villejuif, Arcueil, Cachan). Métro ligne 4 (Mairie de Montrouge), bus 68, 128 et N21. Que vous cherchiez une formation taxi dans le 92 ou dans le 94, ECOLE T3P accueille les candidats des deux départements." },
    ]}
    relatedLinks={[
      { title: "Formation VTC initiale à Montrouge", desc: "Obtenez votre carte professionnelle VTC — 990 € en salle, 596 € en ligne hors pratique", path: "/formations/vtc" },
      { title: "Formation VMDTR moto-taxi", desc: "Devenez conducteur moto-taxi professionnel", path: "/formations/vmdtr" },
      { title: "Passerelle Taxi → VTC", desc: "7 h de préparation à l’examen VTC pour 665 €", path: "/passerelle-vtc-taxi?metier=vtc" },
      { title: "Renouvellement carte professionnelle Taxi", desc: "Formation continue obligatoire tous les 5 ans", path: "/formations/continue-taxi" },
    ]}
  />
);

export default FormationTaxi;

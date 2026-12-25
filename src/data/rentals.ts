import type { Job } from "@/components/preview52/types";
import { jobs } from "@/components/preview52/types";
import rates from "./tarifs.json";
import pages from "./seoPages.json";

export const rentalJobs = ["vtc", "taxi", "vmdtr"] as const;
export const rentalPath = (job?: Job) =>
  job ? `/services/location-vehicule-examen/${job}` as const : "/services/location-vehicule-examen";
export const rentalPrice = rates.locationExamen;
export const rentalVehicles = {
  vtc: {
    alt: "Chauffeur à côté d’une berline noire",
    feature: "Voiture à double commande",
    intro: "Pendant les 2 h de conduite, prenez vos repères au volant. Répétez l’accueil d’un client, l’installation à bord et le choix d’un itinéraire.",
    detail: "Vous disposez de la voiture pour l’épreuve pratique VTC, avec l’accompagnement d’un professionnel sur place.",
    question: "Puis-je m’entraîner à présenter le trajet au client ?",
    answer: "Oui. Profitez de la conduite préparatoire pour expliquer un itinéraire, proposer une alternative et vous entraîner à conclure la course.",
  },
  taxi: {
    alt: "Conducteur au volant dans une rue parisienne",
    feature: "Taxi avec lumineux et taximètre",
    intro: "Pendant les 2 h de conduite, repérez les commandes du taxi et entraînez-vous à utiliser le taximètre sur un trajet.",
    detail: "Vous disposez d’un taxi équipé pour l’épreuve pratique à Paris ou en banlieue. Un professionnel vous accompagne sur place.",
    question: "Mon examen a lieu en banlieue. Que dois-je préciser ?",
    answer: "Indiquez le nom du centre et la commune tels qu’ils figurent sur votre convocation. L’école vérifie la disponibilité du taxi à cet endroit et à cette heure.",
  },
  vmdtr: {
    alt: "Motocycliste sur une moto de tourisme à Paris",
    feature: "Moto pour l’épreuve VMDTR",
    intro: "Pendant les 2 h de conduite, familiarisez-vous avec la moto. Travaillez les manœuvres à faible allure et l’installation d’un passager.",
    detail: "Vous disposez de la moto pour l’épreuve pratique de moto-taxi (VMDTR). Un professionnel vous accompagne sur place.",
    question: "Quels équipements dois-je prévoir pour la moto ?",
    answer: "Relisez les consignes de votre convocation. Avant le rendez-vous, faites confirmer par l’école les équipements à apporter pour vous et pour le passager.",
  },
};

export function rentalQuestions(job: Job) {
  const { question, answer } = rentalVehicles[job];
  return [
    { question, answer },
    {
      question: "Puis-je louer si je viens d’une autre école ?",
      answer: "Oui. Si vous avez préparé l’épreuve ailleurs ou en autonomie, vous pouvez demander une location seule. Vérifiez d’abord si votre centre fournit déjà le véhicule.",
    },
    {
      question: "Quand dois-je faire ma demande ?",
      answer: "Dès que vous recevez votre convocation. Prévoyez si possible une semaine d’avance. Si votre examen est plus proche, appelez l’école pour vérifier votre date.",
    },
    {
      question: "Le véhicule est-il assuré ?",
      answer: "L’assurance professionnelle couvre la conduite préparatoire et l’utilisation du véhicule pendant l’épreuve pratique.",
    },
    {
      question: "Que se passe-t-il si je dois repasser la conduite ?",
      answer: "En location seule, vous devrez faire une nouvelle demande. Pour nos élèves inscrits à une formation avec examen, en salle ou en ligne, l’école fournit le véhicule au deuxième passage après un échec en conduite. Les nouveaux frais CMA restent à votre charge.",
    },
  ];
}

const site = "https://ecolet3p.fr";
function offer(job: Job) {
  return { "@type": "Offer", name: "Location examen " + jobs[job], price: rentalPrice[job], priceCurrency: "EUR", url: site + rentalPath(job) };
}
export function rentalSchema(job?: Job) {
  const path = rentalPath(job);
  const seo = pages[path];
  const service = {
    "@type": "Service", name: seo.h1, description: seo.description, url: site + path,
    provider: { "@type": "EducationalOrganization", name: "École T3P", url: site },
    areaServed: "Île-de-France",
    ...(job ? { offers: offer(job) } :
      { hasOfferCatalog: { "@type": "OfferCatalog", name: "Locations d’examen", itemListElement: rentalJobs.map(offer) } }),
  };
  const crumb = (position: number, name: string, url: string) => ({ "@type": "ListItem", position, name, item: site + url });
  const crumbs = [crumb(1, "Accueil", "/"), crumb(2, "Location examen", rentalPath())];
  if (job) crumbs.push(crumb(3, jobs[job], path));
  return {
    "@context": "https://schema.org",
    "@graph": [service, { "@type": "BreadcrumbList", itemListElement: crumbs },
      ...(job ? [{ "@type": "FAQPage", mainEntity: rentalQuestions(job).map(({ question, answer }) => ({
        "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
      })) }] : [])],
  };
}

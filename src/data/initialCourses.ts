import type { Job } from "../components/preview52/types";
import pages from "./seoPages.json";
import rates from "./tarifs.json";
import campus from "./t3pCampus.json";
import { getCanonicalUrl, SITE_URL } from "../lib/siteConfig";

const guides = {
  vtc: {
    label: "VTC", title: "Formation VTC",
    heading: "Le cadre réglementaire du VTC",
    example: "Un client vous attend à la gare. Vous vérifiez sa réservation et les justificatifs à présenter avant de le prendre en charge.",
    articles: [["Devenir chauffeur VTC", "comment-devenir-chauffeur-vtc-2026"], ["Demander sa carte VTC", "etapes-obtenir-carte-professionnelle-vtc"]],
  },
  taxi: {
    label: "Taxi", title: "Formation Taxi",
    heading: "Carte professionnelle et licence de taxi",
    example: "Vous préparez votre carte de conducteur. La licence, aussi appelée autorisation de stationnement, concerne l’exploitation du taxi. En cours, vous travaillez notamment sur les stations et les tarifs de votre territoire d’examen.",
    articles: [["Devenir chauffeur de taxi", "comment-devenir-chauffeur-taxi-2026"], ["Financer sa formation", "facilites-paiement-formation-taxi-vtc"]],
  },
  vmdtr: {
    label: "moto-taxi", title: "Formation VMDTR",
    heading: "La réservation en moto-taxi",
    example: "Vous préparez une prise en charge sur réservation. Vous vérifiez l’itinéraire, choisissez un point de rendez-vous adapté et expliquez au passager comment s’installer en sécurité.",
    articles: [["Devenir moto-taxi", "formation-vmdtr-2026-devenir-conducteur-moto-taxi"], ["Choisir son deux-roues", "formation-vmdtr-moto-taxi-scooter"]],
  },
} as const;

export function initialInfo(job: Job) {
  const path = `/formations/${job}` as const;
  const seo = pages[path];
  return { ...guides[job], path, seo, price: rates.initiale, online: campus.prixFormationEnLigne };
}

export function bridgeInfo(job: Job) {
  const path = `/passerelles/${job}` as const;
  const title = guides[job].title.replace("Formation", "Passerelle");
  return { ...guides[job], title, path, seo: pages[path], price: rates.passerelle, online: campus.prixPasserelleEnLigne };
}

export function initialSchema(job: Job, bridge = false) {
  const { path, seo, price, online } = bridge ? bridgeInfo(job) : initialInfo(job);
  const url = getCanonicalUrl(path);
  return {
    "@context": "https://schema.org", "@type": "Course", name: seo.h1, description: seo.description,
    inLanguage: "fr", url,
    provider: {
      "@type": "EducationalOrganization", name: "École T3P", url: SITE_URL, telephone: "+33188750555",
      address: { "@type": "PostalAddress", streetAddress: "3 rue Corneille", addressLocality: "Montrouge", postalCode: "92120", addressCountry: "FR" },
    },
    offers: [
      { "@type": "Offer", name: "En salle, premier examen, conduite et véhicule inclus", price, priceCurrency: "EUR", url: url + "#tarifs" },
      { "@type": "Offer", name: "En ligne avec premier examen, conduite et véhicule sur devis", price: online, priceCurrency: "EUR", url: url + "#en-ligne" },
    ],
  };
}

export const indexPath = "/passerelle-vtc-taxi";
export const indexSeo = pages[indexPath];

export function bridgeIndexSchema() {
  return {
    "@context": "https://schema.org", "@type": "ItemList", name: indexSeo.h1,
    url: getCanonicalUrl(indexPath),
    itemListElement: (["vtc", "taxi", "vmdtr"] as const).map((job, i) => ({
      "@type": "ListItem", position: i + 1, name: bridgeInfo(job).seo.h1, url: getCanonicalUrl(bridgeInfo(job).path),
    })),
  };
}

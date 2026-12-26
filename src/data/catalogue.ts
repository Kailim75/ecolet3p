import {
  formationsInitiales, formationsContinues, formationsPasserelles, formationsMobilite,
  formationRecupPoints, formationsComplementaires, type FormationOffer,
} from "./offreCatalogueData";
import { courseLabel } from "@/components/formations/courseLinks";
import campus from "./t3pCampus.json";
import rates from "./tarifs.json";
import pages from "./seoPages.json";

export const catalogueSeo = pages["/formations"];
export const groups = [
  {
    id: "initiales", name: "Première carte", goal: "Obtenir ma première carte", price: rates.initiale,
    intro: "Préparez votre premier examen à Montrouge, en journée ou en soirée. Les frais du premier examen sont compris.",
    offers: formationsInitiales,
  },
  {
    id: "continues", name: "Formation continue", goal: "Renouveler ma carte", price: rates.continueVTC,
    intro: "Choisissez votre métier actuel. L’école vous confirmera les pièces à fournir pour votre renouvellement.",
    offers: formationsContinues,
  },
  {
    id: "passerelles", name: "Passerelle", goal: "Ajouter un métier", price: rates.passerelle,
    intro: "Sélectionnez le métier que vous souhaitez ajouter. Vérifiez votre admissibilité avec l’école avant de vous inscrire. Les frais du premier examen sont compris.",
    offers: formationsPasserelles,
  },
  {
    id: "mobilite", name: "Mobilité Taxi", goal: "Changer de zone Taxi", price: rates.mobiliteGeographique,
    intro: "Vous avez déjà une carte Taxi. Choisissez la zone où vous souhaitez exercer. Les cours ont lieu à Montrouge.",
    offers: formationsMobilite.filter(f => f.id.startsWith("mobilite-")).sort((a, b) => a.id.localeCompare(b.id)),
  },
  {
    id: "recup-points", name: "Récupération de points",
    intro: "Consultez les conditions du stage et les dates proposées par le centre.",
    offers: [formationRecupPoints],
  },
  {
    id: "complementaires", name: "Formations et services complémentaires",
    intro: "Choisissez un cours pour développer votre activité ou faites-vous accompagner dans vos démarches.",
    offers: formationsComplementaires,
  },
];

export const catalogueOffers = groups.flatMap(group => group.offers);
const labels: Record<string, string> = {
  "mobilite-75": "Taxi parisien (75)", "mobilite-92": "Taxi communal (92)",
  "formation-pmr": "Transport de personnes à mobilité réduite",
  "formation-gestion": "Gestion et création d’entreprise",
  "formation-anglais": "Anglais professionnel",
  "formation-admin": "Accompagnement administratif",
  "recup-points": "Stage de récupération de points",
};

export function offerName(f: FormationOffer) {
  if (labels[f.id]) return labels[f.id];
  const job = courseLabel(f.title).replace(/^(Formation( Continue)?|Passerelle) /, "");
  if (f.format) return job + (f.format === "journee" ? " · Journée" : " · Soirée");
  return f.category === "passerelle" ? "Vers " + job : job;
}

export function programPath(f: FormationOffer) {
  return f.category === "passerelle" ? "/passerelles/" + f.id.slice("passerelle-".length) : f.link;
}

export const coursesOnline = [
  { title: "Initiale en ligne", price: campus.prixFormationEnLigne, goal: "premiere-carte" },
  { title: "Passerelle en ligne", price: campus.prixPasserelleEnLigne, goal: "passerelle" },
];

export function catalogueSchema() {
  const url = "https://ecolet3p.fr/formations";
  const items = groups.flatMap(group => group.offers.map(f => ({
    name: group.name + " · " + offerName(f), url: new URL(programPath(f), url).href,
  })));
  items.push({ name: "Préparation à l’examen en ligne", url: "https://ecolet3p.fr/preparation-examen-en-ligne" });
  return {
    "@context": "https://schema.org", "@type": "CollectionPage", url,
    name: catalogueSeo.h1, description: catalogueSeo.description, inLanguage: "fr-FR",
    mainEntity: {
      "@type": "ItemList", numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, ...item })),
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: "https://ecolet3p.fr/" },
        { "@type": "ListItem", position: 2, name: "Formations", item: url },
      ],
    },
  };
}
